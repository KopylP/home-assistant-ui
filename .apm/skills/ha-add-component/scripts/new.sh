#!/usr/bin/env bash
# Usage: new.sh <kebab-name>. Scaffolds components/<name>.test.ts (red) and a throwing components/<name>.ts.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
name="${1:-}"; require_kebab "$name"

write_template "components/$name.test.ts" "$name" <<'T'
import { expect, test } from 'vitest'
import { __CAMEL__ } from './__NAME__'

const card = __CAMEL__({ entity: 'sensor.example', name: 'Example' })
const text = JSON.stringify(card)

test('has its entity, name and only its own entity as trigger', () => {
  expect(card).toMatchObject({
    type: 'custom:button-card',
    entity: 'sensor.example',
    name: 'Example',
    triggers_update: ['sensor.example'],
  })
})

test('no behavior is copied into the card output', () => {
  expect(text).not.toContain('window.__opt')
  expect(text).not.toContain('localStorage')
  expect(text).not.toContain('setTimeout')
})
T

write_template "components/$name.ts" "$name" <<'T'
import { tokens } from '../tokens/index'
import { entries } from './panel'
import type { CardConfig } from './types'

const c = tokens.color

export function __CAMEL__(p: { entity: string; name: string }): CardConfig {
  // Replace this skeleton after the test is red. Runtime logic goes through ui() / act() from './js'.
  void c
  void entries
  void p
  throw new Error('not implemented')
}
T

run_logged "red: components/$name" npx vitest run "components/$name" && { echo "expected the new test to be red" >&2; exit 1; } || echo "test is red as intended; implement components/$name.ts"
