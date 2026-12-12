// Home Assistant automation config in the 2024.10+ syntax: `triggers` with `trigger:`, `conditions`, `actions` with `action:`.
// Only the kinds in use are typed; a new kind is added here with a test (`ha-add-automation`).
export type EntityId = `${string}.${string}`
export type Duration = { hours?: number; minutes?: number; seconds?: number }
export type Target = { entity_id?: EntityId | EntityId[]; area_id?: string | string[] }
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export type Trigger =
  | { trigger: 'state'; entity_id: EntityId | EntityId[]; from?: string; to?: string; for?: Duration }
  | { trigger: 'numeric_state'; entity_id: EntityId; above?: number; below?: number; for?: Duration }
  | { trigger: 'time'; at: string }
  | { trigger: 'sun'; event: 'sunrise' | 'sunset'; offset?: string }
  | { trigger: 'homeassistant'; event: 'start' | 'shutdown' }

export type Condition =
  | { condition: 'state'; entity_id: EntityId | EntityId[]; state: string | string[]; for?: Duration }
  | { condition: 'numeric_state'; entity_id: EntityId; above?: number; below?: number }
  | { condition: 'time'; after?: string; before?: string; weekday?: Weekday[] }
  | { condition: 'sun'; after?: 'sunrise' | 'sunset'; before?: 'sunrise' | 'sunset' }

export type Action =
  | { action: EntityId; target?: Target; data?: Record<string, unknown> }
  | { delay: Duration }
  | { wait_for_trigger: Trigger[]; timeout?: Duration; continue_on_timeout?: boolean }
  | { if: Condition[]; then: Action[]; else?: Action[] }

export type Mode = 'single' | 'restart' | 'queued' | 'parallel'

export type Automation = {
  id: string
  alias: string
  description: string
  mode: Mode
  triggers: Trigger[]
  conditions: Condition[]
  actions: Action[]
}
