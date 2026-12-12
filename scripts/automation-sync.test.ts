import { describe, expect, test } from 'vitest'
import { automation, turnOff } from '../automations/define'
import { automationDrift, liveAutomations, notLoaded, planAutomationSync, unknownServices } from './automation-sync'

const mine = automation({
  id: 'torchere_off_at_night',
  alias: 'Торшер: вимкнути вночі',
  description: 'Вимикає торшер о 01:00.',
  triggers: [{ trigger: 'time', at: '01:00:00' }],
  actions: [turnOff('switch.smart_plug_mini')],
})

// automations.yaml as HA's config API writes it: the owner's UI automation, one of ours, one of ours that left the repo.
const LIVE_YAML = `- id: '1700000000000'
  alias: Ранок
  triggers: []
  actions: []
- id: nocturne_torchere_off_at_night
  alias: 'Торшер: вимкнути вночі'
  description: Вимикає торшер о 01:00.
  triggers:
  - trigger: time
    at: '01:00:00'
  conditions: []
  actions:
  - action: switch.turn_off
    target:
      entity_id: switch.smart_plug_mini
  mode: single
- id: nocturne_old_one
  alias: Старе
  triggers: []
  actions: []
`

describe('planAutomationSync', () => {
  test('saves every repo automation and deletes only prefixed ones that left the repo', () => {
    expect(planAutomationSync([mine], liveAutomations(LIVE_YAML))).toEqual({ save: ['nocturne_torchere_off_at_night'], remove: ['nocturne_old_one'] })
  })

  test('never deletes an automation made in the HA UI, even with an empty repo', () => {
    expect(planAutomationSync([], liveAutomations(LIVE_YAML)).remove).toEqual(['nocturne_torchere_off_at_night', 'nocturne_old_one'])
    expect(planAutomationSync([], [{ id: '1700000000000' }, { id: 'nocturne' }, { id: 'my_nocturne_x' }]).remove).toEqual([])
  })

  test('refuses to save an automation without the prefix', () => {
    expect(() => planAutomationSync([{ ...mine, id: 'x' }], [])).toThrow(/prefix/)
  })
})

describe('liveAutomations', () => {
  test('reads a missing or empty automations.yaml as no automations', () => {
    expect(liveAutomations('')).toEqual([])
    expect(liveAutomations('[]\n')).toEqual([])
  })

  test('skips entries without an id (YAML written by hand)', () => {
    expect(liveAutomations('- alias: x\n- id: a\n')).toEqual([{ id: 'a' }])
  })
})

describe('automationDrift', () => {
  test('a repo automation as HA stored it is not drift, whatever the key order', () => {
    expect(automationDrift([mine], liveAutomations(LIVE_YAML))).toEqual({ changed: [], missing: [], extra: ['nocturne_old_one'] })
  })

  test('reports an edit made in the HA UI, and one not deployed yet', () => {
    const edited = LIVE_YAML.replace("at: '01:00:00'", "at: '02:00:00'")
    const other = automation({ ...mine, id: 'other', alias: 'Інше', description: 'x' } as never)

    expect(automationDrift([mine, other], liveAutomations(edited))).toEqual({ changed: ['nocturne_torchere_off_at_night'], missing: ['nocturne_other'], extra: ['nocturne_old_one'] })
  })
})

describe('notLoaded', () => {
  test('names saved automations HA has no entity for (automations.yaml is not included)', () => {
    const states = [
      { entity_id: 'automation.torshier_vimknuti_vnochi', state: 'on', attributes: { id: 'nocturne_torchere_off_at_night' } },
      { entity_id: 'light.x', state: 'on', attributes: { id: 'nocturne_other' } },
    ]

    expect(notLoaded(['nocturne_torchere_off_at_night', 'nocturne_other'], states)).toEqual(['nocturne_other'])
  })
})

describe('unknownServices', () => {
  test('names services, nested ones included, that HA does not have: its own validation lets them through', () => {
    const services = { switch: { turn_off: {}, turn_on: {} }, light: { turn_on: {} } }
    const nested = { ...mine, actions: [{ if: [], then: [{ action: 'light.turn_on' as const }], else: [{ action: 'nope.nothing' as const }] }, ...mine.actions] }

    expect(unknownServices(mine, services)).toEqual([])
    expect(unknownServices(nested, services)).toEqual(['nope.nothing'])
  })
})
