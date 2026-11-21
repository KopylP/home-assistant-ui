import { expect, test } from 'vitest'
import { resolveMembers } from './chandelier-members'

const fallback = ['light.a', 'light.b', 'light.c']

test('group members win over cache and fallback', () => {
  expect(resolveMembers({ entity_id: ['light.x'] }, ['light.y'], fallback)).toEqual(['light.x'])
})

test('missing group uses the cache', () => {
  expect(resolveMembers(undefined, ['light.y'], fallback)).toEqual(['light.y'])
})

test('missing group and cache use the fallback', () => {
  expect(resolveMembers({}, null, fallback)).toEqual(fallback)
})

test('more than six members are cut to six', () => {
  const many = Array.from({ length: 9 }, (_, i) => `light.n${i}`)

  expect(resolveMembers({ entity_id: many }, null, fallback)).toHaveLength(6)
})

test('an empty group list falls back instead of hiding every bulb', () => {
  expect(resolveMembers({ entity_id: [] }, null, fallback)).toEqual(fallback)
  expect(resolveMembers(undefined, [], fallback)).toEqual(fallback)
})

test('a corrupt cache is ignored', () => {
  expect(resolveMembers(undefined, { a: 1 }, fallback)).toEqual(fallback)
  expect(resolveMembers(undefined, 'light.x', fallback)).toEqual(fallback)
  expect(resolveMembers(undefined, [1, 2], fallback)).toEqual(fallback)
})
