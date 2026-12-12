import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { Page } from 'playwright'
import { launchChromium } from './browser'
import { openHa } from '../ha-ws'
import { DASHBOARDS } from '../dashboards'
import { mdi, mdiNames, missingIcons } from '../../assets/mdi'
import type { Automation } from '../../automations/types'
import { haRest } from '../ha-rest'
import { checkAutomations } from './automations'
import { login, waitForHa } from './ha-auth'
import { waitUntilSettled } from './settle'
import { EXPECT_TEXT, OVERVIEW_TEXT, SCENARIOS, WIDTHS } from './scenarios'

const base = process.env.HA_URL ?? 'http://localhost:8123'
const clientId = `${base}/`
const out = 'preview/out/e2e'
const only = process.argv.slice(2)
// The classic Overview (/lovelace) is sent to HA's auto-generated Home dashboard for the first minutes after a
// fresh start, so the scenarios run on the bedroom-room dashboard and the Overview is checked last.
const MAIN = `${base}/bedroom-room/bedroom`
const OVERVIEW = `${base}/lovelace/bedroom`

mkdirSync(out, { recursive: true })
await waitForHa(base)

const tokens = await login(base, clientId)

await openHa({ url: `${base.replace('http', 'ws')}/api/websocket` }, tokens.access_token, async (call) => {
  const resources = ((await call({ type: 'lovelace/resources' })) as { result: { id: string; url: string }[] }).result
  // Same rule as the real deploy: the bundle's old name (spalnia-ui.js) is migrated in place.
  const ensure = async (match: RegExp, url: string) => {
    const found = resources.find((r) => match.test(r.url))

    if (found && found.url === url) return
    if (found) await call({ type: 'lovelace/resources/update', resource_id: found.id, url, res_type: 'module' })
    else await call({ type: 'lovelace/resources/create', url, res_type: 'module' })
  }

  await ensure(/^\/local\/button-card\.js/, '/local/button-card.js?v=7.0.1')
  await ensure(/^\/local\/(nocturne|spalnia)-ui\.js/, '/local/nocturne-ui.js?v=e2e')

  const existing = ((await call({ type: 'lovelace/dashboards/list' })) as { result: { url_path: string }[] }).result.map((d) => d.url_path)

  for (const [key, { urlPath }] of Object.entries(DASHBOARDS)) {
    if (urlPath && !existing.includes(urlPath)) {
      await call({ type: 'lovelace/dashboards/create', url_path: urlPath, title: key, icon: mdi.bedroom, show_in_sidebar: true, require_admin: false, mode: 'storage' })
    }

    await call({ type: 'lovelace/config/save', url_path: urlPath, config: JSON.parse(readFileSync(`dist/dashboards/${key}.json`, 'utf8')) })
  }

  // Like the real HA: the theme is the default, so the sidebar and the other HA screens use it too.
  await call({ type: 'call_service', domain: 'frontend', service: 'reload_themes' })
  await call({ type: 'call_service', domain: 'frontend', service: 'set_theme', service_data: { name: 'nocturne-brass' } })
})

// Right after a cold start the template entities are still being created.
await openHa({ url: `${base.replace('http', 'ws')}/api/websocket` }, tokens.access_token, async (call) => {
  for (let i = 0; i < 60; i++) {
    const states = ((await call({ type: 'get_states' })) as { result: { entity_id: string }[] }).result.map((s) => s.entity_id)

    if (['switch.smart_plug_mini', 'light.liustra_spalnia', 'media_player.the_freestyle_sp_lff3claxxxh'].every((id) => states.includes(id))) return
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }

  throw new Error('test entities did not appear')
})

const setScenario = (name: string) =>
  openHa({ url: `${base.replace('http', 'ws')}/api/websocket` }, tokens.access_token, async (call) => {
    for (const [entity, on] of SCENARIOS[name] ?? []) {
      await call({ type: 'call_service', domain: 'input_boolean', service: on ? 'turn_on' : 'turn_off', target: { entity_id: entity } })
    }
  })

const hassTokens = JSON.stringify({
  access_token: tokens.access_token,
  token_type: 'Bearer',
  expires_in: tokens.expires_in,
  hassUrl: base,
  clientId,
  expires: Date.now() + tokens.expires_in * 1000,
  refresh_token: tokens.refresh_token,
})

// Tapping a switch that never confirms: the UI flips at once, then falls back with a "no response" hint.
async function checkUnconfirmedTap(page: Page, problems: string[]) {
  try {
    // The pending tap lives in the page: tap only after HA's one-time reload, or the reload wipes it.
    await waitUntilSettled(page)
    const tile = page.locator('button-card').filter({ hasText: 'Торшер' }).first()

    await tile.waitFor({ timeout: 45000 })
    await tile.click({ force: true, timeout: 15000 })
    await page.waitForTimeout(800)
    if ((await page.getByText('Увімкнено').count()) === 0) problems.push('[stuck] tap did not show the pending target at once')

    await page.waitForTimeout(7500)
    if ((await page.getByText('Немає відповіді').count()) === 0) problems.push('[stuck] no "no response" hint after the confirm timeout')
  } catch (error) {
    problems.push(`[stuck] unconfirmed-tap check failed: ${(error as Error).message.split('\n')[0]}`)
    await page.screenshot({ path: `${out}/stuck-tap-failure.png`, fullPage: true })
  }
}

