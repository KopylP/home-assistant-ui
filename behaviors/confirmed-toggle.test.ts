import { describe, expect, test } from 'vitest'
import { CONFIRM_TIMEOUT_MS, observe, pend, resolveDisplay, tap, type ToggleState } from './confirmed-toggle'

const idle: ToggleState = { kind: 'idle' }

describe('confirmedToggle', () => {
  test('tap from idle on a real off switch becomes pending with target on', () => {
    expect(tap(idle, 'off', 1000)).toEqual({ kind: 'pending', target: true, at: 1000 })
  })

  test('pending shows the target immediately with status pending', () => {
    const state = tap(idle, 'off', 1000)

    expect(resolveDisplay(state, 'off', 1100)).toEqual({ on: true, status: 'pending' })
  })

  test('observing the real state equal to the target clears pending', () => {
    const state = tap(idle, 'off', 1000)

    expect(observe(state, 'on', 1200)).toEqual(idle)
  })

  test('pending older than the timeout falls back to the real state', () => {
    const state = tap(idle, 'off', 1000)

    expect(resolveDisplay(state, 'off', 1000 + CONFIRM_TIMEOUT_MS + 1)).toEqual({ on: false, status: 'timed-out' })
  })

  test('second tap while pending flips the target and resets the time', () => {
    const state = tap(tap(idle, 'off', 1000), 'off', 2000)

    expect(state).toEqual({ kind: 'pending', target: false, at: 2000 })
  })

  test('tap while unavailable stays idle', () => {
    expect(tap(idle, 'unavailable', 1000)).toEqual(idle)
  })

  test('real state unavailable while pending shows unavailable and off', () => {
    const state = tap(idle, 'off', 1000)

    expect(resolveDisplay(state, 'unavailable', 1100)).toEqual({ on: false, status: 'unavailable' })
  })

  test('external flip to off while pending on, after timeout, shows off', () => {
    const state = tap(idle, 'off', 1000)

    expect(resolveDisplay(state, 'off', 1000 + CONFIRM_TIMEOUT_MS + 500).on).toBe(false)
  })

  test('observe after the timeout clears pending even without confirmation', () => {
    const state = tap(idle, 'off', 1000)

    expect(observe(state, 'off', 1000 + CONFIRM_TIMEOUT_MS + 1)).toEqual(idle)
  })

  test('idle display mirrors the real state', () => {
    expect(resolveDisplay(idle, 'on', 5)).toEqual({ on: true, status: 'settled' })
  })

  test('pend sets an explicit target for group toggles', () => {
    expect(pend(false, 7)).toEqual({ kind: 'pending', target: false, at: 7 })
  })
})

test('tap on a timed-out pending state flips the real state, not the stale target', () => {
  const stale = pend(true, 0)

  expect(tap(stale, 'off', CONFIRM_TIMEOUT_MS + 1)).toEqual(pend(true, CONFIRM_TIMEOUT_MS + 1))
  expect(tap(stale, 'on', CONFIRM_TIMEOUT_MS + 1)).toEqual(pend(false, CONFIRM_TIMEOUT_MS + 1))
})
