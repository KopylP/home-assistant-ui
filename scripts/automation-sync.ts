import { parse } from 'yaml'
import { PREFIX } from '../automations/define'
import type { Automation } from '../automations/types'

type Live = { id: string; [key: string]: unknown }
type State = { entity_id: string; attributes: { id?: unknown } }

const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))) : v,
  )

// The automations in HA's /config/automations.yaml; a missing or empty file is none.
export function liveAutomations(yamlText: string): Live[] {
  const parsed = parse(yamlText) as unknown

  return Array.isArray(parsed) ? parsed.filter((a): a is Live => a !== null && typeof a === 'object' && typeof (a as Live).id === 'string') : []
}

// What a deploy does (ADR-0010): save every repo automation, delete a prefixed one that left the repo, never touch any other.
export function planAutomationSync(built: Automation[], live: { id: string }[]): { save: string[]; remove: string[] } {
  const ids = new Set(built.map((a) => a.id))

  for (const id of ids) if (!id.startsWith(PREFIX)) throw new Error(`refusing to save ${id}: without the ${PREFIX} prefix it would not be the repo's`)

  return { save: [...ids], remove: live.map((a) => a.id).filter((id) => id.startsWith(PREFIX) && !ids.has(id)) }
}

// Drift between the repo and HA for the automations the repo owns: edited in the HA UI, not deployed yet, or left behind.
export function automationDrift(built: Automation[], live: Live[]): { changed: string[]; missing: string[]; extra: string[] } {
  const byId = new Map(live.map((a) => [a.id, a]))
  const ids = new Set(built.map((a) => a.id))

  return {
    changed: built.filter((a) => byId.has(a.id) && canonical(byId.get(a.id)) !== canonical(a)).map((a) => a.id),
    missing: built.filter((a) => !byId.has(a.id)).map((a) => a.id),
    extra: live.map((a) => a.id).filter((id) => id.startsWith(PREFIX) && !ids.has(id)),
  }
}

// Saved automations HA did not load: the config API wrote them, but HA reads automations.yaml only through
// `automation: !include automations.yaml` in configuration.yaml.
export function notLoaded(ids: string[], states: State[]): string[] {
  const loaded = new Set(states.filter((s) => s.entity_id.startsWith('automation.')).map((s) => s.attributes.id))

  return ids.filter((id) => !loaded.has(id))
}

// Services an automation calls that HA does not offer. HA's config API checks only the schema, so `nope.nothing` would be
// saved and fail when it runs; the e2e run checks each against the test HA (add a stand-in there, like an entity, pitfall R3).
export function unknownServices(automation: Automation, services: Record<string, Record<string, unknown>>): string[] {
  const called = new Set<string>()
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        if (key === 'action' && typeof child === 'string') called.add(child)
        else walk(child)
      }
    }
  }

  walk(automation.actions)

  return [...called].filter((name) => {
    const [domain = '', service = ''] = name.split('.')

    return services[domain]?.[service] === undefined
  })
}
