type Dashboard = { views: { sections?: unknown[] }[] }

function countCards(value: unknown): number {
  if (Array.isArray(value)) return value.reduce<number>((sum, item) => sum + countCards(item), 0)

  if (value && typeof value === 'object') {
    const node = value as Record<string, unknown>
    const own = typeof node.type === 'string' && node.type !== 'sections' && node.type !== 'grid' ? 1 : 0

    return own + Object.values(node).reduce<number>((sum, child) => sum + countCards(child), 0)
  }

  return 0
}

function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  )
}

export function summarizeDrift(live: Dashboard, built: Dashboard): { same: boolean; liveCards: number; builtCards: number } {
  return {
    same: canonical(live.views) === canonical(built.views),
    liveCards: countCards(live.views),
    builtCards: countCards(built.views),
  }
}
