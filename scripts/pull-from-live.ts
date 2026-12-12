import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { DASHBOARDS } from './dashboards'
import { summarizeDrift } from './drift'
import { automationDrift, liveAutomations } from './automation-sync'
import type { Automation } from '../automations/types'

const HOST = process.env.HA_SSH_HOST ?? 'root@homeassistant.local'

for (const [key, { storage }] of Object.entries(DASHBOARDS)) {
  const raw = execFileSync('ssh', [HOST, `cat /config/.storage/${storage}`]).toString()
  const live = JSON.parse(raw).data.config
  const built = JSON.parse(readFileSync(`dist/dashboards/${key}.json`, 'utf8'))
  const drift = summarizeDrift(live, built)

  console.log(drift.same ? `${key}: live matches the build` : `${key}: DRIFT (live cards ${drift.liveCards}, built cards ${drift.builtCards})`)
}

// Automations the repo owns (ADR-0010): only the nocturne_ ones; the owner's own automations are not compared.
const built = JSON.parse(readFileSync('dist/automations.json', 'utf8')) as Automation[]
const live = liveAutomations(execFileSync('ssh', [HOST, 'cat /config/automations.yaml 2>/dev/null || true']).toString())
const drift = automationDrift(built, live)

if (drift.changed.length + drift.missing.length + drift.extra.length === 0) console.log(`automations: live matches the build (${built.length} owned)`)
for (const id of drift.changed) console.log(`automations: DRIFT ${id} was edited in HA; port the edit into automations/ or the deploy overwrites it`)
for (const id of drift.missing) console.log(`automations: ${id} is not deployed yet`)
for (const id of drift.extra) console.log(`automations: ${id} is live but no longer in the repo; the deploy deletes it`)
