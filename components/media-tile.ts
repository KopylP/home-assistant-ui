import { mdi, type MdiIcon } from '../assets/mdi'
import { tokens } from '../tokens/index'
import { act, guard, q, ui } from './js'
import { entries, unavailableState, unavailableWhen } from './panel'
import { roundButton } from './round-button'
import type { CardConfig } from './types'

const c = tokens.color

// Whether the player shows as on, a tap included (through the toggle store, so the tile follows a tap at once).
const isOn = (entity: string) => `window.NocturneUI.switchOn(hass, this, ${q(entity)})`
const whenOn = (entity: string, on: string, off: string) => guard(`${isOn(entity)} ? ${q(on)} : ${q(off)}`, q(off))

// The buttons work only while the player is on: off or unavailable, they are dimmed and ignore taps.
const control = (entity: string, icon: MdiIcon, action: string): { card: CardConfig } => ({
  card: {
    ...roundButton({
      size: 38,
      background: c.control,
      icon,
      entity,
      tapAction: { action: 'perform-action', perform_action: `media_player.${action}`, target: { entity_id: entity } },
    }),
    styles: {
      card: [...entries({ width: '38px', height: '38px', padding: '0', 'border-radius': '50%', background: c.control, border: 'none' }), ...unavailableWhen(isOn(entity))],
      icon: entries({ width: '20px', color: c.textPrimary }),
    },
  },
})

export function mediaTile(p: { entity: string; name: string; icon: MdiIcon }): CardConfig {
  return {
    type: 'custom:button-card',
    entity: p.entity,
    name: p.name,
    icon: p.icon,
    show_state: false,
    show_label: true,
    label: ui(`mediaLabel(hass, ${q(p.entity)})`),
    tap_action: { action: 'javascript', javascript: act(`toggle(hass, this, [${q(p.entity)}])`) },
    hold_action: { action: 'more-info' },
    triggers_update: [p.entity],
    custom_fields: {
      down: control(p.entity, mdi.volumeDown, 'volume_down'),
      play: control(p.entity, mdi.playPause, 'media_play_pause'),
      up: control(p.entity, mdi.volumeUp, 'volume_up'),
    },
    state: [unavailableState({ img_cell: true })],
    styles: {
      card: [
        ...entries({ 'aspect-ratio': '1 / 1.12', 'border-radius': tokens.radius.card, padding: '0', border: 'none', 'box-shadow': 'none', color: c.textPrimary }),
        { background: whenOn(p.entity, `radial-gradient(circle at 30% 20%, ${c.mediaTint}, ${c.surface} 70%)`, c.surface) },
      ],
      // Name and label in the last rows, like the switch tile next to it, so the two names line up.
      grid: entries({
        padding: '16px',
        'box-sizing': 'border-box',
        height: '100%',
        'grid-template-areas': '"i i i" "down play up" "n n n" "l l l"',
        'grid-template-columns': '1fr 1fr 1fr',
        'grid-template-rows': 'minmax(52px,1fr) auto auto auto',
      }),
      img_cell: [...entries({ width: '48px', height: '48px', 'border-radius': '50%', display: 'flex', 'align-items': 'center' }), { background: whenOn(p.entity, c.media, c.black) }],
      icon: [...entries({ width: '24px' }), { color: whenOn(p.entity, c.onAccent, c.textPrimary) }],
      name: entries({ 'justify-self': 'start', 'font-size': '18px', 'font-weight': '600', 'margin-top': '4px' }),
      label: entries({ 'justify-self': 'start', 'font-size': '13px', opacity: '0.7' }),
      custom_fields: {
        down: entries({ 'justify-self': 'stretch', 'margin-bottom': '10px' }),
        play: entries({ 'justify-self': 'stretch', 'margin-bottom': '10px' }),
        up: entries({ 'justify-self': 'stretch', 'margin-bottom': '10px' }),
      },
    },
  }
}
