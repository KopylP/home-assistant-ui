import chandelierSvg from './icons/chandelier.svg'
import lampSvg from './icons/lamp.svg'

export const ICON_NAMES = ['lamp', 'chandelier'] as const

export type IconName = (typeof ICON_NAMES)[number]

// The only placeholders an SVG may use; renderIcon fills each from the state and the tokens.
export const PLACEHOLDERS = ['brass', 'dark', 'glow', 'shade', 'reader', 'glowLayer'] as const

export type IconColors = { warm: string; off: string; dark: string; brass: string; glow: string }

export type IconState = IconColors & { on: boolean; fadeStyle?: string }

const templates: Record<IconName, string> = { lamp: lampSvg, chandelier: chandelierSvg }

const glowLayer = (fadeStyle: string, glow: string) =>
  `<defs><radialGradient id='up' cx='50%' cy='100%' r='70%'><stop offset='0' stop-color='${glow}' stop-opacity='.85'/><stop offset='1' stop-color='${glow}' stop-opacity='0'/></radialGradient><linearGradient id='rd' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${glow}' stop-opacity='.7'/><stop offset='1' stop-color='${glow}' stop-opacity='0'/></linearGradient></defs><g style='${fadeStyle}'><ellipse cx='50' cy='16' rx='40' ry='22' fill='url(#up)'/><path d='M62 86 L80 86 L90 112 L52 112 Z' fill='url(#rd)'/></g>`

export function renderIcon(name: IconName, state: IconState): string {
  const template = templates[name]

  if (template === undefined) throw new Error(`Unknown icon: ${name}`)

  const values: Record<(typeof PLACEHOLDERS)[number], string> = {
    brass: state.brass,
    dark: state.dark,
    glow: state.glow,
    shade: state.on ? state.warm : state.off,
    reader: state.on ? state.warm : state.dark,
    glowLayer: state.on ? glowLayer(state.fadeStyle ?? '', state.glow) : '',
  }

  return template.replace(/\{\{(\w+)\}\}/g, (_m, key: string) => values[key as keyof typeof values] ?? '')
}
