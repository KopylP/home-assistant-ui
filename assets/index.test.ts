import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { ICON_NAMES, PLACEHOLDERS, renderIcon, type IconColors } from './index'

const colors: IconColors = { warm: '#fff3d0', off: '#3a3a42', dark: '#2a2a32', brass: '#b79a5c', glow: '#ffe3a0' }

test('lamp on uses the warm color, shows the glow and leaves no placeholders', () => {
  const svg = renderIcon('lamp', { on: true, ...colors })

  expect(svg).toContain("fill='#fff3d0'")
  expect(svg).toContain('radialGradient')
  expect(svg).not.toContain('{{')
})

test('lamp off uses the off color and has no glow', () => {
  const svg = renderIcon('lamp', { on: false, ...colors })

  expect(svg).toContain("fill='#3a3a42'")
  expect(svg).not.toContain('radialGradient')
})

test('chandelier frame uses brass and dark and has no placeholders', () => {
  const svg = renderIcon('chandelier', { on: true, ...colors })

  expect(svg).toContain('#b79a5c')
  expect(svg).not.toContain('{{')
})

test('an unknown icon name does not typecheck', () => {
  // @ts-expect-error unknown icon
  expect(() => renderIcon('nope', { on: true, ...colors })).toThrow()
})

describe('SVG sources in assets/icons', () => {
  const files = readdirSync('assets/icons').filter((name) => name.endsWith('.svg'))
  const svgs = files.map((file) => ({ file, svg: readFileSync(`assets/icons/${file}`, 'utf8') }))

  test('every SVG file is registered, and every registered icon has a file', () => {
    expect(files.map((file) => file.replace(/\.svg$/, '')).sort()).toEqual([...ICON_NAMES].sort())
  })

  test.each(svgs)('$file scales: one root svg with a viewBox and no fixed width or height', ({ svg }) => {
    expect(svg.trim()).toMatch(/^<svg [^>]*viewBox='0 0 \d+ \d+'/)
    expect(svg).not.toMatch(/<svg[^>]* (width|height)=/)
  })

  test.each(svgs)('$file has no raw color: every fill and stroke is a placeholder, none, or a gradient', ({ svg }) => {
    expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/)
    const paints = [...svg.matchAll(/(?:fill|stroke|stop-color)='([^']*)'/g)].map((m) => m[1] ?? '')

    expect(paints.filter((paint) => !/^(\{\{\w+\}\}|none|url\(#[\w-]+\))$/.test(paint))).toEqual([])
  })

  test.each(svgs)('$file uses only the placeholders renderIcon fills', ({ svg }) => {
    const used = [...svg.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1] ?? '')

    expect(used.filter((key) => !(PLACEHOLDERS as readonly string[]).includes(key))).toEqual([])
  })

  test.each(svgs)('$file is safe to inline in a card string: single quotes, no script, handlers or outside links', ({ svg }) => {
    expect(svg).not.toContain('"')
    expect(svg).not.toMatch(/<script|\son\w+=|href='(?!#)/i)
    expect(svg.trim()).not.toContain('\n')
  })
})
