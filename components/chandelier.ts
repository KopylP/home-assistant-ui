import { mdi } from '../assets/mdi'
import { renderIcon } from '../assets/index'
import { tokens } from '../tokens/index'
import { act, guard, ui } from './js'
import { entries, notTappable, unavailableWhen } from './panel'
import { roundButton } from './round-button'
import type { CardConfig } from './types'

const c = tokens.color
const BULB_COUNT = 6
const FIXED_POSITIONS = [
  { left: '72.00%', margin: '24.76%' },
  { left: '50.00%', margin: '34.18%' },
  { left: '28.00%', margin: '43.61%' },
]

const frame = () => renderIcon('chandelier', { on: true, warm: c.lampWarm, off: c.lampOff, dark: c.lampDark, brass: c.brass, glow: c.glow })

// Taps on an unavailable group would fail: its controls dim and ignore them while every member is unavailable.
const groupAvailable = 'window.NocturneUI.groupAvailable(hass, this)'

const swatch = (name: string, background: string, data: Record<string, unknown>): CardConfig => ({
  type: 'custom:button-card',
  icon: '',
  tooltip: name,
  show_name: false,
  show_state: false,
  tap_action: { action: 'perform-action', perform_action: 'light.turn_on', data: { ...data, entity_id: ui('members(hass)') } },
  styles: {
    card: entries({ width: '34px', height: '34px', padding: '0', 'border-radius': '50%', background, border: `2px solid ${c.ring}`, 'box-shadow': 'none', margin: '0 auto' }),
    icon: entries({ width: '18px', color: c.textPrimary }),
  },
})

// The name is the tooltip and what assistive tech reads: the color alone carries no meaning for everyone.
const SWATCHES: [string, string, Record<string, unknown>][] = [
  ['Тепле біле', c.swatchWarm, { color_temp_kelvin: 2700 }],
  ['Нейтральне біле', c.swatchNeutral, { color_temp_kelvin: 4500 }],
  ['Помаранчевий', c.swatchOrange, { rgb_color: [255, 140, 40] }],
  ['Рожевий', c.swatchPink, { rgb_color: [255, 70, 120] }],
  ['Фіолетовий', c.swatchViolet, { rgb_color: [160, 90, 255] }],
  ['Синій', c.swatchBlue, { rgb_color: [70, 140, 255] }],
  ['Зелений', c.swatchGreen, { rgb_color: [60, 220, 140] }],
]

function bulb(index: number): { card: CardConfig } {
  const at = (call: string) => ui(`bulb(hass, this, ${index}).${call}`)

  return {
    card: {
      type: 'custom:button-card',
      show_icon: false,
      show_name: false,
      show_state: false,
      triggers_update: 'all',
      tap_action: { action: 'javascript', javascript: act(`bulbToggle(hass, this, ${index})`) },
      hold_action: { action: 'more-info', entity: ui(`bulbId(hass, ${index}) || ${JSON.stringify('light.liustra_spalnia')}`) },
      styles: {
        card: [
          ...entries({ width: '46px', height: '46px', padding: '0', 'border-radius': '50%', 'box-shadow': 'none', transition: 'all .25s ease' }),
          { background: at('background') },
          { 'box-shadow': at('boxShadow') },
          { border: at('border') },
          { opacity: at('opacity') },
        ],
      },
    },
  }
}

function bulbPlacement(index: number): Record<string, string>[] {
  const fixed = FIXED_POSITIONS[index]
  const visibility = { visibility: ui(`bulbVisible(hass, ${index})`) }
  const base = entries({ position: 'absolute', transform: 'translate(-50%,-50%)' })

  if (fixed) return [...base, ...entries({ left: fixed.left, top: '0' }), visibility, ...entries({ 'margin-top': fixed.margin })]

  return [...base, { left: ui(`bulbPosition(hass, ${index}).left`) }, { top: ui(`bulbPosition(hass, ${index}).top`) }, visibility]
}

