import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { buildDashboards } from '../dashboards/bedroom'
import { mdi, mdiNames, missingIcons } from './mdi'

// Source folders whose card configs could carry an icon name. Tests may name icons to assert on them.
const SOURCES = ['components', 'dashboards', 'behaviors', 'bundle', 'tokens', 'theme']

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)

    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.(ts|json)$/.test(name) && !name.endsWith('.test.ts') ? [path] : []
  })
}

describe('mdi icon registry', () => {
  test('every role names one well-formed mdi icon', () => {
    for (const [role, name] of Object.entries(mdi)) expect(name, role).toMatch(/^mdi:[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  test('one icon means one thing: no two roles share an icon', () => {
    const names = Object.values(mdi)

    expect(new Set(names).size).toBe(names.length)
  })

  test('no card or dashboard writes an mdi name of its own; it asks the registry for a role', () => {
    const offenders = SOURCES.flatMap(sourceFiles).filter((file) => /mdi:[a-z0-9]/.test(readFileSync(file, 'utf8')))

    expect(offenders).toEqual([])
  })

  test('every icon on every managed dashboard comes from the registry', () => {
    const known = new Set<string>(Object.values(mdi))
    const used = mdiNames(buildDashboards())

    expect(used.length).toBeGreaterThan(0)
    expect(used.filter((name) => !known.has(name))).toEqual([])
  })

  test('mdiNames finds nested icon names once each and ignores other strings', () => {
    expect(mdiNames({ icon: 'mdi:bed', cards: [{ icon: 'mdi:bed' }, { icon: '' }, { name: 'mdi' }, { x: ['mdi:power'] }] })).toEqual(['mdi:bed', 'mdi:power'])
  })

  test('missingIcons reports names the HA icon list does not have', () => {
    const list = [{ name: 'bed' }, { name: 'power' }]

    expect(missingIcons(['mdi:bed', 'mdi:power'], list)).toEqual([])
    expect(missingIcons(['mdi:bed', 'mdi:bedd'], list)).toEqual(['mdi:bedd'])
  })
})
