import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { stampUnreleased } from './changelog'
import { assertApproved, planDeploy } from './deploy-plan'
import { DASHBOARDS } from './dashboards'
import { withHa } from './ha-ws'

const HOST = process.env.HA_SSH_HOST ?? 'root@homeassistant.local'
const version = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
const plan = planDeploy({ version, dashboards: Object.keys(DASHBOARDS) })

plan.forEach((step, i) => console.log(`${i + 1}. ${step.kind}: ${step.description}`))

if (process.argv.includes('--dry-run')) process.exit(0)

assertApproved(process.env)

const ssh = (command: string) => execFileSync('ssh', [HOST, command], { stdio: 'inherit' })
const scp = (from: string, to: string) => execFileSync('scp', [from, `${HOST}:${to}`], { stdio: 'inherit' })

ssh(`mkdir -p /config/.storage/backup-${version} && cp /config/.storage/lovelace* /config/.storage/backup-${version}/`)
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

  await call({ type: 'call_service', domain: 'frontend', service: 'reload_themes' })
})

// The changelog names what went live by the same version as the backup, so a rollback target can be found by its entries.
writeFileSync('CHANGELOG.md', stampUnreleased(readFileSync('CHANGELOG.md', 'utf8'), version))

console.log(`deployed ${version}; verify visually, backups in /config/.storage/backup-${version}`)
console.log(`CHANGELOG.md: [Unreleased] is now [${version}] if it existed; commit it (docs: record deploy ${version} in the changelog)`)
