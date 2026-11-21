const MAX_MEMBERS = 6

export function validMembers(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  if (!value.every((item) => typeof item === 'string' && item !== '')) return null

  return value
}

export function resolveMembers(
  group: { entity_id?: unknown } | undefined,
  cached: unknown,
  fallback: string[],
): string[] {
  const members = validMembers(group?.entity_id) ?? validMembers(cached) ?? fallback

  return members.slice(0, MAX_MEMBERS)
}
