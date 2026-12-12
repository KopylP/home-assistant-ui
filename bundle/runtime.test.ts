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

const states = (map: Record<string, string>) =>
  ({ states: Object.fromEntries(Object.entries(map).map(([id, state]) => [id, { state, attributes: {} }])), callService: () => {} }) as never

test('switchOn follows a tap at once and registers the card that asks', () => {
  const runtime = createRuntime({ storage: memoryStorage(), fallback })
  const hass = states({ 'media_player.p': 'off' })
  const card = { _config: {} }

  expect(runtime.switchOn(hass, card, 'media_player.p')).toBe(false)
  runtime.toggle(hass, { _config: {} }, ['media_player.p'])
  expect(runtime.switchOn(hass, card, 'media_player.p')).toBe(true)
  expect(runtime.mediaLabel(hass, 'media_player.p')).toBe('Увімкнено')

  const before = card._config
  runtime.refreshAll()
  expect(card._config).not.toBe(before)
})

test('groupAvailable is false only when every chandelier member is unavailable', () => {
  const runtime = createRuntime({ storage: memoryStorage(), fallback: ['light.a', 'light.b'] })

  expect(runtime.groupAvailable(states({ 'light.a': 'unavailable', 'light.b': 'off' }), { _config: {} })).toBe(true)
  expect(runtime.groupAvailable(states({ 'light.a': 'unavailable', 'light.b': 'unavailable' }), { _config: {} })).toBe(false)
})

test('discoTitle keeps the old one-argument call working and registers a card when given one', () => {
  const runtime = createRuntime({ storage: memoryStorage(), fallback })
  const hass = states({ 'input_boolean.disco_mode': 'on', 'input_select.disco_effect': 'Хвиля' })
  const card = { _config: {} }

  expect(runtime.discoTitle(hass)).toContain('Хвиля')
  expect(runtime.discoTitle(hass, card)).toContain('Хвиля')
  const before = card._config
  runtime.refreshAll()
  expect(card._config).not.toBe(before)
})
