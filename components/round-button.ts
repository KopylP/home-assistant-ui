import type { MdiIcon } from '../assets/mdi'
import { tokens } from '../tokens/index'
import { entries } from './panel'
import type { CardConfig } from './types'

const c = tokens.color

export function roundButton(p: {
  size: number
  background: string
  iconColor?: string
  icon?: MdiIcon
  tapAction: CardConfig
  extra?: Record<string, string>
  entity?: string
}): CardConfig {
  return {
    type: 'custom:button-card',
    ...(p.entity ? { entity: p.entity } : {}),
    ...(p.icon !== undefined ? { icon: p.icon } : {}),
    show_name: false,
    show_state: false,
    tap_action: p.tapAction,
    styles: {
      card: entries({
        width: `${p.size}px`,
        height: `${p.size}px`,
        padding: '0',
        'border-radius': '50%',
        background: p.background,
        border: 'none',
        'box-shadow': 'none',
        ...p.extra,
      }),
      icon: entries({ width: '22px', color: p.iconColor ?? c.textPrimary }),
    },
  }
}
