import { tokens } from '../tokens/index'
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
