export type RealState = 'on' | 'off' | 'unavailable' | 'unknown'

export type ToggleState = { kind: 'idle' } | { kind: 'pending'; target: boolean; at: number }

export type Display = {
  on: boolean
  status: 'settled' | 'pending' | 'timed-out' | 'unavailable'
}

export const CONFIRM_TIMEOUT_MS = 6000

const idle: ToggleState = { kind: 'idle' }

function isTimedOut(state: Extract<ToggleState, { kind: 'pending' }>, now: number): boolean {
  return now - state.at > CONFIRM_TIMEOUT_MS
}

export function tap(state: ToggleState, real: RealState, now: number): ToggleState {
  if (real === 'unavailable') return idle

  if (state.kind === 'pending' && !isTimedOut(state, now)) return { kind: 'pending', target: !state.target, at: now }

  return { kind: 'pending', target: real !== 'on', at: now }
}

export function observe(state: ToggleState, real: RealState, now: number): ToggleState {
  if (state.kind === 'idle') return state

  const confirmed = (real === 'on') === state.target && real !== 'unavailable' && real !== 'unknown'

  if (confirmed || isTimedOut(state, now)) return idle

  return state
}

export function resolveDisplay(state: ToggleState, real: RealState, now: number): Display {
  if (real === 'unavailable') return { on: false, status: 'unavailable' }

  if (state.kind === 'idle') return { on: real === 'on', status: 'settled' }

  if (isTimedOut(state, now)) return { on: real === 'on', status: 'timed-out' }

  return { on: state.target, status: 'pending' }
}

export function pend(target: boolean, now: number): ToggleState {
  return { kind: 'pending', target, at: now }
}
