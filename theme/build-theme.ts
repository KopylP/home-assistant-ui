import { stringify } from 'yaml'
import type { Tokens } from '../tokens/index'

export type ThemeVars = Record<string, string>

export function buildTheme(t: Tokens): ThemeVars {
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
  }
}

export function renderThemeYaml(name: string, vars: ThemeVars): string {
  return stringify({ [name]: vars }, { defaultStringType: 'QUOTE_DOUBLE', defaultKeyType: 'PLAIN' })
}
