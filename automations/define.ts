import type { Action, Automation, Condition, EntityId, Mode, Trigger } from './types'

// The repo owns exactly the automations whose id starts with this (ADR-0010); every other one in HA is the owner's.
export const PREFIX = 'nocturne_'

export function automation(p: {
  id: string
  alias: string
  description: string
  mode?: Mode
  triggers: Trigger[]
  conditions?: Condition[]
  actions: Action[]
}): Automation {
  if (p.id.startsWith(PREFIX)) throw new Error(`automation ${p.id}: leave out the ${PREFIX} prefix, automation() adds it`)
  if (!/^[a-z0-9]+(_[a-z0-9]+)*$/.test(p.id)) throw new Error(`automation ${p.id}: the id must be snake_case`)
  if (p.alias.trim() === '') throw new Error(`automation ${p.id}: the alias is empty`)
  if (p.description.trim() === '') throw new Error(`automation ${p.id}: the description is empty`)
  if (p.triggers.length === 0) throw new Error(`automation ${p.id}: needs at least one trigger`)
  if (p.actions.length === 0) throw new Error(`automation ${p.id}: needs at least one action`)

  return {
    id: `${PREFIX}${p.id}`,
    alias: p.alias,
    description: p.description,
    mode: p.mode ?? 'single',
    triggers: p.triggers,
    conditions: p.conditions ?? [],
    actions: p.actions,
  }
}

function service(verb: 'turn_on' | 'turn_off', entity: EntityId | EntityId[], data?: Record<string, unknown>): Action {
  const domains = new Set((Array.isArray(entity) ? entity : [entity]).map((id) => id.split('.')[0]))

  if (domains.size !== 1) throw new Error(`${verb}: the entities must be of one domain, got ${[...domains].join(', ')}`)

  return { action: `${[...domains][0]}.${verb}`, target: { entity_id: entity }, ...(data ? { data } : {}) }
}

export const turnOn = (entity: EntityId | EntityId[], data?: Record<string, unknown>) => service('turn_on', entity, data)
export const turnOff = (entity: EntityId | EntityId[]) => service('turn_off', entity)

// Entity ids an automation reads or acts on; service names (`light.turn_on`) are not entities.
export function entityIdsOf(automation: Automation): string[] {
  const ids = new Set<string>()
  const walk = (value: unknown, key = ''): void => {
    if (key === 'entity_id') [value].flat().forEach((id) => typeof id === 'string' && ids.add(id))
    else if (Array.isArray(value)) value.forEach((item) => walk(item))
    else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => walk(v, k))
  }

  walk([automation.triggers, automation.conditions, automation.actions])

  return [...ids].sort()
}
