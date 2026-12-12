import { expect, test } from 'vitest'
import { bedroom, buildDashboards } from '../dashboards/bedroom'
import { createRuntime } from './runtime'

function collectTemplates(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string' && value.startsWith('[[[')) out.push(value)
  else if (Array.isArray(value)) value.forEach((item) => collectTemplates(item, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((child) => collectTemplates(child, out))

  return out
}

const fakeState = (state: string, attributes: Record<string, unknown> = {}) => ({ state, attributes })

function fakeHass() {
  const calls: unknown[][] = []

  return {
    calls,
    states: {
      'switch.smart_plug_mini': fakeState('off'),
      'light.liustra_spalnia': fakeState('on', { entity_id: ['light.b1', 'light.b2', 'light.b3'] }),
      'light.b1': fakeState('on', { rgb_color: [255, 0, 0] }),
      'light.b2': fakeState('off'),
      'light.b3': fakeState('unavailable'),
      'media_player.the_freestyle_sp_lff3claxxxh': fakeState('playing'),
      'sensor.canon_ts3700_series': fakeState('idle'),
      'sensor.canon_ts3700_series_black': fakeState('80'),
      'sensor.canon_ts3700_series_color': fakeState('unknown'),
      'input_boolean.disco_mode': fakeState('on'),
      'input_select.disco_effect': fakeState('Хвиля'),
      'input_number.disco_speed': fakeState('4'),
      'light.workroom_lightbox': fakeState('off'),
    } as Record<string, { state: string; attributes: Record<string, unknown> }>,
    callService: (...args: unknown[]) => void calls.push(args),
  }
}

test.each(Object.entries(buildDashboards()))('every template in the %s dashboard evaluates against a fake hass without throwing', (_key, dashboard) => {
  const hass = fakeHass()
  const card = { _config: {} }
  const store: Record<string, string> = {}

  ;(globalThis as any).window = {
    NocturneUI: createRuntime({ storage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => void (store[k] = v) }, fallback: ['light.b1'] }),
  }

  const templates = collectTemplates(dashboard.views)

  expect(templates.length).toBeGreaterThan(40)

  for (const template of templates) {
    const body = template.slice(3, -3)
    const run = new Function('hass', 'states', body)

    expect(() => run.call(card, hass, hass.states), template.slice(0, 120)).not.toThrow()
  }
})

test('tapping the torchere through its own template calls the switch service once', () => {
  const hass = fakeHass()
  const card = { _config: {} }
  ;(globalThis as any).window = { NocturneUI: createRuntime({ storage: { getItem: () => null, setItem: () => {} }, fallback: [] }) }

  const tap = (bedroom.views[0] as any).sections[0].cards[0].cards[0].tap_action.javascript as string
  new Function('hass', 'states', tap.slice(3, -3)).call(card, hass, hass.states)

  expect(hass.calls).toEqual([['switch', 'turn_on', { entity_id: 'switch.smart_plug_mini' }]])
})

test('templates of every managed dashboard do not throw when the bundle failed to load', () => {
  const hass = fakeHass()
  const card = { _config: {} }
  ;(globalThis as any).window = { NocturneUI: undefined }

  for (const template of Object.values(buildDashboards()).flatMap((dashboard) => collectTemplates(dashboard.views))) {
    const run = new Function('hass', 'states', template.slice(3, -3))

    expect(() => run.call(card, hass, hass.states), template.slice(0, 120)).not.toThrow()
  }
})
