// The automation pipeline (ADR-0010) against the test HA: a probe proves HA validates, loads, runs and deletes what the
// config API is given; then the repo's own automations are synced exactly as the deploy does and must all load.
import { automation, turnOn } from '../../automations/define'
import type { Automation } from '../../automations/types'
import { notLoaded, planAutomationSync, unknownServices } from '../automation-sync'
import type { Rest } from '../ha-rest'

type Call = (message: Record<string, unknown>) => Promise<unknown>
type State = { entity_id: string; state: string; attributes: { id?: unknown } }

const TRIGGER = 'input_boolean.e2e_automation_trigger'
const RESULT = 'input_boolean.e2e_automation_result'

export const probe = automation({
  id: 'e2e_probe',
  alias: 'E2E probe',
  description: 'Copies the e2e trigger into the e2e result; lives only for the length of the e2e run.',
  triggers: [{ trigger: 'state', entity_id: TRIGGER, to: 'on' }],
  actions: [turnOn(RESULT)],
})

export async function checkAutomations(rest: Rest, call: Call, built: Automation[]): Promise<string[]> {
  const problems: string[] = []
  const states = async () => ((await call({ type: 'get_states' })) as { result: State[] }).result
  const until = async (ok: (s: State[]) => boolean, ms: number) => {
    for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 500))) if (ok(await states())) return true
    return false
  }
  const loaded = (id: string) => (s: State[]) => notLoaded([id], s).length === 0
  const set = (entity: string, on: boolean) => call({ type: 'call_service', domain: 'input_boolean', service: on ? 'turn_on' : 'turn_off', target: { entity_id: entity } })

  await set(TRIGGER, false)
  await set(RESULT, false)

  const broken = await rest('POST', '/api/config/automation/config/nocturne_e2e_broken', { ...probe, triggers: [{ trigger: 'no_such_trigger' }] })

  if (broken.status !== 400) problems.push(`[automations] HA accepted an invalid automation (status ${broken.status}); the deploy relies on its validation`)

  const saved = await rest('POST', `/api/config/automation/config/${probe.id}`, probe)

  if (saved.status !== 200) problems.push(`[automations] the probe was refused (${saved.status}): ${JSON.stringify(saved.body)}`)
  else if (!(await until(loaded(probe.id), 20000))) problems.push('[automations] the probe was saved but never loaded: is automations.yaml included?')
  else {
    await set(TRIGGER, true)
    if (!(await until((s) => s.find((e) => e.entity_id === RESULT)?.state === 'on', 10000))) problems.push('[automations] the probe loaded but did not run')
  }

  const removed = await rest('DELETE', `/api/config/automation/config/${probe.id}`)

  if (removed.status !== 200 || !(await until((s) => !loaded(probe.id)(s), 10000))) problems.push('[automations] the probe could not be deleted')

  // The repo's automations, synced like the deploy: live ids come from the automation entities of this HA.
  const live = (await states()).flatMap((s) => (s.entity_id.startsWith('automation.') && typeof s.attributes.id === 'string' ? [{ id: s.attributes.id }] : []))
  const sync = planAutomationSync(built, live)
  const services = ((await call({ type: 'get_services' })) as { result: Record<string, Record<string, unknown>> }).result

  for (const a of built) for (const name of unknownServices(a, services)) problems.push(`[automations] ${a.id} calls ${name}, which this Home Assistant does not have`)

  for (const a of built) {
    const result = await rest('POST', `/api/config/automation/config/${a.id}`, a)

    if (result.status !== 200) problems.push(`[automations] HA refused ${a.id} (${result.status}): ${JSON.stringify(result.body)}`)
  }

  for (const id of sync.remove) await rest('DELETE', `/api/config/automation/config/${id}`)

  if (!(await until((s) => notLoaded(sync.save, s).length === 0, 20000))) {
    problems.push(`[automations] saved but not loaded: ${notLoaded(sync.save, await states()).join(', ')}`)
  }

  return problems
}
