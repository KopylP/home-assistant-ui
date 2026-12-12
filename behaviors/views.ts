import { renderIcon } from '../assets/index'
import { tokens } from '../tokens/index'
import type { Display } from './confirmed-toggle'
import type { Hass, ToggleStore } from './toggle-store'

const c = tokens.color

const MEDIA_LABELS: Record<string, string> = {
  on: 'Увімкнено',
  off: 'Вимкнено',
  idle: 'Очікує',
  playing: 'Відтворює',
  paused: 'Пауза',
  standby: 'Очікує',
  buffering: 'Завантажує',
  unavailable: 'Недоступний',
  unknown: 'Невідомо',
}

const PRINTER_LABELS: Record<string, string> = {
  idle: 'Готовий',
  printing: 'Друкує',
  stopped: 'Зупинено',
  unavailable: 'Недоступний',
  unknown: 'Невідомо',
}

export function switchLabel(display: Display): string {
  if (display.status === 'unavailable') return 'Недоступно'

  if (display.status === 'timed-out') return 'Немає відповіді'

  return display.on ? 'Увімкнено' : 'Вимкнено'
}

const UNKNOWN = 'Невідомо'

// A tap shows its target at once and the no-answer hint after the timeout, as on a switch; once settled, the label
// says what the player does. A state without a Ukrainian label reads as unknown, never as the raw English state.
export function mediaLabel(display: Display, state: string | undefined): string {
  if (display.status === 'unavailable') return 'Недоступний'

  if (display.status !== 'settled') return switchLabel(display)

  return MEDIA_LABELS[state ?? 'unavailable'] ?? UNKNOWN
}

export function printerLabel(state: string | undefined): string {
  return PRINTER_LABELS[state ?? 'unavailable'] ?? UNKNOWN
}

function titleBlock(title: string, subtitle: string, active: boolean): string {
  return (
    `<div style='display:flex;flex-direction:column;align-items:flex-start;gap:2px;white-space:nowrap;line-height:1.3'>` +
    `<span style='font-size:20px;font-weight:600;color:${c.textPrimary}'>${title}</span>` +
    `<span style='font-size:14px;color:${active ? c.accent : c.textSecondary}'>${subtitle}</span></div>`
  )
}

export function chandelierTitle(hass: Hass, store: ToggleStore, ids: string[]): string {
  const n = ids.length
  const on = ids.filter((id) => store.display(hass, id).on).length
  const gone = ids.filter((id) => store.display(hass, id).status === 'unavailable').length

  const label = n === 0 ? 'Немає ламп' : gone === n ? 'Недоступна' : on === 0 ? 'Вимкнено' : `${on} з ${n} увімкнено`

  return titleBlock('Люстра', label, on > 0)
}

export function groupOn(hass: Hass, store: ToggleStore, ids: string[]): boolean {
  return ids.some((id) => store.display(hass, id).on)
}

// A group is available while at least one member is: an unavailable group dims its controls and ignores taps.
export function groupAvailable(hass: Hass, store: ToggleStore, ids: string[]): boolean {
  return ids.some((id) => store.display(hass, id).status !== 'unavailable')
}

export type BulbStyle = { background: string; boxShadow: string; border: string; opacity: string }

export function bulbStyle(hass: Hass, store: ToggleStore, id: string | undefined): BulbStyle {
  const state = id === undefined ? undefined : hass.states[id]
  const display = id === undefined ? { on: false, status: 'unavailable' } : store.display(hass, id)

  const rgb = display.on ? state?.attributes.rgb_color : undefined
  const color = rgb ? `rgb(${rgb.join(',')})` : c.bulbDefault

  const missing = state === undefined || state.state === 'unavailable'

  return {
    background: display.on ? `radial-gradient(circle at 35% 30%, ${c.white} 0%, ${color} 62%)` : c.bulbOff,
    boxShadow: display.on ? `0 0 28px 8px ${color}88` : 'none',
    border: missing
      ? `2px dashed ${c.bulbRingMissing}`
      : display.on
        ? `2px solid ${c.bulbRingOn}`
        : `2px solid ${c.bulbRingOff}`,
    opacity: missing ? '0.55' : '1',
  }
}

