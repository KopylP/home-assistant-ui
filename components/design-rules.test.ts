import { describe, expect, test } from 'vitest'
import { mdi } from '../assets/mdi'
import { buildDashboards } from '../dashboards/bedroom'
import { tokens } from '../tokens/index'

// Rules of docs/design/design-system.md that a card config can show, checked on every managed dashboard.
type Card = Record<string, unknown>

function cardsOf(node: unknown, out: Card[] = []): Card[] {
  if (Array.isArray(node)) node.forEach((n) => cardsOf(n, out))
  else if (node && typeof node === 'object') {
    const card = node as Card

    if (typeof card.type === 'string') out.push(card)
    Object.values(card).forEach((v) => cardsOf(v, out))
  }

  return out
}

const cards = Object.entries(buildDashboards()).flatMap(([key, d]) =>
  // The work room view is the live one kept as is (not componentized): its debt is not ours to check here.
  cardsOf(d.views.filter((v) => (v as { path?: string }).path !== 'workroom')).map((card) => ({ key, card })),
)
const buttons = cards.filter(({ card }) => card.type === 'custom:button-card')
const styleOf = (card: Card, part = 'card'): Record<string, unknown> =>
  Object.assign({}, ...(((card.styles as Record<string, unknown> | undefined)?.[part] as Record<string, unknown>[] | undefined) ?? []))
const action = (card: Card) => ((card.tap_action as { action?: string } | undefined)?.action ?? 'toggle')
const px = (value: unknown) => (typeof value === 'string' && /^\d+px$/.test(value) ? parseInt(value, 10) : undefined)

// Known debt in design-system.md: kept until the owner asks for a visual change. A new small control fails.
const KNOWN_DEBT = [
  (c: Card) => styleOf(c).width === '34px' && (c.icon === '' || c.icon === undefined), // chandelier color shortcuts and color wheel
  (c: Card) => ([mdi.volumeDown, mdi.playPause, mdi.volumeUp] as unknown[]).includes(c.icon), // media tile buttons (38px)
]

describe('design rules on every managed dashboard', () => {
  test('every control is at least 44 x 44 px, or a large tile, or known debt', () => {
    const small = buttons
      .filter(({ card }) => action(card) !== 'none')
      .filter(({ card }) => {
        const s = styleOf(card)

        if (s['aspect-ratio'] !== undefined) return false
        const height = px(s.height) ?? px(s['min-height'])
        const width = px(s.width)

        return height === undefined || height < 44 || (width !== undefined && width < 44)
      })
      .filter(({ card }) => !KNOWN_DEBT.some((debt) => debt(card)))
      .map(({ key, card }) => `${key}: ${card.name ?? card.icon ?? '?'} ${JSON.stringify(styleOf(card))}`)

    expect(small).toEqual([])
  })

  test('a card that does nothing on tap does not look tappable', () => {
    const pointers = buttons
      .filter(({ card }) => action(card) === 'none')
      .filter(({ card }) => styleOf(card).cursor !== 'default')
      .map(({ key, card }) => `${key}: ${Object.keys((card.custom_fields as object) ?? {}).join(',')}`)

    expect(pointers).toEqual([])
  })

  test('an unavailable card keeps its text readable: it dims the art, never the whole card', () => {
    const dimmed = buttons.filter(({ card }) =>
      ((card.state as { value: string; styles?: Record<string, Record<string, string>[]> }[] | undefined) ?? []).some(
        (s) => s.value === 'unavailable' && (s.styles?.card ?? []).some((e) => 'opacity' in e),
      ),
    )

    expect(dimmed.map(({ card }) => card.name)).toEqual([])
  })

  test('an unavailable tile says so in secondary text, 4.5:1 on the card (contrast.test.ts)', () => {
    for (const { card } of buttons.filter(({ card }) => (card.state as unknown[] | undefined)?.length)) {
      const unavailable = (card.state as { value: string; styles: Record<string, Record<string, string>[]> }[]).find((s) => s.value === 'unavailable')

      expect(unavailable, `${card.name}`).toBeDefined()
      expect(Object.assign({}, ...(unavailable?.styles.name ?? [])).color, `${card.name}`).toBe(tokens.color.textSecondary)
      expect(Object.assign({}, ...(unavailable?.styles.label ?? [])), `${card.name}`).toMatchObject({ color: tokens.color.textSecondary, opacity: '1' })
    }
  })

  test("native tiles name themselves, so an entity's English name never shows", () => {
    const unnamed = cards.filter(({ card }) => card.type === 'tile' && typeof card.name !== 'string').map(({ card }) => card.entity)

    expect(unnamed).toEqual([])
  })
})
