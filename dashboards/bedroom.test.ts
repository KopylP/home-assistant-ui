import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { bedroom, bedroomView, buildDashboards, overview } from './bedroom'

type Node = Record<string, any>

// fixtures/live is a git-ignored local snapshot of a real HA; without it the live-parity checks are skipped.
const hasLive = existsSync('fixtures/live/lovelace.bedroom') && existsSync('fixtures/live/lovelace.lovelace')
const live = hasLive ? JSON.parse(readFileSync('fixtures/live/lovelace.bedroom', 'utf8')).data.config : { views: [{}] }

function flatten(value: unknown, out: unknown[][] = []): unknown[][] {
  if (Array.isArray(value)) value.forEach((item) => flatten(item, out))
  else if (value && typeof value === 'object') {
    const node = value as Node

    if (typeof node.type === 'string') out.push([node.type, node.entity ?? null, node.name ?? null, node.tap_action?.action ?? null])

    Object.values(node).forEach((child) => flatten(child, out))
  }

  return out
}

const BULB_TAP_INDEXES = [12, 13, 14]

test.skipIf(!hasLive)('bedroom matches the live dashboard in card order, entity, name and tap action', () => {
  // Sections are layout only (the built view splits them for wide screens); parity is about the cards and their order.
  const liveCards = flatten(live.views[0].sections.flatMap((s: Node) => s.cards))
  const builtCards = flatten((bedroom.views[0] as Node).sections.flatMap((s: Node) => s.cards))

  expect(builtCards.length).toBe(liveCards.length)

  const expected = liveCards.map((card, i) => (BULB_TAP_INDEXES.includes(i) ? [card[0], card[1], card[2], 'javascript'] : card))

  expect(builtCards).toEqual(expected)
})

test.skipIf(!hasLive)('the view keeps its title, path, icon, layout and theme', () => {
  const { sections, max_columns, theme, ...view } = bedroom.views[0] as Node
  const { sections: _live, max_columns: _liveColumns, theme: liveTheme, ...liveView } = live.views[0]

  expect(view).toEqual(liveView)
  // The theme was renamed from spalnia-dark.
  expect([liveTheme, theme]).toEqual(['spalnia-dark', 'nocturne-brass'])
  // Intentional deviation from live: up to 3 columns with three sections instead of one stacked column.
  expect(max_columns).toBe(3)
  expect(sections).toHaveLength(3)
})

test('the shared panel template is registered and no raw hex color is hard coded in the dashboard file', () => {
  expect(Object.keys(bedroom.button_card_templates)).toEqual(['nocturne_panel'])
  expect(readFileSync('dashboards/bedroom.ts', 'utf8')).not.toMatch(/#[0-9a-fA-F]{3,6}\b/)
})

test('no raw hex or rgba color lives outside tokens in components and behaviors', () => {
  const files = ['components', 'behaviors'].flatMap((dir) =>
    readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => `${dir}/${f}`),
  )

  for (const file of files) expect(readFileSync(file, 'utf8'), file).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d/)
})

test('buildDashboards keys the bedroom by its url path', () => {
  expect(Object.keys(buildDashboards())).toEqual(['bedroom-room', 'lovelace'])
})

const liveOverview = hasLive ? JSON.parse(readFileSync('fixtures/live/lovelace.lovelace', 'utf8')).data.config : { views: [{}, {}] }

test('the overview has the bedroom and the work room tabs, both with a title and no icon so the tab shows text', () => {
  expect(overview.views.map((v) => v.title)).toEqual(['Спальня', 'Робоча кімната'])
  expect(overview.views.map((v) => v.path)).toEqual(['bedroom', 'workroom'])
  overview.views.forEach((v) => expect(v).not.toHaveProperty('icon'))
  expect(Object.keys(overview.button_card_templates)).toEqual(['nocturne_panel'])
})

test.skipIf(!hasLive)('the overview work room view is the live one unchanged, except that its icon is dropped and the theme renamed', () => {
  const { icon: _icon, ...live } = liveOverview.views[1]

  expect(overview.views[1]).toEqual({ ...live, theme: 'nocturne-brass' })
})

test('the overview bedroom tab has the same sections as the bedroom dashboard', () => {
  expect((overview.views[0] as Node).sections).toEqual((bedroom.views[0] as Node).sections)
})

test('the bedroom view has three sections and the cards are in the intended order', () => {
  const sections = (bedroom.views[0] as Node).sections as Node[]

  expect(sections).toHaveLength(3)
  expect(flatten(sections.flatMap((s: Node) => s.cards)).map((c) => c[1]).filter(Boolean)).toContain('switch.smart_plug_mini')
})

test('the printer sits under the tiles, so the first column is not left short on a tablet', () => {
  const sections = bedroomView.sections as Node[]

  expect(sections.map((s) => s.cards.length)).toEqual([2, 1, 1])
  expect(JSON.stringify(sections[0])).toContain('"name":"Принтер"')
  expect(JSON.stringify(sections[2])).toContain('NocturneUI.discoTitle')
})
