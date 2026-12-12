import { tokens } from '../tokens/index'
import { guard } from './js'
import type { CardConfig, StyleEntry } from './types'

const c = tokens.color

export const PANEL_TEMPLATE = 'nocturne_panel'

export const entries = (record: Record<string, string>): StyleEntry[] =>
  Object.entries(record).map(([key, value]) => ({ [key]: value }))

export function panelStyles(): StyleEntry[] {
  return entries({
    background: c.surface,
    'border-radius': tokens.radius.card,
    padding: tokens.space.cardPadding,
    border: 'none',
    'box-shadow': 'none',
    overflow: 'hidden',
    color: c.textPrimary,
    '--ha-card-background': 'transparent',
    '--ha-card-box-shadow': 'none',
    '--ha-card-border-width': '0',
  })
}

export function panelTemplate(): CardConfig {
  return { styles: { card: panelStyles() } }
}

export function transparentCard(): StyleEntry[] {
  return entries({
    background: 'transparent',
    border: 'none',
    'box-shadow': 'none',
    padding: '0',
    '--ha-card-background': 'transparent',
    '--ha-card-box-shadow': 'none',
  })
}

// What a card does not do on tap must not look tappable: button-card gives every ha-card a pointer cursor.
export const notTappable = (): StyleEntry[] => entries({ cursor: 'default' })

// An unavailable card says so in secondary text (5.4:1, readable) and dims only its art and controls (design system,
// States): dimming the whole card took its text to 2.7:1. `dimmed` lists the parts to fade (custom_fields, img_cell, icon).
export function unavailableState(dimmed: { custom_fields?: string[]; img_cell?: boolean }): CardConfig {
  const faded = entries({ opacity: String(tokens.opacity.unavailable) })

  return {
    value: 'unavailable',
    styles: {
      name: entries({ color: c.textSecondary }),
      label: entries({ color: c.textSecondary, opacity: '1' }),
      ...(dimmed.img_cell ? { img_cell: faded } : {}),
      ...(dimmed.custom_fields ? { custom_fields: Object.fromEntries(dimmed.custom_fields.map((f) => [f, faded])) } : {}),
    },
  }
}

// Style entries that dim a control and make it ignore taps while `available` (a template expression) is false.
export const unavailableWhen = (available: string): StyleEntry[] => [
  { opacity: guard(`${available} ? '1' : ${JSON.stringify(String(tokens.opacity.unavailable))}`, "'1'") },
  { 'pointer-events': guard(`${available} ? 'auto' : 'none'`, "'auto'") },
]