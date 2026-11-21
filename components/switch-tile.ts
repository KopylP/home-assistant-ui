import { tokens } from '../tokens/index'
import { act, ui } from './js'
import { entries } from './panel'
import type { CardConfig } from './types'

const c = tokens.color

export function switchTile(p: { entity: string; name: string }): CardConfig {
  const e = JSON.stringify(p.entity)

  return {
    type: 'custom:button-card',
    entity: p.entity,
    name: p.name,
    show_icon: false,
    show_state: false,
    show_label: true,
    label: ui(`switchLabel(hass, this, ${e})`),
    tap_action: { action: 'javascript', javascript: act(`toggle(hass, this, [${e}])`) },
    hold_action: { action: 'more-info' },
    triggers_update: [p.entity],
    custom_fields: {
      art: ui(`lampArt(hass, this, ${e})`),
      glow: ui(`lampGlow(hass, this, ${e})`),
    },
    state: [{ value: 'unavailable', styles: { card: entries({ opacity: '0.45' }) } }],
    styles: {
      card: entries({
        'aspect-ratio': '1 / 1.12',
        'border-radius': tokens.radius.card,
        padding: '0',
        border: 'none',
        'box-shadow': 'none',
        color: c.textPrimary,
        overflow: 'hidden',
        background: c.surface,
        position: 'relative',
      }),
      grid: entries({
        padding: '16px',
        'box-sizing': 'border-box',
        height: '100%',
        'grid-template-areas': '"art" "n" "l"',
        'grid-template-columns': '1fr',
        'grid-template-rows': 'minmax(0,1fr) auto auto',
        'row-gap': '0',
      }),
      custom_fields: {
        art: entries({ 'justify-self': 'center', 'align-self': 'stretch', height: '100%', 'min-height': '0', width: '58%', position: 'relative', 'z-index': '1' }),
        glow: entries({ position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', 'pointer-events': 'none', 'z-index': '0' }),
      },
      name: entries({ 'justify-self': 'start', 'font-size': '18px', 'font-weight': '600', 'margin-top': '4px', position: 'relative', 'z-index': '1' }),
      label: entries({ 'justify-self': 'start', 'font-size': '13px', opacity: '0.7', position: 'relative', 'z-index': '1' }),
    },
  }
}
