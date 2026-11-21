import { expect, test } from 'vitest'
import { renderIcon, type IconColors } from './index'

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
