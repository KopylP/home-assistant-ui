import type { Automation } from './types'

// The automations this repo owns, all built with automation() so their ids start with `nocturne_` (ADR-0010).
// The deploy saves each into HA and deletes a `nocturne_` automation that is no longer listed; it never touches any other.
// Add one with the `ha-add-automation` skill.
export const AUTOMATIONS: Automation[] = []
