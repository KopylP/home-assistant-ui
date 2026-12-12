import { mdi } from '../assets/mdi'
import { DISCO_MODE } from '../behaviors/views'
import { tokens } from '../tokens/index'
import { act, guard, q, ui } from './js'
import { entries, notTappable, PANEL_TEMPLATE, transparentCard } from './panel'
import { roundButton } from './round-button'
import type { CardConfig } from './types'

const c = tokens.color
const MODE = DISCO_MODE
const EFFECT = 'input_select.disco_effect'
const SPEED = 'input_number.disco_speed'
const TRIGGERS = [MODE, EFFECT, SPEED]

// The mode as shown, a tap included: it goes through the toggle store like every switch (sync pitfall S2).
const modeOn = `window.NocturneUI.switchOn(hass, this, ${q(MODE)})`
const pick = (test: string, yes: string, no: string, fallback = no) => guard(`${test} ? ${q(yes)} : ${q(no)}`, q(fallback))

// A selected chip is filled while the mode is on and outlined while it is off: the fill means "playing now".
function chip(effect: string): CardConfig {
  const selected = `states[${q(EFFECT)}].state===${q(effect)}`
  const playing = `(${selected} && ${modeOn})`

  return {
    type: 'custom:button-card',
    name: effect,
    show_icon: false,
    show_state: false,
    triggers_update: TRIGGERS,
    tap_action: { action: 'call-service', service: 'input_select.select_option', service_data: { entity_id: EFFECT, option: effect } },
    styles: {
      card: [
        ...entries({ 'border-radius': '999px', border: 'none', height: '44px', padding: '0' }),
        { background: pick(playing, c.accent, c.chipOff) },
        { color: guard(`${playing} ? ${q(c.onAccent)} : ${selected} ? ${q(c.accent)} : ${q(c.textPrimary)}`, q(c.textPrimary)) },
        { 'box-shadow': pick(`(${selected} && !${modeOn})`, `inset 0 0 0 1.5px ${c.accent}`, 'none') },
      ],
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
            title: ui('discoTitle(hass, this)'),
            power: {
              do_not_eval: true,
              card: {
                ...roundButton({ size: 44, background: c.black, icon: mdi.discoMode, entity: MODE, tapAction: { action: 'javascript', javascript: act(`toggle(hass, this, [${q(MODE)}])`) } }),
                triggers_update: TRIGGERS,
                styles: {
                  card: [...entries({ width: '44px', height: '44px', padding: '0', 'border-radius': '50%', border: 'none', 'box-shadow': 'none' }), { background: pick(modeOn, c.accent, c.black) }],
                  icon: [{ width: '22px' }, { color: pick(modeOn, c.onAccent, c.textPrimary) }],
                },
              },
            },
          },
          styles: {
            card: [...transparentCard(), ...entries({ height: '48px', 'border-radius': '0' }), ...notTappable()],
            custom_fields: {
              title: entries({ position: 'absolute', left: '0', top: '0', 'text-align': 'left' }),
              power: entries({ position: 'absolute', right: '0', top: '0' }),
            },
          },
        },
      },
      chips: { do_not_eval: true, card: { type: 'grid', columns: 3, square: false, cards: p.effects.map(chip) } },
      sliders: { card: { type: 'tile', entity: SPEED, name: 'Швидкість', color: 'amber', features: [{ type: 'numeric-input', style: 'slider' }], features_position: 'inline', vertical: false } },
    },
    styles: {
      card: notTappable(),
      grid: entries({ 'grid-template-areas': '"top" "chips" "sliders"', 'grid-template-columns': '1fr', 'row-gap': '8px' }),
      custom_fields: {
        top: entries({ width: '100%' }),
        chips: entries({ width: '100%' }),
        sliders: entries({ width: '100%', 'text-align': 'left', '--ha-card-background': 'transparent', '--ha-card-box-shadow': 'none', '--ha-card-border-width': '0' }),
      },
    },
  }
}
