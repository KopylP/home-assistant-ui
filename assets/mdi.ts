// Standard Material Design icons by role: one meaning, one icon, the same on every card.
// A card asks for a role (`mdi.power`), never writes an mdi name (`assets/mdi.test.ts`); the e2e run checks each name exists in HA.
export const mdi = {
  power: 'mdi:power', // turns a device or a group on and off
  brightness: 'mdi:brightness-6', // the brightness slider of a light
  volumeDown: 'mdi:volume-minus',
  volumeUp: 'mdi:volume-plus',
  playPause: 'mdi:play-pause',
  discoMode: 'mdi:disc-player', // the disco mode switch, the music behind the effects
  printer: 'mdi:printer',
  projector: 'mdi:projector',
  bedroom: 'mdi:bed', // the bedroom dashboard in the sidebar
} as const

export type MdiRole = keyof typeof mdi

export type MdiIcon = (typeof mdi)[MdiRole]

// Every distinct mdi name in a card or dashboard config, in the order first seen.
export function mdiNames(value: unknown, out = new Set<string>()): string[] {
  if (typeof value === 'string') {
    if (/^mdi:[a-z0-9-]+$/.test(value)) out.add(value)
  } else if (Array.isArray(value)) value.forEach((item) => mdiNames(item, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => mdiNames(item, out))

  return [...out]
}

// Names HA's own icon list (`/static/mdi/iconList.json`) does not have: they would render as an empty square.
export function missingIcons(names: string[], iconList: { name: string }[]): string[] {
  const known = new Set(iconList.map((icon) => icon.name))

  return names.filter((name) => !known.has(name.replace(/^mdi:/, '')))
}