// A fresh Home Assistant sends first visits to its auto-generated "Home" dashboard; the real one has the
// classic Overview as its default panel, so the browser profile is set up the same way.
const initScript = (value: string) => {
  localStorage.setItem('hassTokens', value)
  localStorage.setItem('defaultPanel', '"lovelace"')
}

const browser = await launchChromium()
const problems: string[] = []

// A fresh Home Assistant keeps sending first visits to its auto-generated Home dashboard for the first
// minutes after start. Retry with fresh browser contexts until the real dashboard shows (capped), so the
// scenarios below measure the dashboard and not the cold start.
{
  const seen: string[] = []
  let ready = false

  for (let attempt = 1; attempt <= 12 && !ready; attempt++) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })

    await context.addInitScript(initScript, hassTokens)

    const page = await context.newPage()

    page.on('console', (m) => m.type() === 'error' && seen.push(`console: ${m.text().slice(0, 160)}`))
    page.on('pageerror', (e) => seen.push(`pageerror: ${e.message.slice(0, 160)}`))
    page.on('response', (r) => r.status() >= 400 && seen.push(`http ${r.status()}: ${r.url()}`))

    await page.goto(MAIN, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(12000)
    ready = (await page.getByText('Торшер').count()) > 0
    seen.push(`attempt ${attempt}: ${page.url()} ready=${ready}`)

    if (!ready && attempt === 12) await page.screenshot({ path: `${out}/warmup-failure.png` })
    await context.close()
  }

  writeFileSync(`${out}/warmup-events.txt`, seen.join('\n'))

  if (!ready) {
    console.log('warm-up failed, see warmup-events.txt and warmup-failure.png')
    process.exit(1)
  }
}

for (const scenario of Object.keys(SCENARIOS).filter((s) => only.length === 0 || only.includes(s))) {
  await setScenario(scenario)
  await new Promise((resolve) => setTimeout(resolve, 1500))

  for (const [device, width] of Object.entries(WIDTHS)) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, locale: 'uk-UA' })

    await context.addInitScript(initScript, hassTokens)

    const page = await context.newPage()

    page.on('console', (m) => m.type() === 'error' && problems.push(`[${scenario}/${device}] console: ${m.text()}`))
    page.on('pageerror', (e) => problems.push(`[${scenario}/${device}] pageerror: ${e.message}`))

    await page.goto(MAIN, { waitUntil: 'domcontentloaded' })
    // Ready means the first card is on screen; the launch screen and hui-root exist long before that.
    await page.getByText('Торшер').first().waitFor({ timeout: 120000 }).catch(() => problems.push(`[${scenario}/${device}] dashboard never rendered, url ${page.url()}`))
    await page.waitForTimeout(2500)

    for (const text of EXPECT_TEXT[scenario] ?? []) {
      if ((await page.getByText(text, { exact: false }).count()) === 0) problems.push(`[${scenario}/${device}] expected text not shown: ${text}`)
    }

    if (scenario === 'stuck' && device === 'phone') await checkUnconfirmedTap(page, problems)

    await page.screenshot({ path: `${out}/${scenario}-${device}.png`, fullPage: true })
    console.log(`${out}/${scenario}-${device}.png`)
    await context.close()
  }
}

// An mdi name HA does not know renders as an empty square and logs nothing: check each against this HA's own icon list.
const iconList = (await (await fetch(`${base}/static/mdi/iconList.json`)).json()) as { name: string }[]
const builtNames = mdiNames(Object.keys(DASHBOARDS).map((key) => JSON.parse(readFileSync(`dist/dashboards/${key}.json`, 'utf8'))))

for (const name of missingIcons(builtNames, iconList)) problems.push(`[icons] ${name} is not an icon this Home Assistant knows`)

// Automations are not on screen: they are checked through HA's own API (ADR-0010).
await openHa({ url: `${base.replace('http', 'ws')}/api/websocket` }, tokens.access_token, async (call) => {
  const rest = haRest({ url: `${base.replace('http', 'ws')}/api/websocket` }, tokens.access_token)
  const built = JSON.parse(readFileSync('dist/automations.json', 'utf8')) as Automation[]

  problems.push(...(await checkAutomations(rest, call, built)))
})

// The Overview tabs are checked on the saved config: a fresh Home Assistant keeps redirecting /lovelace to
// its own Home dashboard, so the browser cannot be relied on to show it. One best-effort screenshot per width.
await openHa({ url: `${base.replace('http', 'ws')}/api/websocket` }, tokens.access_token, async (call) => {
  const config = ((await call({ type: 'lovelace/config', url_path: null })) as { result: { views: { title?: string; icon?: string }[] } }).result
  const titles = config.views.map((v) => v.title)

  if (JSON.stringify(titles) !== JSON.stringify(OVERVIEW_TEXT)) problems.push(`[overview] tab titles ${JSON.stringify(titles)}, expected ${JSON.stringify(OVERVIEW_TEXT)}`)
  if (config.views.some((v) => v.icon !== undefined)) problems.push('[overview] a tab has an icon, so HA would show the icon instead of the title')
})

for (const [device, width] of Object.entries(WIDTHS)) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, locale: 'uk-UA' })

  await context.addInitScript(initScript, hassTokens)

  const page = await context.newPage()

  await page.goto(OVERVIEW, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(8000)
  await page.screenshot({ path: `${out}/overview-${device}.png`, fullPage: true })
  await context.close()
}

await browser.close()
writeFileSync(`${out}/problems.txt`, problems.join('\n'))
console.log(`${problems.length} browser problems, see ${out}/problems.txt`)

if (problems.length > 0) process.exit(1)
