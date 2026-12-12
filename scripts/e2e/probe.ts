// Clip probe: finds every element whose own text is exactly PROBE_TEXT on the bedroom dashboard (through shadow
// roots), reports each ancestor that clips it (overflow hidden, also by rounded corners), and saves a 3x phone
// crop to preview/out/e2e/probe.png. Exit 1 when something is clipped. Usage: see .claude/skills/ha-e2e/scripts/probe.sh
import { mkdirSync } from 'node:fs'
import { launchChromium } from './browser'
import { login, waitForHa } from './ha-auth'
import { probeScript } from './probe-script'
import { waitUntilSettled } from './settle'

const text = process.argv[2]

if (!text) throw new Error('usage: probe.ts "<exact text>" [width]')

const width = Number(process.argv[3] ?? 390)
const base = process.env.HA_URL ?? 'http://localhost:8123'
const clientId = `${base}/`

await waitForHa(base)

const t = await login(base, clientId)
const hassTokens = JSON.stringify({ access_token: t.access_token, token_type: 'Bearer', expires_in: t.expires_in, hassUrl: base, clientId, expires: Date.now() + t.expires_in * 1000, refresh_token: t.refresh_token })
const browser = await launchChromium()
const context = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 3, locale: 'uk-UA' })

await context.addInitScript((v: string) => { localStorage.setItem('hassTokens', v); localStorage.setItem('defaultPanel', '"lovelace"') }, hassTokens)

const page = await context.newPage()

await page.goto(`${base}/bedroom-room/bedroom`, { waitUntil: 'domcontentloaded' })
await waitUntilSettled(page)
await page.getByText(text).first().waitFor({ timeout: 120000 })
await page.waitForTimeout(1500)

const PROBE = probeScript(text, Boolean(process.env.PROBE_DEBUG))

const result = (await page.evaluate(PROBE)) as { count: number; problems: string[]; crop: { x: number; y: number; width: number; height: number } | null }

mkdirSync('preview/out/e2e', { recursive: true })

if (result.crop) await page.screenshot({ path: 'preview/out/e2e/probe.png', clip: result.crop })

console.log(`${result.count} element(s) with text "${text}" at ${width}px, 3x`)
for (const p of result.problems) console.log(`CLIPPED: ${p}`)
console.log(result.problems.length === 0 ? 'no clipping found; look at preview/out/e2e/probe.png anyway' : 'see preview/out/e2e/probe.png')
await browser.close()
process.exit(result.count === 0 || result.problems.length > 0 ? 1 : 0)
