import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { stampUnreleased } from './changelog'
import { assertApproved, planDeploy } from './deploy-plan'
import { DASHBOARDS } from './dashboards'
import { liveAutomations, notLoaded, planAutomationSync } from './automation-sync'
import { haRest } from './ha-rest'
import { coreTransport, withHa } from './ha-ws'
import type { Automation } from '../automations/types'

const HOST = process.env.HA_SSH_HOST ?? 'root@homeassistant.local'
const version = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
const automations = JSON.parse(readFileSync('dist/automations.json', 'utf8')) as Automation[]
const plan = planDeploy({ version, dashboards: Object.keys(DASHBOARDS), automations: automations.map((a) => a.id) })

plan.forEach((step, i) => console.log(`${i + 1}. ${step.kind}: ${step.description}`))

if (process.argv.includes('--dry-run')) process.exit(0)

assertApproved(process.env)

const ssh = (command: string) => execFileSync('ssh', [HOST, command], { stdio: 'inherit' })
const scp = (from: string, to: string) => execFileSync('scp', [from, `${HOST}:${to}`], { stdio: 'inherit' })

ssh(`mkdir -p /config/.storage/backup-${version} && cp /config/.storage/lovelace* /config/.storage/backup-${version}/ && if [ -f /config/automations.yaml ]; then cp /config/automations.yaml /config/.storage/backup-${version}/; fi`)
scp('dist/www/nocturne-ui.js', '/config/www/nocturne-ui.js')
scp('dist/themes/nocturne-brass.yaml', '/config/themes/nocturne-brass.yaml')

await withHa(async (call) => {
  const resources = (await call({ type: 'lovelace/resources' })) as { result: { id: string; url: string }[] }
  // spalnia-ui.js is the bundle's old name: reuse its resource entry instead of leaving a dead one behind.
  const existing = resources.result.find((r) => /^\/local\/(nocturne|spalnia)-ui\.js/.test(r.url))
  const url = `/local/nocturne-ui.js?v=${version}`

  if (existing) await call({ type: 'lovelace/resources/update', resource_id: existing.id, url, res_type: 'module' })
  else await call({ type: 'lovelace/resources/create', url, res_type: 'module' })

  for (const [path, { urlPath }] of Object.entries(DASHBOARDS)) {
    const config = JSON.parse(readFileSync(`dist/dashboards/${path}.json`, 'utf8'))

    await call({ type: 'lovelace/config/save', url_path: urlPath, config })
  }

  // Automations: the config API validates each one (400 names the error), writes it into automations.yaml and reloads it.
  const rest = haRest(coreTransport(), process.env.HA_TOKEN?.trim() ?? '')
  const live = liveAutomations(execFileSync('ssh', [HOST, 'cat /config/automations.yaml 2>/dev/null || true']).toString())
  const sync = planAutomationSync(automations, live)

  for (const a of automations) {
    const result = await rest('POST', `/api/config/automation/config/${a.id}`, a)

    if (result.status !== 200) throw new Error(`HA refused automation ${a.id} (${result.status}): ${JSON.stringify(result.body)}`)
  }

  for (const id of sync.remove) {
    const result = await rest('DELETE', `/api/config/automation/config/${id}`)

    if (result.status !== 200) throw new Error(`HA did not delete automation ${id} (${result.status}): ${JSON.stringify(result.body)}`)
    console.log(`removed automation ${id}: it is no longer in the repo`)
  }

  // The reload after a save runs in the background: give it a moment before checking the entities.
  if (sync.save.length > 0) await new Promise((resolve) => setTimeout(resolve, 3000))
  const states = ((await call({ type: 'get_states' })) as { result: { entity_id: string; attributes: { id?: unknown } }[] }).result
  const missing = notLoaded(sync.save, states)

  if (missing.length > 0) {
    throw new Error(`HA saved but did not load ${missing.join(', ')}: add \`automation: !include automations.yaml\` to configuration.yaml and restart HA once`)
  }

  await call({ type: 'call_service', domain: 'frontend', service: 'reload_themes' })
})

// The changelog names what went live by the same version as the backup, so a rollback target can be found by its entries.
writeFileSync('CHANGELOG.md', stampUnreleased(readFileSync('CHANGELOG.md', 'utf8'), version))

console.log(`deployed ${version}; verify visually, backups in /config/.storage/backup-${version}`)
console.log(`CHANGELOG.md: [Unreleased] is now [${version}] if it existed; commit it (docs: record deploy ${version} in the changelog)`)
