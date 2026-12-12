#!/usr/bin/env bash
# Usage: new.sh <kebab-name>. Creates automations/<name>.ts and its failing test, and prints the wiring to add.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
name="${1:-}"; require_kebab "$name"
id="${name//-/_}"
const="$(camel "$name")"

write_template "automations/$name.ts" "$name" <<T
import { automation, turnOff } from './define'

export const $const = automation({
  id: '$id',
  alias: 'TODO',
  description: 'TODO',
  triggers: [{ trigger: 'time', at: '00:00:00' }],
  actions: [turnOff('switch.TODO')],
})
T

write_template "automations/$name.test.ts" "$name" <<T
import { expect, test } from 'vitest'
import { $const } from './$name'

test('$name does what the owner agreed', () => {
  expect($const.id).toBe('nocturne_$id')
  // TODO: assert the agreed triggers, conditions and actions, then make it pass.
  expect($const.alias).not.toBe('TODO')
})
T

cat <<MSG
next:
  add $const to AUTOMATIONS in automations/index.ts
  add its row to docs/automations.md and an entry to CHANGELOG.md
  run the test, watch it fail, then write the automation (SKILL.md, step 4)
MSG
