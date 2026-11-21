// Device states the screenshots are taken in. Each scenario is a list of input_boolean switches, since the
// test Home Assistant (docker/ha-config) derives every device from them.
type Step = [entity: string, on: boolean]

export const SCENARIOS: Record<string, Step[]> = {
  'all-off': [
    ['input_boolean.plug_up', true], ['input_boolean.bulbs_up', true], ['input_boolean.plug_stuck', false],
    ['input_boolean.plug_on', false], ['input_boolean.media_on', false], ['input_boolean.disco_mode', false],
    ['input_boolean.bulb1_on', false], ['input_boolean.bulb2_on', false], ['input_boolean.bulb3_on', false],
    ['input_boolean.workroom_on', false],
  ],
  'all-on': [
    ['input_boolean.plug_up', true], ['input_boolean.bulbs_up', true], ['input_boolean.plug_stuck', false],
    ['input_boolean.plug_on', true], ['input_boolean.media_on', true], ['input_boolean.disco_mode', true],
    ['input_boolean.bulb1_on', true], ['input_boolean.bulb2_on', true], ['input_boolean.bulb3_on', true],
    ['input_boolean.workroom_on', true],
  ],
  // A plug that accepts commands but never changes state, to see the unconfirmed-tap timeout.
  stuck: [
    ['input_boolean.plug_up', true], ['input_boolean.bulbs_up', true], ['input_boolean.plug_stuck', true],
    ['input_boolean.plug_on', false], ['input_boolean.media_on', false], ['input_boolean.disco_mode', false],
    ['input_boolean.bulb1_on', false], ['input_boolean.bulb2_on', false], ['input_boolean.bulb3_on', false],
  ],
  unavailable: [
    ['input_boolean.plug_up', false], ['input_boolean.bulbs_up', false], ['input_boolean.plug_stuck', false],
    ['input_boolean.plug_on', true], ['input_boolean.bulb1_on', true],
  ],
}

export const WIDTHS: Record<string, number> = { phone: 390, tablet: 820, desktop: 1440 }

// Texts that must be visible per scenario (the dashboard's dynamic content comes from the bundle, so a
// missing or broken bundle shows up here as missing labels).
export const EXPECT_TEXT: Record<string, string[]> = {
  'all-off': ['Торшер', 'Вимкнено', 'Freestyle', 'Люстра', 'Принтер'],
  'all-on': ['Торшер', 'Увімкнено', 'Люстра', '3 з 3 увімкнено', 'Принтер', 'Готовий'],
  unavailable: ['Торшер', 'Недоступно', 'Люстра', 'Недоступна'],
  stuck: ['Торшер', 'Вимкнено', 'Люстра'],
}

// The Overview has two tabs that must show their titles (no icons).
export const OVERVIEW_TEXT = ['Спальня', 'Робоча кімната']
