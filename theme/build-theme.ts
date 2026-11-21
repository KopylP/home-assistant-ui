import { stringify } from 'yaml'
import type { Tokens } from '../tokens/index'

export type ThemeVars = Record<string, string>

const SCALE_STEPS = ['05', '10', '20', '30', '40', '50', '60', '70', '80', '90', '95'] as const
// Lightness per step of HA's color scale; step 70 is the accent itself.
const SCALE_LIGHTNESS = [0.08, 0.13, 0.2, 0.28, 0.38, 0.5, 0.63, 0, 0.85, 0.92, 0.96]

function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min

  if (d === 0) return [0, 0, l]

  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4

  return [(h * 60 + 360) % 360, s, l]
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]

  return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')
}

// HA's design system colors its buttons, chips and icons from the ha-color-primary-* scale (stock: cyan blue).
function primaryScale(accent: string): ThemeVars {
  const [h, s] = hexToHsl(accent)

  return Object.fromEntries(
    SCALE_STEPS.map((step, i) => [`ha-color-primary-${step}`, step === '70' ? accent : hslToHex(h, Math.min(s, 0.7), SCALE_LIGHTNESS[i] as number)]),
  )
}

export function buildTheme(t: Tokens): ThemeVars {
  const scale = primaryScale(t.color.accent)

  return {
    'primary-color': t.color.accent,
    'accent-color': t.color.accent,
    'primary-background-color': t.color.background,
    'secondary-background-color': t.color.background,
    'lovelace-background': t.color.background,
    'card-background-color': t.color.surface,
    'ha-card-background': t.color.surface,
    'ha-card-border-radius': t.radius.card,
    'ha-card-border-width': '0px',
    'ha-card-box-shadow': 'none',
    'primary-text-color': t.color.textPrimary,
    'secondary-text-color': t.color.textSecondary,
    'divider-color': t.color.divider,
    'app-header-background-color': t.color.background,
    // HA colors neutral and unavailable tile icons from this root variable (stock #44739e blue).
    'state-icon-color': t.color.textSecondary,
    // The accent is light gold: text on it (sidebar badges, raised buttons) must be dark, not HA's default white.
    'text-primary-color': t.color.onAccent,
    'text-accent-color': t.color.onAccent,
    // Stock blue leftovers: avatar fill, info icons and blue label badges.
    'light-primary-color': scale['ha-color-primary-80'] as string,
    'dark-primary-color': scale['ha-color-primary-40'] as string,
    'info-color': t.color.accent,
    'label-badge-blue': t.color.accent,
    ...scale,
  }
}

// A theme that defines only modes.dark is always dark: HA treats a flat theme as light and would apply its light
// design tokens (pale buttons, white fields) on top of these variables.
export function renderThemeYaml(name: string, vars: ThemeVars): string {
  return stringify({ [name]: { modes: { dark: vars } } }, { defaultStringType: 'QUOTE_DOUBLE', defaultKeyType: 'PLAIN' })
}
