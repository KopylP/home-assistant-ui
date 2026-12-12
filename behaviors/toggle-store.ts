import { CONFIRM_TIMEOUT_MS, observe, pend, resolveDisplay, type Display, type RealState, type ToggleState } from './confirmed-toggle'
import { fadeProgress, type FadeProgress } from './fade'

export type HassState = { state: string; attributes: Record<string, any> }

export type Hass = {
  states: Record<string, HassState | undefined>
  callService(domain: string, service: string, data: Record<string, unknown>): void | Promise<unknown>
}

export type StoreDeps = {
  clock: () => number
  schedule: (fn: () => void, ms: number) => void
  refreshCards: () => void
}

const REFRESH_MARGIN_MS = 100

// A media player that is on reports what it does (sync pitfall S10); standby is off.
const MEDIA_ON = new Set(['playing', 'paused', 'idle', 'buffering'])

export function realStateOf(hass: Hass, entity: string): RealState {
  const state = hass.states[entity]?.state

  if (state === 'on' || state === 'off' || state === 'unavailable') return state

  if (entity.startsWith('media_player.') && state !== undefined) {
    if (MEDIA_ON.has(state)) return 'on'
    if (state === 'standby') return 'off'
  }

  return state === undefined ? 'unavailable' : 'unknown'
}

export function createToggleStore(deps: StoreDeps) {
  const toggles = new Map<string, ToggleState>()
  const fades = new Map<string, { on: boolean; changedAt: number | undefined }>()

  function display(hass: Hass, entity: string): Display {
    const real = realStateOf(hass, entity)
    const now = deps.clock()
    const current = toggles.get(entity) ?? { kind: 'idle' }
    const timedOut = current.kind === 'pending' && now - current.at > CONFIRM_TIMEOUT_MS

    // A timed-out entry stays so the card can show "timed-out"; a confirmed one is dropped at once.
    if (!timedOut && observe(current, real, now).kind === 'idle') toggles.delete(entity)

    return resolveDisplay(toggles.get(entity) ?? { kind: 'idle' }, real, now)
  }

  function toggle(hass: Hass, entities: string[]): void {
    const available = entities.filter((entity) => realStateOf(hass, entity) !== 'unavailable')

    if (available.length === 0) return

    const now = deps.clock()
    const anyOn = available.some((entity) => display(hass, entity).on)
    const target = !anyOn

    available.forEach((entity) => toggles.set(entity, pend(target, now)))

    const domain = (available[0] as string).split('.')[0] as string
    const entityId = available.length === 1 ? (available[0] as string) : available

    try {
      const result: unknown = hass.callService(domain, target ? 'turn_on' : 'turn_off', { entity_id: entityId })

      if (result instanceof Promise) result.catch(() => deps.refreshCards())
    } catch {
      deps.refreshCards()
    }

    deps.refreshCards()
    deps.schedule(deps.refreshCards, CONFIRM_TIMEOUT_MS + REFRESH_MARGIN_MS)
  }

  function fade(key: string, on: boolean): FadeProgress {
    const now = deps.clock()
    const seen = fades.get(key)

    if (seen === undefined) {
      fades.set(key, { on, changedAt: undefined })

      return fadeProgress(undefined, now)
    }

    if (seen.on !== on) fades.set(key, { on, changedAt: now })

    return fadeProgress(fades.get(key)?.changedAt, now)
  }

  return { display, toggle, fade }
}

export type ToggleStore = ReturnType<typeof createToggleStore>
