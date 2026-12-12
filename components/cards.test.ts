import { describe, expect, test } from 'vitest'
import { chandelier } from './chandelier'
import { discoCard } from './disco-card'
import { mediaTile } from './media-tile'
import { printerTile } from './printer-tile'

const MEDIA = 'media_player.the_freestyle_sp_lff3claxxxh'

describe('mediaTile', () => {
  const card = mediaTile({ entity: MEDIA, name: 'Freestyle', icon: 'mdi:projector' })

  test('a tap goes through the shared toggle store, more-info on hold, label from the shared view', () => {
    expect(card).toMatchObject({ entity: MEDIA, name: 'Freestyle', icon: 'mdi:projector', tap_action: { action: 'javascript' }, hold_action: { action: 'more-info' } })
    expect((card.tap_action as { javascript: string }).javascript).toContain(`NocturneUI.toggle(hass, this, [${JSON.stringify(MEDIA)}])`)
    expect(JSON.stringify(card)).toContain('NocturneUI.mediaLabel')
  })

  test('looks active as soon as it is tapped on, through the store', () => {
    const background = (card.styles as { card: Record<string, string>[] }).card.map((entry) => entry.background ?? '').join('')

    expect(background).toContain(`NocturneUI.switchOn(hass, this, ${JSON.stringify(MEDIA)})`)
    expect(card.state).toEqual([expect.objectContaining({ value: 'unavailable' })])
  })

  test('the buttons are dimmed and ignore taps while the player is off', () => {
    const fields = card.custom_fields as Record<string, { card: { styles: { card: Record<string, string>[] } } }>

    for (const key of ['down', 'play', 'up']) {
      const css = JSON.stringify(fields[key]?.card.styles.card)

      expect(css).toContain('NocturneUI.switchOn')
      expect(css).toContain('pointer-events')
    }
  })

  test('the name and label sit in the last rows, level with the neighbouring switch tile', () => {
    const grid = Object.assign({}, ...((card.styles as { grid: Record<string, string>[] }).grid))

    expect(grid['grid-template-areas']).toMatch(/"n n n" "l l l"$/)
  })

  test('has volume down, play-pause and volume up buttons calling the right services', () => {
    const fields = card.custom_fields as Record<string, { card: { icon: string; tap_action: { perform_action: string } } }>

    expect(['down', 'play', 'up'].map((k) => [fields[k]?.card.icon, fields[k]?.card.tap_action.perform_action])).toEqual([
      ['mdi:volume-minus', 'media_player.volume_down'],
      ['mdi:play-pause', 'media_player.media_play_pause'],
      ['mdi:volume-plus', 'media_player.volume_up'],
    ])
  })
})

describe('printerTile', () => {
  test('shows the printer entity, more-info and ink bars', () => {
    const card = printerTile({ entity: 'sensor.canon_ts3700_series', name: 'Принтер' })

    expect(card).toMatchObject({ entity: 'sensor.canon_ts3700_series', name: 'Принтер', tap_action: { action: 'more-info' }, icon: 'mdi:printer' })
    expect(JSON.stringify(card)).toContain('NocturneUI.inkBars')
  })
})

