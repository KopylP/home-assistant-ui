import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// Local preview: renders a built dashboard with the real button-card, the real bundle and a fake hass in
// headless Chrome, and writes one PNG per width. Native HA cards (tile, light-brightness) show as placeholders.
const [key = 'bedroom-room', ...rest] = process.argv.slice(2)
const widths = (rest.length ? rest : ['390', '820', '1400']).map(Number)
const out = 'preview/out'
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

if (!existsSync('preview/vendor/button-card.js')) execFileSync('scripts/fetch-button-card.sh', { stdio: 'inherit' })

mkdirSync(out, { recursive: true })
copyFileSync('preview/vendor/button-card.js', `${out}/button-card.js`)
copyFileSync('dist/www/nocturne-ui.js', `${out}/nocturne-ui.js`)

const dashboard = JSON.parse(readFileSync(`dist/dashboards/${key}.json`, 'utf8'))
const page = readFileSync('scripts/preview-page.html', 'utf8').replace('__DASHBOARD__', JSON.stringify(dashboard).replace(/</g, '\\u003c'))

writeFileSync(`${out}/index.html`, page)

// http, not file://, so script errors keep their message instead of "Script error."
const server = spawn('python3', ['-m', 'http.server', '8765', '--bind', '127.0.0.1', '--directory', out], { stdio: 'ignore' })

await new Promise((resolve) => setTimeout(resolve, 800))

for (const width of widths) {
  const file = `${out}/${key}-${width}.png`

  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${width},1100`,
    '--virtual-time-budget=4000', `--screenshot=${file}`, 'http://127.0.0.1:8765/index.html',
  ], { stdio: 'ignore' })
  console.log(file)
}

server.kill()
