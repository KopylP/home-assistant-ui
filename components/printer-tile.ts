import { mdi } from '../assets/mdi'
import { tokens } from '../tokens/index'
import { ui } from './js'
import { entries, unavailableState } from './panel'
import type { CardConfig } from './types'

const c = tokens.color

export function printerTile(p: { entity: string; name: string }): CardConfig {
  return {
    type: 'custom:button-card',
    entity: p.entity,
    name: p.name,
    icon: mdi.printer,
    show_state: false,
    show_label: true,
    label: ui(`printerLabel(hass, ${JSON.stringify(p.entity)})`),
    tap_action: { action: 'more-info' },
    hold_action: { action: 'more-info' },
    triggers_update: [p.entity, `${p.entity}_black`, `${p.entity}_color`],
    custom_fields: { ink: ui('inkBars(hass)') },
    state: [
      { value: 'printing', styles: { card: entries({ background: c.printing, color: c.onAccent }), img_cell: entries({ background: c.onAccent }), icon: entries({ color: c.printing }) } },
      unavailableState({ img_cell: true, custom_fields: ['ink'] }),
    ],
    styles: {
      card: entries({ 'border-radius': '22px', background: c.surface, padding: '12px 14px', height: '76px', border: 'none', 'box-shadow': 'none', color: c.textPrimary }),
      grid: entries({ 'grid-template-areas': '"i n ink" "i l ink"', 'grid-template-columns': 'auto 1fr 46%', 'grid-template-rows': '1fr 1fr', 'column-gap': '12px', 'align-items': 'center' }),
      img_cell: entries({ width: '44px', height: '44px', 'border-radius': '50%', background: c.black, display: 'flex', 'align-items': 'center' }),
      icon: entries({ width: '22px', color: c.textPrimary }),
      name: entries({ 'justify-self': 'start', 'align-self': 'end', 'font-size': '16px', 'font-weight': '600' }),
      label: entries({ 'justify-self': 'start', 'align-self': 'start', 'font-size': '14px', opacity: '0.7' }),
      custom_fields: { ink: entries({ 'justify-self': 'stretch' }) },
    },
  }
}
