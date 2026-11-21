import { existsSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { expect, test } from 'vitest'
import { tokens } from '../tokens/index'
import { buildTheme, renderThemeYaml } from './build-theme'

// fixtures/live is a git-ignored local snapshot of a real HA; without it the parity checks are skipped.
const FIXTURE = 'fixtures/live/themes/spalnia-dark.yaml'
const hasFixture = existsSync(FIXTURE)
const live = hasFixture ? parse(readFileSync(FIXTURE, 'utf8')) : {}

// The live theme plus the intentional additions made here. The live one is flat, which makes HA use its light mode
// tokens; this one lives under modes.dark so HA forces dark mode (a theme with only a dark mode is always dark).
test.skipIf(!hasFixture)('generated theme equals the live theme plus the intended additions and the new name', () => {
  const generated = parse(renderThemeYaml('nocturne-brass', buildTheme(tokens))) as Record<string, { modes: { dark: Record<string, string> } }>
  const vars = Object.values(live)[0] as Record<string, string>
  const dark = generated['nocturne-brass']?.modes.dark ?? {}

  expect(Object.keys(generated)).toEqual(['nocturne-brass'])
  expect(Object.fromEntries(Object.entries(dark).filter(([key]) => key in vars))).toEqual(vars)
})

test('the theme maps the design tokens to the HA variables', () => {
  const vars = buildTheme(tokens)

  expect(vars['primary-color']).toBe(tokens.color.accent)
  expect(vars['card-background-color']).toBe(tokens.color.surface)
  expect(vars['primary-text-color']).toBe(tokens.color.textPrimary)
  expect(vars['state-icon-color']).toBe(tokens.color.textSecondary)
  // Text on the gold accent (sidebar badges, raised buttons) must be dark, not HA's default white.
  expect(vars['text-primary-color']).toBe(tokens.color.onAccent)
  expect(vars['text-accent-color']).toBe(tokens.color.onAccent)
  // Stock blue leftovers found by the theme tour: user avatar fill, info icons and blue label badges.
  expect(vars['light-primary-color']).toBe(vars['ha-color-primary-80'])
  expect(vars['dark-primary-color']).toBe(vars['ha-color-primary-40'])
  expect(vars['info-color']).toBe(tokens.color.accent)
  expect(vars['label-badge-blue']).toBe(tokens.color.accent)
})

test('the theme is dark only: every variable sits under modes.dark and there is no light mode', () => {
  const doc = parse(renderThemeYaml('nocturne-brass', buildTheme(tokens))) as Record<string, { modes: Record<string, unknown> }>

  expect(Object.keys(doc['nocturne-brass']?.modes ?? {})).toEqual(['dark'])
  expect(Object.keys(doc['nocturne-brass'] ?? {})).toEqual(['modes'])
})

test("HA's stock blue palette is replaced by a gold scale that gets lighter with the step number", () => {
  const vars = buildTheme(tokens)
  const steps = ['05', '10', '20', '30', '40', '50', '60', '70', '80', '90', '95']
  const lightness = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]

    return (Math.max(r, g, b) + Math.min(r, g, b)) / 2
  }
  const scale = steps.map((step) => vars[`ha-color-primary-${step}`] as string)

  expect(scale.every((color) => /^#[0-9a-f]{6}$/.test(color))).toBe(true)
  expect(scale.map(lightness)).toEqual([...scale.map(lightness)].sort((a, b) => a - b))
  expect(vars['ha-color-primary-70']).toBe(tokens.color.accent)
})
