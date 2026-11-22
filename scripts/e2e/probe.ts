// Clip probe: finds every element whose own text is exactly PROBE_TEXT on the bedroom dashboard (through shadow
// roots), reports each ancestor that clips it (overflow hidden, also by rounded corners), and saves a 3x phone
// crop to preview/out/e2e/probe.png. Exit 1 when something is clipped. Usage: see .claude/skills/ha-e2e/scripts/probe.sh
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { login, waitForHa } from './ha-auth'

const text = process.argv[2]

if (!text) throw new Error('usage: probe.ts "<exact text>" [width]')

const width = Number(process.argv[3] ?? 390)
const base = process.env.HA_URL ?? 'http://localhost:8123'
const clientId = `${base}/`

await waitForHa(base)

const t = await login(base, clientId)
const hassTokens = JSON.stringify({ access_token: t.access_token, token_type: 'Bearer', expires_in: t.expires_in, hassUrl: base, clientId, expires: Date.now() + t.expires_in * 1000, refresh_token: t.refresh_token })
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 3, locale: 'uk-UA' })

await context.addInitScript((v: string) => { localStorage.setItem('hassTokens', v); localStorage.setItem('defaultPanel', '"lovelace"') }, hassTokens)

const page = await context.newPage()

await page.goto(`${base}/bedroom-room/bedroom`, { waitUntil: 'domcontentloaded' })
await page.getByText(text).first().waitFor({ timeout: 120000 })
await page.waitForTimeout(3000)

// Plain JS in a string: tsx would inject helpers into a function passed to evaluate that the browser lacks.
const PROBE = `((text) => {
  globalThis.__dbg = ${process.env.PROBE_DEBUG ? 'true' : 'false'};
  const found = [];
  const walk = (root) => root.childNodes.forEach((n) => {
    if (n.nodeType === 1) {
      const own = [...n.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim();
      if (own === text) found.push(n);
      if (n.shadowRoot) walk(n.shadowRoot);
    }
    walk(n);
  });
  walk(document);
  const problems = [];
  let crop = null;
  found.forEach((el, i) => {
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    if (i === 0) crop = { x: Math.max(0, r.x - 40), y: Math.max(0, r.y - 40), width: r.width + 80, height: r.height + 80 };
    let a = el.parentNode;
    while (a) {
      if (a.nodeType === 11) { a = a.host; continue; }
      if (a.nodeType === 1) {
        const cs = getComputedStyle(a);
        if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
          const b = a.getBoundingClientRect();
          const tag = a.tagName.toLowerCase();
          if (globalThis.__dbg) problems.push('DBG [' + i + '] ' + tag + ' el=' + [r.left, r.top, r.right, r.bottom].map(Math.round) + ' box=' + [b.left, b.top, b.right, b.bottom].map(Math.round));
          if (r.left < b.left - 0.25 || r.right > b.right + 0.25 || r.top < b.top - 0.25 || r.bottom > b.bottom + 0.25)
            problems.push('"' + text + '" [' + i + '] is cut by the box of <' + tag + '> (' + Math.round(r.left - b.left) + ',' + Math.round(r.top - b.top) + ',' + Math.round(b.right - r.right) + ',' + Math.round(b.bottom - r.bottom) + ' px free left,top,right,bottom)');
          const rad = parseFloat(cs.borderTopLeftRadius) || 0;
          if (rad > 0) {
            // Each corner of the text box lies in a corner square of the clipping box; it is cut when it is
            // farther from that corner's circle centre than the radius.
            const pts = [[r.left, r.top, b.left, b.top, 1, 1], [r.right, r.top, b.right, b.top, -1, 1], [r.left, r.bottom, b.left, b.bottom, 1, -1], [r.right, r.bottom, b.right, b.bottom, -1, -1]];
            for (const [x, y, bx, by, sx, sy] of pts) {
              const dx = (x - bx) * sx, dy = (y - by) * sy;
              if (dx < rad && dy < rad && Math.hypot(rad - dx, rad - dy) > rad) { problems.push('"' + text + '" [' + i + '] corner is cut by the rounded corner (radius ' + rad + 'px) of <' + tag + '>'); break; }
            }
          }
        }
      }
      a = a.parentNode;
    }
  });
  return { count: found.length, problems, crop };
})(${JSON.stringify(text)})`

const result = (await page.evaluate(PROBE)) as { count: number; problems: string[]; crop: { x: number; y: number; width: number; height: number } | null }

mkdirSync('preview/out/e2e', { recursive: true })

if (result.crop) await page.screenshot({ path: 'preview/out/e2e/probe.png', clip: result.crop })

console.log(`${result.count} element(s) with text "${text}" at ${width}px, 3x`)
for (const p of result.problems) console.log(`CLIPPED: ${p}`)
console.log(result.problems.length === 0 ? 'no clipping found; look at preview/out/e2e/probe.png anyway' : 'see preview/out/e2e/probe.png')
await browser.close()
process.exit(result.count === 0 || result.problems.length > 0 ? 1 : 0)
