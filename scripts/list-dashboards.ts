// Prints the managed dashboards as `<build key> <storage file>` lines, so shell scripts (drift.sh) read the one list in dashboards.ts.
import { DASHBOARDS } from './dashboards'

for (const [key, { storage }] of Object.entries(DASHBOARDS)) console.log(`${key} ${storage}`)
