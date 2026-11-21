import { expect, test } from 'vitest'

test('bundle entry exposes NocturneUI on window with the card API', async () => {
  const target = globalThis as unknown as { window: unknown; NocturneUI?: Record<string, unknown> }
  target.window = { localStorage: { getItem: () => null, setItem: () => {} } }

  await import('./entry')

  const ui = (target.window as { NocturneUI: Record<string, unknown> }).NocturneUI

  expect(typeof ui.toggle).toBe('function')
  expect(typeof ui.lampArt).toBe('function')
  expect(typeof ui.members).toBe('function')
})