export function brightnessColor(hass: Hass, ids: string[]): string {
  const colors = ids.flatMap((id) => {
    const state = hass.states[id]

    return state?.state === 'on' && state.attributes.rgb_color ? [(state.attributes.rgb_color as number[]).join(',')] : []
  })
  const unique = [...new Set(colors)]

  return unique.length === 1 ? `rgb(${unique[0]})` : c.brightnessFallback
}

const FADE_MS = tokens.motion.fadeMs

function fadeKeyframes(): string {
  return '<style>@keyframes lampIn{from{opacity:0}to{opacity:1}}@keyframes lampOut{from{opacity:1}to{opacity:0}}@keyframes lampFill{from{fill:var(--a)}to{fill:var(--b)}}</style>'
}

export function lampArt(hass: Hass, store: ToggleStore, entity: string, key: string): string {
  const { on } = store.display(hass, entity)
  const progress = store.fade(key, on)
  const fadeStyle = progress.animating
    ? `animation:${on ? 'lampIn' : 'lampOut'} ${FADE_MS}ms ease both;animation-delay:-${progress.delayMs}ms;`
    : ''

  return (
    fadeKeyframes() +
    renderIcon('lamp', { on, warm: c.lampWarm, off: c.lampOff, dark: c.lampDark, brass: c.brass, glow: c.glow, fadeStyle })
  )
}

export function lampGlow(hass: Hass, store: ToggleStore, entity: string, key: string): string {
  const { on } = store.display(hass, entity)
  const progress = store.fade(key, on)

  if (!on && !progress.animating) return ''

  const fade = progress.animating
    ? `animation:${on ? 'lampIn' : 'lampOut'} ${FADE_MS}ms ease both;animation-delay:-${progress.delayMs}ms;`
    : ''

  return (
    fadeKeyframes() +
    `<div style='width:100%;height:100%;background:radial-gradient(circle at 50% 30%, ${c.accentGlow}, ${c.surface} 72%);${fade}'></div>`
  )
}

export const DISCO_MODE = 'input_boolean.disco_mode'

// The mode switch goes through the toggle store, so the title follows a tap at once and says when the mode never came on.
export function discoTitle(hass: Hass, store: ToggleStore): string {
  const display = store.display(hass, DISCO_MODE)
  const effect = hass.states['input_select.disco_effect']?.state ?? ''
  const subtitle = display.status === 'settled' || display.status === 'pending' ? (display.on ? effect : 'Вимкнено') : switchLabel(display)

  return titleBlock('Диско', subtitle, display.on && display.status !== 'timed-out')
}

export function inkBar(letter: string, fill: string, raw: string | undefined): string {
  const parsed = raw === undefined ? NaN : parseFloat(raw)
  const ok = !isNaN(parsed)
  const value = ok ? Math.max(0, Math.min(100, parsed)) : 0

  return (
    `<div style="flex:1;display:flex;align-items:center;gap:6px"><span style="font-size:12px;opacity:.7">${letter}</span>` +
    `<div style="flex:1;height:6px;border-radius:3px;background:${c.inkTrack};overflow:hidden"><div style="width:${value}%;height:100%;background:${fill}"></div></div>` +
    `<span style="font-size:12px;width:32px;text-align:right">${ok ? Math.round(value) + '%' : '—'}</span></div>`
  )
}

export function inkBars(hass: Hass): string {
  return (
    '<div style="display:flex;flex-direction:column;gap:6px">' +
    inkBar('Ч', c.inkBlack, hass.states['sensor.canon_ts3700_series_black']?.state) +
    inkBar('К', c.inkColor, hass.states['sensor.canon_ts3700_series_color']?.state) +
    '</div>'
  )
}

export function bulbPosition(index: number, count: number): { left: string; top: string } {
  const x = count <= 1 ? 50 : 15 + (70 * index) / (count - 1)
  const depth = 1 - Math.abs(x - 50) / 35
  const stem = 40 + 54 + 8 * depth

  return { left: `${x}%`, top: `calc(${((stem + 10) / 160) * 100}% + 23px)` }
}
