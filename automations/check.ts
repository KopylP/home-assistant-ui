import type { Automation } from './types'
import { entityIdsOf, PREFIX } from './define'

// Problems that would make HA refuse an automation, name it wrongly, or let the e2e run pass on an entity it cannot show.
export function automationProblems(automations: Automation[], available: Set<string>): string[] {
  const problems: string[] = []
  const seenIds = new Set<string>()
  const seenAliases = new Set<string>()

  for (const a of automations) {
    if (!a.id.startsWith(PREFIX)) problems.push(`${a.id}: the id lacks the ${PREFIX} prefix, build it with automation()`)
    if (seenIds.has(a.id)) problems.push(`${a.id}: the id is used twice`)
    if (seenAliases.has(a.alias)) problems.push(`${a.id}: the alias «${a.alias}» is used twice`)
    seenIds.add(a.id)
    seenAliases.add(a.alias)

    for (const id of entityIdsOf(a)) if (!available.has(id)) problems.push(`${a.id}: ${id} is not in docker/ha-config/configuration.yaml`)
  }

  return problems
}
