import type { CardConfig } from '../components/types'

export type DashboardConfig = {
  views: Record<string, unknown>[]
  button_card_templates: Record<string, CardConfig>
}
