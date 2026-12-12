import { mkdirSync } from 'node:fs'
import { launchChromium } from './browser'
import { login, waitForHa } from './ha-auth'

// Theme tour: opens the main Home Assistant screens in the test HA (theme already set as the default by the
// e2e run) and saves one screenshot each, so theme problems (contrast, stock blue/black leftovers) can be found.
// Usage: tour.ts [phone|desktop] [name-filter] [--audit]
// --audit also lists stock-blue and stray light elements per page, with the CSS variables that hold that color.
const base = process.env.HA_URL ?? 'http://localhost:8123'
const device = process.argv[2] === 'phone' ? 'phone' : 'desktop'
const AUDIT = process.argv.includes('--audit')
const filter = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : undefined
const size = device === 'phone' ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const out = `preview/out/tour/${device}`

export const PAGES: Record<string, string> = {
  overview: '/bedroom-room/bedroom',
  map: '/map',
  energy: '/energy',
  logbook: '/logbook',
  history: '/history',
  media: '/media-browser/browser',
  todo: '/todo',
  'cfg-dashboard': '/config/dashboard',
  'cfg-automations': '/config/automation/dashboard',
  'cfg-automation-new': '/config/automation/edit/new',
  'cfg-scripts': '/config/script/dashboard',
  'cfg-scenes': '/config/scene/dashboard',
  'cfg-helpers': '/config/helpers',
  'cfg-integrations': '/config/integrations/dashboard',
  'cfg-devices': '/config/devices/dashboard',
  'cfg-entities': '/config/entities',
  'cfg-areas': '/config/areas/dashboard',
  'cfg-person': '/config/person',
  'cfg-users': '/config/users',
  'cfg-general': '/config/general',
  'cfg-energy': '/config/energy',
  'cfg-system': '/config/system',
  'cfg-info': '/config/info',
  'cfg-repairs': '/config/repairs',
  'cfg-backup': '/config/backup',
  'cfg-lovelace-dashboards': '/config/lovelace/dashboards',
  'dev-states': '/developer-tools/state',
  'dev-yaml': '/developer-tools/yaml',
  'dev-actions': '/developer-tools/action',
  'dev-template': '/developer-tools/template',
  'profile-general': '/profile/general',
  'profile-security': '/profile/security',
}


const AUDIT_JS = `(() => {
  function parse(c) { var m = /rgba?\\(([^)]+)\\)/.exec(c); if (!m) return null; var p = m[1].split(/[ ,\\/]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function hsl(o) { var r = o.r / 255, g = o.g / 255, b = o.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (d === 0) return [0, 0, l]; var s = d / (1 - Math.abs(2 * l - 1)); var h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, s, l]; }
  var rootStyle = getComputedStyle(document.documentElement), names = {};
  function collect(sheet) { try { Array.prototype.forEach.call(sheet.cssRules, function (rule) { if (rule.style) Array.prototype.forEach.call(rule.style, function (n) { if (n.indexOf('--') === 0) names[n] = 1; }); }); } catch (e) {} }
  Array.prototype.forEach.call(document.styleSheets, collect);
  var probe = document.createElement('div'); document.body.appendChild(probe);
  var colorOf = {};
  Object.keys(names).forEach(function (n) { var v = rootStyle.getPropertyValue(n).trim(); if (!v) return; probe.style.color = ''; probe.style.color = v; var c = getComputedStyle(probe).color; if (probe.style.color) colorOf[n] = c; });
  document.body.removeChild(probe);
  var found = {};
  function note(el, prop, value, why) {
    var o = parse(value); if (!o || o.a < 0.5) return; var h = hsl(o);
    var blue = h[0] >= 170 && h[0] <= 260 && h[1] > 0.45 && h[2] > 0.25 && h[2] < 0.85;
    var r = el.getBoundingClientRect(); var light = prop === 'background-color' && h[2] > 0.82 && r.width > 120 && r.height > 28 && el.tagName.toLowerCase() !== 'div';
    if (!blue && !light) return;
    var key = (blue ? 'BLUE ' : 'LIGHT ') + prop + ' ' + value;
    var vars = Object.keys(colorOf).filter(function (n) { return colorOf[n] === value; }).slice(0, 6);
    var f = found[key] || (found[key] = { n: 0, tags: {}, vars: vars }); f.n++; f.tags[el.tagName.toLowerCase()] = 1;
  }
  function walk(root) {
    root.querySelectorAll('*').forEach(function (el) {
      var box = el.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        var cs = getComputedStyle(el);
        note(el, 'color', cs.color); note(el, 'background-color', cs.backgroundColor); if (el.tagName.toLowerCase() === 'path') note(el, 'fill', cs.fill);
      }
      if (el.shadowRoot) walk(el.shadowRoot);
    });
  }
  walk(document);
  return Object.keys(found).sort(function (a, b) { return found[b].n - found[a].n; }).slice(0, 8).map(function (k) { return k + ' x' + found[k].n + ' <' + Object.keys(found[k].tags).slice(0, 4).join(',') + '> vars=' + found[k].vars.join(','); });
})()`

const tokens = await (async () => {
  await waitForHa(base)

  return login(base, `${base}/`)
})()
const hassTokens = JSON.stringify({
  access_token: tokens.access_token, token_type: 'Bearer', expires_in: tokens.expires_in, hassUrl: base, clientId: `${base}/`,
  expires: Date.now() + tokens.expires_in * 1000, refresh_token: tokens.refresh_token,
})

mkdirSync(out, { recursive: true })

const browser = await launchChromium()
const context = await browser.newContext({ viewport: size, locale: 'uk-UA' })

await context.addInitScript((v: string) => { localStorage.setItem('hassTokens', v); localStorage.setItem('defaultPanel', '"lovelace"') }, hassTokens)

const page = await context.newPage()

for (const [name, path] of Object.entries(PAGES)) {
  if (filter && !name.includes(filter)) continue

  await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(name === 'overview' ? 9000 : 5500)
  await page.screenshot({ path: `${out}/${name}.png` })
  console.log(`${out}/${name}.png`)

  if (AUDIT) {
    const findings = (await page.evaluate(AUDIT_JS)) as string[]

    findings.forEach((f) => console.log(`  ${name}: ${f}`))
  }
}

await browser.close()
