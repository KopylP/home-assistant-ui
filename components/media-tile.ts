import { tokens } from '../tokens/index'
import { ui } from './js'
import { entries } from './panel'
import { roundButton } from './round-button'
import type { CardConfig } from './types'

const c = tokens.color

const control = (entity: string, icon: string, action: string): { card: CardConfig } => ({
  card: {
    ...roundButton({
      size: 38,
      background: c.control,
      icon,
      entity,
      tapAction: { action: 'perform-action', perform_action: `media_player.${action}`, target: { entity_id: entity } },
    }),
    styles: {
      card: entries({ width: '38px', height: '38px', padding: '0', 'border-radius': '50%', background: c.control, border: 'none' }),
      icon: entries({ width: '20px', color: c.textPrimary }),
    },
  },
})

const activeStyles = { card: entries({ background: `radial-gradient(circle at 30% 20%, ${c.mediaTint}, ${c.surface} 70%)` }), img_cell: entries({ background: c.media }), icon: entries({ color: c.onAccent }) }

export function mediaTile(p: { entity: string; name: string; icon: string }): CardConfig {
  return {
    type: 'custom:button-card',
    entity: p.entity,
    name: p.name,
    icon: p.icon,
    show_state: false,
    show_label: true,
    label: ui(`mediaLabel(hass, ${JSON.stringify(p.entity)})`),
    tap_action: { action: 'toggle' },
    hold_action: { action: 'more-info' },
    triggers_update: [p.entity],
    custom_fields: {
      down: control(p.entity, 'mdi:volume-minus', 'volume_down'),
      play: control(p.entity, 'mdi:play-pause', 'media_play_pause'),
      up: control(p.entity, 'mdi:volume-plus', 'volume_up'),
    },
    state: [
      { value: 'on', styles: activeStyles },
      { value: 'playing', styles: activeStyles },
      { value: 'unavailable', styles: { card: entries({ opacity: '0.45' }) } },
    ],
    styles: {
      card: entries({ 'aspect-ratio': '1 / 1.12', 'border-radius': tokens.radius.card, padding: '0', border: 'none', 'box-shadow': 'none', color: c.textPrimary }),
      grid: entries({
        padding: '16px',
        'box-sizing': 'border-box',
        height: '100%',
        'grid-template-areas': '"i i i" "n n n" "l l l" "down play up"',
        'grid-template-columns': '1fr 1fr 1fr',
        'grid-template-rows': 'minmax(52px,1fr) auto auto auto',
      }),
      img_cell: entries({ width: '48px', height: '48px', 'border-radius': '50%', background: c.black, display: 'flex', 'align-items': 'center' }),
      icon: entries({ width: '24px', color: c.textPrimary }),
      name: entries({ 'justify-self': 'start', 'font-size': '18px', 'font-weight': '600', 'margin-top': '4px' }),
      label: entries({ 'justify-self': 'start', 'font-size': '13px', opacity: '0.7', 'margin-bottom': '8px' }),
      custom_fields: { down: entries({ 'justify-self': 'stretch' }), play: entries({ 'justify-self': 'stretch' }), up: entries({ 'justify-self': 'stretch' }) },
    },
  }
}
