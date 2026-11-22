import { tokens } from '../tokens/index'
import { js, ui } from './js'
import { entries, PANEL_TEMPLATE, transparentCard } from './panel'
import { roundButton } from './round-button'
import type { CardConfig } from './types'

const c = tokens.color
const MODE = 'input_boolean.disco_mode'
const EFFECT = 'input_select.disco_effect'
const SPEED = 'input_number.disco_speed'
const TRIGGERS = [MODE, EFFECT, SPEED]

const whenActive = (test: string, active: string, idle: string) => js(`return ${test} ? ${JSON.stringify(active)} : ${JSON.stringify(idle)};`)

const modeOn = `states[${JSON.stringify(MODE)}].state==='on'`

function chip(effect: string): CardConfig {
  const selected = `states[${JSON.stringify(EFFECT)}].state===${JSON.stringify(effect)}`

  return {
    type: 'custom:button-card',
    name: effect,
    show_icon: false,
    show_state: false,
    triggers_update: TRIGGERS,
    tap_action: { action: 'call-service', service: 'input_select.select_option', service_data: { entity_id: EFFECT, option: effect } },
    styles: {
      card: [...entries({ 'border-radius': '999px', border: 'none', 'box-shadow': 'none', padding: '7px 0' }), { background: whenActive(selected, c.accent, c.chipOff) }, { color: whenActive(selected, c.onAccent, c.textPrimary) }],
      name: entries({ 'font-size': '13px', 'font-weight': '600' }),
    },
  }
}

export function discoCard(p: { effects: string[] }): CardConfig {
  return {
    type: 'custom:button-card',
    template: PANEL_TEMPLATE,
    show_icon: false,
    show_name: false,
    show_state: false,
    triggers_update: TRIGGERS,
    tap_action: { action: 'none' },
    custom_fields: {
      top: {
        do_not_eval: true,
        card: {
          type: 'custom:button-card',
          show_icon: false,
          show_name: false,
          show_state: false,
          triggers_update: TRIGGERS,
          tap_action: { action: 'none' },
          custom_fields: {
            title: ui('discoTitle(hass)'),
            power: {
              do_not_eval: true,
              card: {
                ...roundButton({ size: 44, background: c.black, icon: 'mdi:disc-player', entity: MODE, tapAction: { action: 'toggle' } }),
                triggers_update: TRIGGERS,
                styles: {
                  card: [...entries({ width: '44px', height: '44px', padding: '0', 'border-radius': '50%', border: 'none', 'box-shadow': 'none' }), { background: whenActive(modeOn, c.accent, c.black) }],
                  icon: [{ width: '22px' }, { color: whenActive(modeOn, c.onAccent, c.textPrimary) }],
                },
              },
            },
          },
          styles: {
            card: [...transparentCard(), ...entries({ height: '48px', 'border-radius': '0' })],
            custom_fields: {
              title: entries({ position: 'absolute', left: '0', top: '0', 'text-align': 'left' }),
              power: entries({ position: 'absolute', right: '0', top: '0' }),
            },
          },
        },
      },
      chips: { do_not_eval: true, card: { type: 'grid', columns: 3, square: false, cards: p.effects.map(chip) } },
      sliders: { card: { type: 'tile', entity: SPEED, color: 'amber', features: [{ type: 'numeric-input', style: 'slider' }], features_position: 'inline', vertical: false } },
    },
    styles: {
      grid: entries({ 'grid-template-areas': '"top" "chips" "sliders"', 'grid-template-columns': '1fr', 'row-gap': '8px' }),
      custom_fields: {
        top: entries({ width: '100%' }),
        chips: entries({ width: '100%' }),
        sliders: entries({ width: '100%', 'text-align': 'left', '--ha-card-background': 'transparent', '--ha-card-box-shadow': 'none', '--ha-card-border-width': '0' }),
      },
    },
  }
}
