import { expect, test } from 'vitest'
import { switchTile } from './switch-tile'

const card = switchTile({ entity: 'switch.smart_plug_mini', name: 'Торшер' })
const text = JSON.stringify(card)

test('torchere tile has its entity, name, more-info on hold and only its own entity as trigger', () => {
  expect(card).toMatchObject({
    type: 'custom:button-card',
    entity: 'switch.smart_plug_mini',
    name: 'Торшер',
    hold_action: { action: 'more-info' },
    triggers_update: ['switch.smart_plug_mini'],
  })
})

test('tap goes through the shared toggle, rendering through shared views', () => {
  expect((card.tap_action as { action: string }).action).toBe('javascript')
  expect(text).toContain('NocturneUI.toggle')
  expect(text).toContain('NocturneUI.lampArt')
  expect(text).toContain('NocturneUI.lampGlow')
  expect(text).toContain('NocturneUI.switchLabel')
})

test('the confirm logic is not copied into the card output', () => {
  expect(text).not.toContain('_optimistic')
  expect(text).not.toContain('setTimeout')
})
