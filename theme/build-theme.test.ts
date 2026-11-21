import { existsSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { expect, test } from 'vitest'
import { tokens } from '../tokens/index'
import { buildTheme, renderThemeYaml } from './build-theme'

// fixtures/live is a git-ignored local snapshot of a real HA; without it the parity checks are skipped.
const FIXTURE = 'fixtures/live/themes/spalnia-dark.yaml'
const hasFixture = existsSync(FIXTURE)
const live = hasFixture ? parse(readFileSync(FIXTURE, 'utf8')) : {}

// The live theme plus the intentional additions made here (neutral icons use the secondary text color).
test.skipIf(!hasFixture)('generated theme equals the live theme plus the intended additions and the new name', () => {
  const generated = parse(renderThemeYaml('nocturne-brass', buildTheme(tokens)))
  const vars = Object.values(live)[0] as Record<string, string>

  // Only the theme's name differs from the live one: it was renamed from spalnia-dark.
  expect(generated).toEqual({ 'nocturne-brass': { ...vars, 'state-icon-color': tokens.color.textSecondary } })
})

test('the theme maps the design tokens to the HA variables', () => {
  const vars = buildTheme(tokens)

  expect(vars['primary-color']).toBe(tokens.color.accent)
  expect(vars['card-background-color']).toBe(tokens.color.surface)
  expect(vars['primary-text-color']).toBe(tokens.color.textPrimary)
  expect(vars['state-icon-color']).toBe(tokens.color.textSecondary)
  expect(Object.keys(parse(renderThemeYaml('nocturne-brass', vars)))).toEqual(['nocturne-brass'])
})
