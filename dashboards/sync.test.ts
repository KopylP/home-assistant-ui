// Checks that keep the parts of the UI in step with each other (docs/design/sync-pitfalls.md). Each test names the pitfall it guards.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { createRuntime } from '../bundle/runtime'
import { DASHBOARDS } from '../scripts/dashboards'
import { entitiesOf, slug, testHaEntities } from '../scripts/test-ha'
import { buildDashboards } from './bedroom'

const dashboards = buildDashboards()
const texts = Object.entries(dashboards).map(([key, config]) => [key, JSON.stringify(config)] as const)

describe('dashboards and the bundle', () => {
  const runtime = createRuntime({ storage: { getItem: () => null, setItem: () => {} }, fallback: [] }) as Record<string, unknown>

  // Pitfall "a card calls a bundle function that does not exist": the template catches the TypeError and the card renders empty.
  test.each(texts)('every NocturneUI call in %s exists in the bundle', (_key, text) => {
    const called = [...new Set([...text.matchAll(/NocturneUI\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1] as string))]
    const missing = called.filter((name) => typeof runtime[name] !== 'function')

    expect(called.length).toBeGreaterThan(0)
    expect(missing).toEqual([])
  })

  // Pitfall "state logic copied into a card": per-card timers and storage diverge from the shared toggle store.
  test.each(texts)('no card in %s carries its own state logic', (_key, text) => {
    for (const forbidden of ['window.__opt', '_optimistic', 'localStorage', 'sessionStorage', 'setTimeout', 'setInterval']) {
      expect(text, forbidden).not.toContain(forbidden)
    }
  })
})

describe('dashboards and the test Home Assistant', () => {
  const available = testHaEntities()

  // Pitfall "an entity the e2e run cannot see": the card renders "unavailable" in every scenario and the check proves nothing.
  test.each(Object.entries(dashboards))('every entity %s uses exists in docker/ha-config', (_key, config) => {
    const used = entitiesOf(config)

    expect(used.length).toBeGreaterThan(0)
    expect(used.filter((id) => !available.has(id))).toEqual([])
  })

  test('the slug rule matches how Home Assistant names the test entities', () => {
    expect(slug('The Freestyle SP LFF3CLAXXXH')).toBe('the_freestyle_sp_lff3claxxxh')
    expect(available.has('light.bedroom_chandelier_bulb_1')).toBe(true)
    expect(available.has('switch.smart_plug_mini')).toBe(true)
  })
})

describe('the list of managed dashboards', () => {
  // Pitfall "a list kept in step by hand": build, deploy and drift check read the same list.
  test('the build and the deploy list name the same dashboards', () => {
    expect(Object.keys(dashboards).sort()).toEqual(Object.keys(DASHBOARDS).sort())
  })
})