describe('chandelier', () => {
  const card = chandelier({ group: 'light.liustra_spalnia' })
  const top = (card.custom_fields as { top: { card: { custom_fields: Record<string, unknown> } } }).top.card.custom_fields

  test('has a frame, title, power button and six bulb buttons', () => {
    expect(Object.keys(top)).toEqual(['frame', 'title', 'power', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5'])
  })

  test('bulb taps go through the shared toggle by member index, never by copied logic', () => {
    const text = JSON.stringify(card)

    expect(text).toContain('NocturneUI.bulbToggle')
    expect(text).toContain('NocturneUI.groupToggle')
    expect(text).toContain('NocturneUI.bulb(')
    expect(text).not.toContain('window.__opt')
    expect(text).not.toContain('localStorage')
  })

  test('has brightness tile with light features and eight color shortcuts', () => {
    const text = JSON.stringify(card)

    expect(text).toContain('light-brightness')
    expect(text).toContain('light-color-temp')
    expect((text.match(/"color_temp_kelvin"|"rgb_color"/g) ?? []).length).toBe(7)
    expect(text).toContain('conic-gradient')
  })
})

describe('discoCard', () => {
  const card = discoCard({ effects: ['Хвиля', 'Веселка', 'Диско', 'Вогонь', 'Пульс', 'Поліція'] })

  test('uses the panel template and exposes header, chips and speed slider', () => {
    expect(card.template).toBe('nocturne_panel')
    expect(Object.keys(card.custom_fields as object)).toEqual(['top', 'chips', 'sliders'])
  })

  test('header row has a fixed height so its absolutely positioned title and power button stay visible', () => {
    const top = (card.custom_fields as { top: { card: { styles: { card: Record<string, string>[] } } } }).top.card
    const css = Object.assign({}, ...top.styles.card)

    expect(parseInt(css.height)).toBeGreaterThanOrEqual(48)
  })

  test('header row has square corners so its rounded clip does not cut the first glyphs', () => {
    const top = (card.custom_fields as { top: { card: { styles: { card: Record<string, string>[] } } } }).top.card
    const css = Object.assign({}, ...top.styles.card)

    expect(css['border-radius']).toBe('0')
  })

  test('the mode button goes through the shared toggle store and its title follows the tap', () => {
    const text = JSON.stringify(card)

    expect(text).toContain('NocturneUI.toggle(hass, this, [\\"input_boolean.disco_mode\\"])')
    expect(text).toContain('NocturneUI.discoTitle(hass, this)')
  })

  test('a selected chip is filled only while the mode is on, and outlined while it is off', () => {
    const chips = (card.custom_fields as { chips: { card: { cards: { styles: { card: Record<string, string>[] } }[] } } }).chips.card.cards
    const css = JSON.stringify(chips[0]?.styles.card)

    expect(css).toContain('NocturneUI.switchOn(hass, this, \\"input_boolean.disco_mode\\")')
    expect(css).toContain('border')
  })

  test('the speed slider is named in Ukrainian', () => {
    expect((card.custom_fields as { sliders: { card: { name: string } } }).sliders.card.name).toBe('Швидкість')
  })

  test('each chip selects its effect on the helper', () => {
    const chips = (card.custom_fields as { chips: { card: { cards: { name: string; tap_action: { service_data: { option: string } } }[] } } }).chips.card.cards

    expect(chips.map((chip) => [chip.name, chip.tap_action.service_data.option])).toEqual(
      ['Хвиля', 'Веселка', 'Диско', 'Вогонь', 'Пульс', 'Поліція'].map((e) => [e, e]),
    )
  })
})

test('the chandelier art is width-capped and centered so its fixed-size bulbs stay aligned on wide screens', () => {
  const text = JSON.stringify(chandelier({ group: 'light.g' }))

  expect(text).toContain('{"max-width":"460px"}')
  expect(text).toContain('{"margin":"0 auto"}')
})

test('the native brightness tile badge uses the theme accent instead of stock orange', () => {
  const text = JSON.stringify(chandelier({ group: 'light.g' }))
  expect(text).toContain('{"--warning-color":"#f9d97f"}')
})

test('the rainbow swatch gradient does not repeat under its translucent border', () => {
  expect(JSON.stringify(chandelier({ group: 'light.g' }))).toContain('{"background-origin":"border-box"}')
})

describe('chandelier when the whole group is unavailable', () => {
  const text = JSON.stringify(chandelier({ group: 'light.g' }))

  test('the power button and the color shortcuts are dimmed and ignore taps', () => {
    expect(text).toContain('NocturneUI.groupAvailable(hass, this)')
    expect((text.match(/NocturneUI\.groupAvailable/g) ?? []).length).toBeGreaterThanOrEqual(4)
  })

  test('every color shortcut names its color for a tooltip and assistive tech', () => {
    const grid = (chandelier({ group: 'light.g' }).custom_fields as { grid: { card: { cards: { tooltip?: string }[] } } }).grid.card.cards

    expect(grid.map((c) => c.tooltip)).toEqual(['Тепле біле', 'Нейтральне біле', 'Помаранчевий', 'Рожевий', 'Фіолетовий', 'Синій', 'Зелений', 'Усі кольори'])
  })
})
