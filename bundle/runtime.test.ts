import { expect, test } from 'vitest'
import { createRuntime } from './runtime'

const fallback = ['light.a']

function memoryStorage() {
  const data = new Map<string, string>()

  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

const hassWith = (group: unknown) => ({ states: { 'light.liustra_spalnia': group }, callService: () => {} }) as never

test('members come from the group and are cached for when the group goes offline', () => {
  const storage = memoryStorage()
  const runtime = createRuntime({ storage, fallback })

  expect(runtime.members(hassWith({ state: 'on', attributes: { entity_id: ['light.x', 'light.y'] } }))).toEqual(['light.x', 'light.y'])
  expect(runtime.members(hassWith(undefined))).toEqual(['light.x', 'light.y'])
})

test('members use the fallback when nothing is known and storage throws', () => {
  const storage = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  const runtime = createRuntime({ storage, fallback })

  expect(runtime.members(hassWith(undefined))).toEqual(fallback)
})

test('registered cards are refreshed by replacing their config', () => {
  const runtime = createRuntime({ storage: memoryStorage(), fallback })
  const card = { _config: { a: 1 } }
  const before = card._config

  runtime.register(card)
  runtime.refreshAll()

  expect(card._config).toEqual({ a: 1 })
  expect(card._config).not.toBe(before)
})