export function chandelier(p: { group: string }): CardConfig {
  const bulbs = Object.fromEntries(Array.from({ length: BULB_COUNT }, (_, i) => [`b${i}`, { do_not_eval: true, ...bulb(i) }]))

  return {
    type: 'custom:button-card',
    triggers_update: 'all',
    show_icon: false,
    show_name: false,
    show_state: false,
    tap_action: { action: 'none' },
    custom_fields: {
      top: {
        do_not_eval: true,
        card: {
          type: 'custom:button-card',
          entity: p.group,
          triggers_update: 'all',
          show_icon: false,
          show_name: false,
          show_state: false,
          tap_action: { action: 'none' },
          custom_fields: {
            frame: frame(),
            title: ui('chandelierTitle(hass, this)'),
            power: {
              do_not_eval: true,
              card: {
                ...roundButton({
                  size: 44,
                  background: c.black,
                  icon: mdi.power,
                  tapAction: { action: 'javascript', javascript: act('groupToggle(hass, this)') },
                }),
                triggers_update: 'all',
                styles: {
                  card: [
                    ...entries({ width: '44px', height: '44px', padding: '0', 'border-radius': '50%', border: 'none', 'box-shadow': 'none' }),
                    { background: guard(`window.NocturneUI.groupOn(hass, this) ? ${JSON.stringify(c.accent)} : ${JSON.stringify(c.black)}`) },
                    ...unavailableWhen(groupAvailable),
                  ],
                  icon: [{ width: '22px' }, { color: guard(`window.NocturneUI.groupOn(hass, this) ? ${JSON.stringify(c.onAccent)} : ${JSON.stringify(c.textPrimary)}`) }],
                },
              },
            },
            ...bulbs,
          },
          styles: {
            card: [...entries({ 'aspect-ratio': '300 / 160', padding: '0', position: 'relative', overflow: 'hidden', border: 'none', 'box-shadow': 'none', background: 'transparent', 'border-radius': '0' }), ...notTappable()],
            custom_fields: {
              frame: [...entries({ position: 'absolute', left: '0', top: '0', width: '100%' }), unavailableWhen(groupAvailable)[0] as Record<string, string>],
              title: entries({ position: 'absolute', left: '16px', top: '14px', 'text-align': 'left' }),
              power: entries({ position: 'absolute', right: '12px', top: '12px' }),
              ...Object.fromEntries(Array.from({ length: BULB_COUNT }, (_, i) => [`b${i}`, bulbPlacement(i)])),
            },
          },
        },
      },
      tile: {
        card: {
          type: 'tile',
          entity: p.group,
          name: 'Яскравість',
          icon: mdi.brightness,
          state_content: 'brightness',
          tap_action: { action: 'none' },
          features: [{ type: 'light-brightness' }, { type: 'light-color-temp' }],
          color: ui('brightnessColor(hass)'),
        },
      },
      grid: {
        do_not_eval: true,
        card: {
          type: 'grid',
          columns: 8,
          square: false,
          cards: [
            ...SWATCHES.map(([name, background, data]) => swatch(name, background, data)),
            {
              type: 'custom:button-card',
              icon: '',
              tooltip: 'Усі кольори',
              show_name: false,
              show_state: false,
              tap_action: { action: 'more-info', entity: p.group },
              styles: {
                card: entries({ width: '34px', height: '34px', padding: '0', 'border-radius': '50%', background: `conic-gradient(${c.swatchPink},${c.swatchWarm},${c.swatchGreen},${c.swatchBlue},${c.swatchViolet},${c.swatchPink})`, 'background-origin': 'border-box', border: `2px solid ${c.ring}`, 'box-shadow': 'none', margin: '0 auto' }),
                icon: entries({ width: '18px', color: c.textPrimary }),
              },
            },
          ],
        },
      },
    },
    styles: {
      card: [...entries({ background: c.surface, 'border-radius': tokens.radius.card, padding: '0 0 14px', border: 'none', 'box-shadow': 'none', overflow: 'hidden' }), ...entries({ '--ha-card-background': 'transparent', '--ha-card-box-shadow': 'none', '--ha-card-border-width': '0', '--ha-card-border-radius': '0' }), ...notTappable()],
      grid: entries({ 'grid-template-areas': '"top" "tile" "grid"', 'grid-template-columns': '1fr', 'row-gap': '0' }),
      custom_fields: {
        // The art keeps its phone geometry on wide screens: bulbs have a fixed size, so the art must not stretch.
        top: entries({ width: '100%', 'max-width': '460px', margin: '0 auto' }),
        // HA's native tile paints its "!" badge orange; point it at the theme (the icon color comes from the theme's state-icon-color).
        tile: entries({
          width: '100%',
          padding: '0 6px',
          'box-sizing': 'border-box',
          '--orange-color': c.accent,
          '--warning-color': c.accent,
        }),
        grid: [...entries({ width: '100%', padding: '6px 14px 0', 'box-sizing': 'border-box' }), ...unavailableWhen(groupAvailable)],
      },
    },
  }
}

