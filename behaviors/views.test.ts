import { beforeEach, describe, expect, test } from 'vitest'
import { createToggleStore, type Hass } from './toggle-store'
import { bulbPosition, bulbStyle, chandelierTitle, discoTitle, groupAvailable, inkBar, lampArt, mediaLabel, printerLabel, switchLabel } from './views'

let now = 0
const store = () => createToggleStore({ clock: () => now, schedule: () => {}, refreshCards: () => {} })

function hassOf(states: Record<string, { state: string; attributes?: Record<string, unknown> }>): Hass {
  return {
    states: Object.fromEntries(Object.entries(states).map(([id, s]) => [id, { state: s.state, attributes: s.attributes ?? {} }])),
    callService: () => {},
  }
}

beforeEach(() => {
  now = 1000
})

describe('labels', () => {
  test('switch label covers unavailable, on and off', () => {
    expect(switchLabel({ on: false, status: 'unavailable' })).toBe('Недоступно')
    expect(switchLabel({ on: true, status: 'pending' })).toBe('Увімкнено')
    expect(switchLabel({ on: false, status: 'settled' })).toBe('Вимкнено')
  })

  test('media label: the real state when settled, the tapped target at once, the no-answer hint after the timeout', () => {
    expect(mediaLabel({ on: true, status: 'settled' }, 'playing')).toBe('Відтворює')
    expect(mediaLabel({ on: true, status: 'settled' }, 'buffering')).toBe('Завантажує')
    expect(mediaLabel({ on: true, status: 'pending' }, 'off')).toBe('Увімкнено')
    expect(mediaLabel({ on: false, status: 'pending' }, 'playing')).toBe('Вимкнено')
    expect(mediaLabel({ on: false, status: 'timed-out' }, 'off')).toBe('Немає відповіді')
    expect(mediaLabel({ on: false, status: 'unavailable' }, undefined)).toBe('Недоступний')
  })

  test('a state without a Ukrainian label reads as unknown, never as the raw English state', () => {
    expect(mediaLabel({ on: false, status: 'settled' }, 'weird')).toBe('Невідомо')
    expect(printerLabel('weird')).toBe('Невідомо')
    expect(printerLabel('printing')).toBe('Друкує')
    expect(printerLabel(undefined)).toBe('Недоступний')
  })
})

describe('chandelier', () => {
  const ids = ['light.a', 'light.b', 'light.c']

  test('title shows how many bulbs are on', () => {
    const hass = hassOf({ 'light.a': { state: 'on' }, 'light.b': { state: 'off' }, 'light.c': { state: 'on' } })

    expect(chandelierTitle(hass, store(), ids)).toContain('2 з 3 увімкнено')
  })

  test('title says unavailable when every bulb is gone and none when the list is empty', () => {
    const gone = hassOf({ 'light.a': { state: 'unavailable' }, 'light.b': { state: 'unavailable' }, 'light.c': { state: 'unavailable' } })

    expect(chandelierTitle(gone, store(), ids)).toContain('Недоступна')
    expect(chandelierTitle(gone, store(), [])).toContain('Немає ламп')
  })

  test('an unavailable bulb gets a dashed border and reduced opacity', () => {
    const style = bulbStyle(hassOf({ 'light.a': { state: 'unavailable' } }), store(), 'light.a')

    expect(style.border).toBe('2px dashed rgba(255,255,255,0.35)')
    expect(style.opacity).toBe('0.55')
  })

  test('an on bulb glows in its own rgb color and an off bulb is flat dark', () => {
    const on = bulbStyle(hassOf({ 'light.a': { state: 'on', attributes: { rgb_color: [1, 2, 3] } } }), store(), 'light.a')
    const off = bulbStyle(hassOf({ 'light.a': { state: 'off' } }), store(), 'light.a')

    expect(on.background).toContain('rgb(1,2,3)')
    expect(on.boxShadow).toBe('0 0 28px 8px rgb(1,2,3)88')
    expect(off.background).toBe('#33333f')
    expect(off.boxShadow).toBe('none')
  })

  test('a pending tap shows the bulb on before the light confirms', () => {
    const s = store()
    const hass = hassOf({ 'light.a': { state: 'off' } })
    s.toggle(hass, ['light.a'])

    expect(bulbStyle(hass, s, 'light.a').boxShadow).not.toBe('none')
  })
})

describe('lamp art', () => {
  test('lamp art is warm while on, dark while off, and a pending on shows warm at once', () => {
    const s = store()
    const hass = hassOf({ 'switch.lamp': { state: 'off' } })

    expect(lampArt(hass, s, 'switch.lamp', 'k')).toContain("fill='#3a3a42'")

    s.toggle(hass, ['switch.lamp'])

    expect(lampArt(hass, s, 'switch.lamp', 'k')).toContain("fill='#fff3d0'")
  })
})

describe('disco and printer', () => {
  test('disco title shows the effect only while on', () => {
    const hass = hassOf({ 'input_boolean.disco_mode': { state: 'on' }, 'input_select.disco_effect': { state: 'Хвиля' } })

    expect(discoTitle(hass, store())).toContain('Хвиля')
    expect(discoTitle(hassOf({ 'input_boolean.disco_mode': { state: 'off' }, 'input_select.disco_effect': { state: 'Хвиля' } }), store())).toContain('Вимкнено')
  })

  test('ink bar clamps to 0-100 and shows a dash for a non number', () => {
    expect(inkBar('Ч', '#fff', '25')).toContain('width:25%')
    expect(inkBar('Ч', '#fff', '250')).toContain('width:100%')
    expect(inkBar('Ч', '#fff', 'unknown')).toContain('—')
  })
})

describe('bulb position', () => {
  test('extra bulbs spread across the frame by count and stay on the shade arc', () => {
    const position = bulbPosition(3, 6)

    expect(position.left).toBe('57%')
    expect(parseFloat(position.top.slice(5))).toBeCloseTo(69, 5)
  })

  test('a single bulb sits in the middle', () => {
    expect(bulbPosition(0, 1).left).toBe('50%')
  })
})

test('a timed-out switch says there was no response', () => {
  expect(switchLabel({ on: false, status: 'timed-out' })).toBe('Немає відповіді')
})

describe('disco mode goes through the toggle store', () => {
  const off = hassOf({ 'input_boolean.disco_mode': { state: 'off' }, 'input_select.disco_effect': { state: 'Хвиля' } })

  test('a tap shows the effect at once, and the no-answer hint when the mode never turns on', () => {
    const s = store()

    s.toggle(off, ['input_boolean.disco_mode'])
    expect(discoTitle(off, s)).toContain('Хвиля')
    now += 7000
    expect(discoTitle(off, s)).toContain('Немає відповіді')
  })

  test('an unavailable mode says so', () => {
    expect(discoTitle(hassOf({ 'input_boolean.disco_mode': { state: 'unavailable' } }), store())).toContain('Недоступно')
  })
})

describe('group availability', () => {
  const ids = ['light.a', 'light.b']

  test('the group is unavailable only when every member is', () => {
    expect(groupAvailable(hassOf({ 'light.a': { state: 'unavailable' }, 'light.b': { state: 'off' } }), store(), ids)).toBe(true)
    expect(groupAvailable(hassOf({ 'light.a': { state: 'unavailable' } }), store(), ids)).toBe(false)
    expect(groupAvailable(hassOf({}), store(), [])).toBe(false)
  })
})
