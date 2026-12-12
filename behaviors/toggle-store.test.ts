import { beforeEach, describe, expect, test } from 'vitest'
import { CONFIRM_TIMEOUT_MS } from './confirmed-toggle'
import { createToggleStore, type Hass } from './toggle-store'

type Call = { domain: string; service: string; data: unknown }

let now = 0
let calls: Call[]
let scheduled: { fn: () => void; ms: number }[]
let refreshed: number

function fakeHass(states: Record<string, string>): Hass {
  return {
    states: Object.fromEntries(Object.entries(states).map(([id, state]) => [id, { state, attributes: {} }])),
    callService: (domain, service, data) => void calls.push({ domain, service, data }),
  }
}

function makeStore() {
  return createToggleStore({
    clock: () => now,
    schedule: (fn, ms) => scheduled.push({ fn, ms }),
    refreshCards: () => {
      refreshed++
    },
  })
}

beforeEach(() => {
  now = 1000
  calls = []
  scheduled = []
  refreshed = 0
})

describe('toggle store', () => {
  test('toggling an off switch calls turn_on with the entity id and shows on immediately', () => {
    const store = makeStore()
    const hass = fakeHass({ 'switch.lamp': 'off' })

    store.toggle(hass, ['switch.lamp'])

    expect(calls).toEqual([{ domain: 'switch', service: 'turn_on', data: { entity_id: 'switch.lamp' } }])
    expect(store.display(hass, 'switch.lamp')).toEqual({ on: true, status: 'pending' })
  })

  test('after the timeout without confirmation the display falls back to the real state', () => {
    const store = makeStore()
    const hass = fakeHass({ 'switch.lamp': 'off' })
    store.toggle(hass, ['switch.lamp'])

    now += CONFIRM_TIMEOUT_MS + 1

    expect(store.display(hass, 'switch.lamp')).toEqual({ on: false, status: 'timed-out' })
  })

  test('toggling a group turns all off when any is on, using one service call with the id list', () => {
    const store = makeStore()
    const hass = fakeHass({ 'light.a': 'on', 'light.b': 'off' })

    store.toggle(hass, ['light.a', 'light.b'])

    expect(calls).toEqual([{ domain: 'light', service: 'turn_off', data: { entity_id: ['light.a', 'light.b'] } }])
  })

  test('toggling only unavailable entities makes no call', () => {
    const store = makeStore()
    const hass = fakeHass({ 'switch.lamp': 'unavailable' })

    store.toggle(hass, ['switch.lamp'])

    expect(calls).toEqual([])
  })

  test('cards are refreshed at once and again after the confirm window', () => {
    const store = makeStore()
    store.toggle(fakeHass({ 'switch.lamp': 'off' }), ['switch.lamp'])

    expect(refreshed).toBe(1)
    expect(scheduled.map((s) => s.ms)).toEqual([CONFIRM_TIMEOUT_MS + 100])

    scheduled[0]?.fn()

    expect(refreshed).toBe(2)
  })

  test('two quick taps on one entity end with the opposite target and two service calls', () => {
    const store = makeStore()
    const hass = fakeHass({ 'switch.lamp': 'off' })

    store.toggle(hass, ['switch.lamp'])
    store.toggle(hass, ['switch.lamp'])

    expect(calls.map((c) => c.service)).toEqual(['turn_on', 'turn_off'])
    expect(store.display(hass, 'switch.lamp').on).toBe(false)
  })

  test('fade reports no animation on first sight and animates after a change', () => {
    const store = makeStore()

    expect(store.fade('card', true).animating).toBe(false)

    now += 100
    expect(store.fade('card', false)).toEqual({ animating: true, delayMs: 0 })

    now += 200
    expect(store.fade('card', false)).toEqual({ animating: true, delayMs: 200 })
  })

  test('once the real state confirms the target, a later external flip is shown at once', () => {
    const store = makeStore()
    store.toggle(fakeHass({ 'switch.lamp': 'off' }), ['switch.lamp'])

    now += 1000
    expect(store.display(fakeHass({ 'switch.lamp': 'on' }), 'switch.lamp')).toEqual({ on: true, status: 'settled' })

    now += 2000
    expect(store.display(fakeHass({ 'switch.lamp': 'off' }), 'switch.lamp')).toEqual({ on: false, status: 'settled' })
  })

  test('two taps inside the window reverse the target and send both service calls', () => {
    const store = makeStore()
    const hass = fakeHass({ 'switch.lamp': 'off' })

    store.toggle(hass, ['switch.lamp'])
    now += 500
    store.toggle(hass, ['switch.lamp'])

    expect(calls.map((c) => c.service)).toEqual(['turn_on', 'turn_off'])
    expect(store.display(hass, 'switch.lamp')).toEqual({ on: false, status: 'settled' })
  })

  test('a rejected service call refreshes the cards instead of throwing', async () => {
    const store = makeStore()
    const hass = { ...fakeHass({ 'switch.lamp': 'off' }), callService: () => Promise.reject(new Error('boom')) }

    store.toggle(hass, ['switch.lamp'])
    const before = refreshed
    await Promise.resolve()
    await Promise.resolve()

    expect(refreshed).toBeGreaterThan(before)
  })
})

describe('media players', () => {
  test('playing, paused, idle and buffering count as on; standby as off', () => {
    const store = makeStore()

    for (const state of ['playing', 'paused', 'idle', 'buffering', 'on']) expect(store.display(fakeHass({ 'media_player.p': state }), 'media_player.p').on).toBe(true)
    for (const state of ['off', 'standby']) expect(store.display(fakeHass({ 'media_player.p': state }), 'media_player.p').on).toBe(false)
  })

  test('a tap on a playing player turns it off, and playing confirms a tap that turned it on', () => {
    const store = makeStore()

    store.toggle(fakeHass({ 'media_player.p': 'playing' }), ['media_player.p'])
    expect(calls[0]).toMatchObject({ domain: 'media_player', service: 'turn_off' })

    const other = makeStore()

    other.toggle(fakeHass({ 'media_player.q': 'off' }), ['media_player.q'])
    expect(other.display(fakeHass({ 'media_player.q': 'playing' }), 'media_player.q')).toEqual({ on: true, status: 'settled' })
  })

  test('idle stays unknown for other domains', () => {
    expect(makeStore().display(fakeHass({ 'vacuum.v': 'idle' }), 'vacuum.v').on).toBe(false)
  })
})
