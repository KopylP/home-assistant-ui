#!/usr/bin/env bash
# Usage: new.sh <kebab-name>. Scaffolds behaviors/<name>.test.ts (red) and a throwing behaviors/<name>.ts.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
name="${1:-}"; require_kebab "$name"

write_template "behaviors/$name.test.ts" "$name" <<'T'
import { expect, test } from 'vitest'
import { __CAMEL__ } from './__NAME__'

test('describe the first behavior here', () => {
  // Inject the clock and anything environmental instead of reading globals.
  expect(__CAMEL__()).toBeDefined()
})
T

write_template "behaviors/$name.ts" "$name" <<'T'
export function __CAMEL__(): unknown {
  throw new Error('not implemented')
}
T

run_logged "red: behaviors/$name" npx vitest run "behaviors/$name" && { echo "expected the new test to be red" >&2; exit 1; } || echo "test is red as intended; implement behaviors/$name.ts, then expose it in bundle/runtime.ts"
