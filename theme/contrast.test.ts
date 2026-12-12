import { expect, test } from 'vitest'
import { tokens } from '../tokens/index'
import { contrastRatio } from './contrast'

const c = tokens.color

// WCAG 2.2: 4.5:1 for body text, 3:1 for large text (18px+ or 14px+ bold) and for controls and graphics that carry meaning.
// docs/design/design-system.md lists these pairs; a new text or control color adds its pair here.
const TEXT_PAIRS: [string, string, string][] = [
  ['textPrimary', c.textPrimary, c.surface],
  ['textPrimary on background', c.textPrimary, c.background],
  ['textSecondary', c.textSecondary, c.surface],
  ['textSecondary on background', c.textSecondary, c.background],
  ['accent subtitle', c.accent, c.surface],
  ['onAccent on an active chip', c.onAccent, c.accent],
  ['media state', c.media, c.surface],
  ['printing state', c.printing, c.surface],
  ['textPrimary on a control', c.textPrimary, c.control],
  ['textPrimary on an off chip', c.textPrimary, c.chipOff],
]

const GRAPHIC_PAIRS: [string, string, string][] = [
  ['brass outline of the lamp art', c.brass, c.surface],
  ['accent glow ring', c.accent, c.background],
]

test('the contrast ratio follows the WCAG formula', () => {
  expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 1)
  expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  expect(contrastRatio('#fff', '#000')).toBe(contrastRatio('#000', '#fff'))
})

test('a color that is not a hex value is rejected instead of guessed', () => {
  expect(() => contrastRatio('rgba(255,255,255,.5)', '#000')).toThrow(/hex/)
})

test.each(TEXT_PAIRS)('text pair %s reaches 4.5:1', (_name, fg, bg) => {
  expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5)
})

test.each(GRAPHIC_PAIRS)('graphic pair %s reaches 3:1', (_name, fg, bg) => {
  expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(3)
})
