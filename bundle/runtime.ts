import { resolveMembers, validMembers } from '../behaviors/chandelier-members'
import { createToggleStore, type Hass } from '../behaviors/toggle-store'
import * as views from '../behaviors/views'

const MEMBERS_KEY = 'nocturne.chandelier.members'
const GROUP = 'light.liustra_spalnia'

type Card = { _config: Record<string, unknown>; isConnected?: boolean }
type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void }

function readCache(storage: Storage): string[] | null {
  try {
    return validMembers(JSON.parse(storage.getItem(MEMBERS_KEY) ?? 'null'))
  } catch {
    return null
  }
}

function writeCache(storage: Storage, ids: string[]): void {
  try {
    storage.setItem(MEMBERS_KEY, JSON.stringify(ids))
  } catch {
    // storage blocked: the fallback list still works
  }
}

export function createRuntime(deps: { storage: Storage; fallback: string[] }) {
  const cards = new Set<Card>()
  const keys = new WeakMap<object, string>()
  let nextKey = 0

  const refreshAll = () =>
    cards.forEach((card) => {
      if (card.isConnected === false) cards.delete(card)
      else card._config = { ...card._config }
    })

  const store = createToggleStore({
    clock: () => Date.now(),
    schedule: (fn, ms) => void setTimeout(fn, ms),
    refreshCards: refreshAll,
  })

  const register = (card: Card) => void cards.add(card)

  const keyOf = (card: object) => {
    if (!keys.has(card)) keys.set(card, `card-${nextKey++}`)

    return keys.get(card) as string
  }

  function members(hass: Hass): string[] {
    const group = hass.states[GROUP]

    const live = validMembers(group?.attributes.entity_id)

    if (live && JSON.stringify(live) !== JSON.stringify(readCache(deps.storage))) writeCache(deps.storage, live)

    return resolveMembers(group?.attributes, readCache(deps.storage), deps.fallback)
  }

  return {
    register,
    refreshAll,
    members,
    toggle: (hass: Hass, card: Card, ids: string[]) => (register(card), store.toggle(hass, ids)),
    switchLabel: (hass: Hass, card: Card, entity: string) => (register(card), views.switchLabel(store.display(hass, entity))),
    lampArt: (hass: Hass, card: Card, entity: string) => (register(card), views.lampArt(hass, store, entity, keyOf(card))),
    lampGlow: (hass: Hass, card: Card, entity: string) => (register(card), views.lampGlow(hass, store, entity, keyOf(card))),
    chandelierTitle: (hass: Hass, card: Card) => (register(card), views.chandelierTitle(hass, store, members(hass))),
    groupOn: (hass: Hass, card: Card) => (register(card), views.groupOn(hass, store, members(hass))),
    bulb: (hass: Hass, card: Card, index: number) => (register(card), views.bulbStyle(hass, store, members(hass)[index])),
    bulbId: (hass: Hass, index: number) => members(hass)[index],
    bulbToggle: (hass: Hass, card: Card, index: number) => {
      const id = members(hass)[index]

      if (id) (register(card), store.toggle(hass, [id]))
    },
    bulbVisible: (hass: Hass, index: number) => (index < members(hass).length ? 'visible' : 'hidden'),
    bulbPosition: (hass: Hass, index: number) => views.bulbPosition(index, members(hass).length),
    groupToggle: (hass: Hass, card: Card) => (register(card), store.toggle(hass, members(hass))),
    brightnessColor: (hass: Hass) => views.brightnessColor(hass, members(hass)),
    mediaLabel: (hass: Hass, entity: string) => views.mediaLabel(hass.states[entity]?.state),
    printerLabel: (hass: Hass, entity: string) => views.printerLabel(hass.states[entity]?.state),
    discoTitle: views.discoTitle,
    inkBars: views.inkBars,
  }
}

export type Runtime = ReturnType<typeof createRuntime>
