import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { DASHBOARDS } from './dashboards'
import { summarizeDrift } from './drift'

const HOST = process.env.HA_SSH_HOST ?? 'root@homeassistant.local'

for (const [key, { storage }] of Object.entries(DASHBOARDS)) {
  const raw = execFileSync('ssh', [HOST, `cat /config/.storage/${storage}`]).toString()
  const live = JSON.parse(raw).data.config
  const built = JSON.parse(readFileSync(`dist/dashboards/${key}.json`, 'utf8'))
  const drift = summarizeDrift(live, built)

  console.log(drift.same ? `${key}: live matches the build` : `${key}: DRIFT (live cards ${drift.liveCards}, built cards ${drift.builtCards})`)
}
