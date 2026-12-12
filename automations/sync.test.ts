// Every automation the repo owns stays in step with the test HA and with the other automations (ADR-0010).
import { describe, expect, test } from 'vitest'
import { testHaEntities } from '../scripts/test-ha'
import { automationProblems } from './check'
import { automation, turnOff } from './define'
import { AUTOMATIONS } from './index'

const available = testHaEntities()

describe('the automations this repo owns', () => {
  test('have no problems: unique ids and aliases, the prefix, entities the test HA defines', () => {
    expect(automationProblems(AUTOMATIONS, available)).toEqual([])
  })
})

describe('automationProblems', () => {
  const ok = automation({
    id: 'torchere_off_at_night',
    alias: 'Торшер: вимкнути вночі',
    description: 'Вимикає торшер о 01:00.',
    triggers: [{ trigger: 'time', at: '01:00:00' }],
    actions: [turnOff('switch.smart_plug_mini')],
  })

  test('passes a well-formed automation', () => {
    expect(automationProblems([ok], available)).toEqual([])
  })

  test('reports a duplicate id and a duplicate alias (HA would name the second entity automation.<alias>_2)', () => {
    expect(automationProblems([ok, { ...ok }], available)).toEqual([
      'nocturne_torchere_off_at_night: the id is used twice',
      'nocturne_torchere_off_at_night: the alias «Торшер: вимкнути вночі» is used twice',
    ])
  })

  test('reports an automation not built by automation(), without the prefix', () => {
    expect(automationProblems([{ ...ok, id: 'torchere' }], available)).toEqual(['torchere: the id lacks the nocturne_ prefix, build it with automation()'])
  })

  test('reports an entity the test HA does not define (pitfall R3)', () => {
    expect(automationProblems([{ ...ok, actions: [turnOff('switch.nope')] }], available)).toEqual([
      'nocturne_torchere_off_at_night: switch.nope is not in docker/ha-config/configuration.yaml',
    ])
  })
})
