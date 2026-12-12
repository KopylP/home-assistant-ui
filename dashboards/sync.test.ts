// Checks that keep the parts of the UI in step with each other (docs/design/sync-pitfalls.md). Each test names the pitfall it guards.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { parse } from 'yaml'
import { createRuntime } from '../bundle/runtime'
import { DASHBOARDS } from '../scripts/dashboards'
import { buildDashboards } from './bedroom'

const dashboards = buildDashboards()
const texts = Object.entries(dashboards).map(([key, config]) => [key, JSON.stringify(config)] as const)

// Keys whose value is a service ("light.turn_on"), not an entity.
const SERVICE_KEYS = new Set(['action', 'perform_action', 'service'])
const ENTITY_ID = /\b(?:switch|light|media_player|sensor|binary_sensor|input_boolean|input_select|input_number|input_text|input_button|script|scene|fan|cover|climate|lock|vacuum|camera|button|select|number|person|device_tracker|weather|sun|zone)\.[a-z0-9_]+\b/g

function services(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => services(item, out))
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (SERVICE_KEYS.has(key) && typeof child === 'string' && child.includes('.')) out.add(child)
      else services(child, out)
    }
  }

  return out
}

function entitiesOf(config: unknown): string[] {
  const used = new Set(JSON.stringify(config).match(ENTITY_ID) ?? [])

  services(config).forEach((service) => used.delete(service))

  return [...used].sort()
}

// Home Assistant names a YAML-defined entity after the slug of its name; helpers after their key.
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

function testHaEntities(): Set<string> {
  // `!include_dir_merge_named` only loads themes; the test reads entities, so the tag resolves to its path.
  const include = { tag: '!include_dir_merge_named', resolve: (path: string) => path }
  const config = parse(readFileSync('docker/ha-config/configuration.yaml', 'utf8'), { customTags: [include] }) as Record<string, any>
  const ids = new Set<string>()

  for (const domain of ['input_boolean', 'input_select', 'input_number', 'input_text', 'input_button']) {
    Object.keys(config[domain] ?? {}).forEach((key) => ids.add(`${domain}.${key}`))
  }

  for (const block of config.template ?? []) {
    for (const [domain, items] of Object.entries(block as Record<string, { name: string }[]>)) {
      items.forEach((item) => ids.add(`${domain}.${slug(item.name)}`))
    }
  }

  for (const domain of ['light', 'switch', 'media_player', 'sensor']) {
    for (const item of (config[domain] ?? []) as { name?: string }[]) if (item.name) ids.add(`${domain}.${slug(item.name)}`)
  }

  return ids
}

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
