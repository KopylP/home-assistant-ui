import { withHa } from './ha-ws'

// Read-only access check: connects, authenticates and lists the Lovelace resources.
const resources = await withHa(async (call) => (await call({ type: 'lovelace/resources' })) as { result: { url: string }[] })

console.log(`HA reachable; ${resources.result.length} lovelace resources:`)
resources.result.forEach((r) => console.log(`  ${r.url}`))
