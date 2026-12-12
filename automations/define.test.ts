import { describe, expect, test } from 'vitest'
import { automation, entityIdsOf, PREFIX, turnOff, turnOn } from './define'

const base = {
  id: 'torchere_off_at_night',
  alias: 'Торшер: вимкнути вночі',
  description: 'Вимикає торшер о 01:00, якщо його забули.',
  triggers: [{ trigger: 'time' as const, at: '01:00:00' }],
  actions: [turnOff('switch.smart_plug_mini')],
}

describe('automation()', () => {
  test('prefixes the id, so the repo can tell its own automations from the owner’s', () => {
    expect(automation(base).id).toBe(`${PREFIX}torchere_off_at_night`)
  })

  test('fills HA 2024.10+ keys with defaults: single mode, no conditions', () => {
    expect(automation(base)).toEqual({
      id: 'nocturne_torchere_off_at_night',
      alias: base.alias,
      description: base.description,
      mode: 'single',
      triggers: base.triggers,
      conditions: [],
      actions: [{ action: 'switch.turn_off', target: { entity_id: 'switch.smart_plug_mini' } }],
    })
  })

  test.each([
    ['an id that is not snake_case', { id: 'Torchere-Off' }, /snake_case/],
    ['an id that already carries the prefix', { id: 'nocturne_x' }, /prefix/],
    ['an empty alias', { alias: ' ' }, /alias/],
    ['an empty description', { description: '' }, /description/],
    ['no trigger', { triggers: [] }, /trigger/],
    ['no action', { actions: [] }, /action/],
  ])('refuses %s', (_name, change, message) => {
    expect(() => automation({ ...base, ...change })).toThrow(message)
  })

  test('turnOn and turnOff pick the service from the entity domain', () => {
    expect(turnOn('light.liustra_spalnia', { brightness_pct: 40 })).toEqual({ action: 'light.turn_on', target: { entity_id: 'light.liustra_spalnia' }, data: { brightness_pct: 40 } })
    expect(turnOff(['switch.a', 'switch.b'])).toEqual({ action: 'switch.turn_off', target: { entity_id: ['switch.a', 'switch.b'] } })
    expect(() => turnOn(['switch.a', 'light.b'])).toThrow(/one domain/)
  })

  test('entityIdsOf lists the entities of triggers, conditions and actions, not the services', () => {
    const a = automation({
      ...base,
      triggers: [{ trigger: 'state', entity_id: 'input_boolean.disco_mode', to: 'on' }],
      conditions: [{ condition: 'state', entity_id: 'sun.sun', state: 'below_horizon' }],
      actions: [turnOn('light.liustra_spalnia'), { delay: { minutes: 1 } }, turnOff('switch.smart_plug_mini')],
    })

    expect(entityIdsOf(a)).toEqual(['input_boolean.disco_mode', 'light.liustra_spalnia', 'sun.sun', 'switch.smart_plug_mini'])
  })
})
