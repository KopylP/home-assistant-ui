import { expect, test } from 'vitest'
import { fadeProgress } from './fade'

test('no change recorded means not animating', () => {
  expect(fadeProgress(undefined, 1000)).toEqual({ animating: false, delayMs: 0 })
})

test('300 ms after a change it animates with delay 300', () => {
  expect(fadeProgress(1000, 1300)).toEqual({ animating: true, delayMs: 300 })
})

test('after 700 ms it no longer animates', () => {
  expect(fadeProgress(1000, 1700).animating).toBe(false)
})
