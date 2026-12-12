#!/usr/bin/env bash
# PreToolUse (Bash): a commit that changes something other files describe changes them too, in the same commit
# (sdlc, "Documentation is part of done"). Each rule: what the staged change does, what must be staged with it.
# A false alarm says why with a `No-docs: <reason>` trailer.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
dir="$(commit_dir "$command")"
[ -n "$dir" ] || exit 0
cd "$dir" && cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

staged="$(staged_files)"
missing=""

# True when the staged diff of the files adds or removes a line that matches the pattern.
changes_lines() {
  pattern="$1"; shift
  git diff --cached -U0 -- "$@" | grep -E '^[+-][^+-]' | grep -qE "$pattern"
}

# Records every listed file that is not staged, with the rule that needs it.
require() {
  rule="$1"; shift
  for file in "$@"; do
    printf '%s\n' "$staged" | grep -qxF "$file" || missing="$missing
- $file ($rule)"
  done
}

if staged_files A | grep -qE '^components/[a-z0-9-]+\.ts$' && staged_files A | grep -E '^components/[a-z0-9-]+\.ts$' | grep -qv '\.test\.ts$'; then
  require "a new component: its row in the components table" docs/design/design-system.md
fi

# A new automation module (not the builders, checks, types or the registry itself): its row in the automations table.
if staged_files A | grep -E '^automations/[a-z0-9-]+\.ts$' | grep -vqE '\.test\.ts$|^automations/(define|check|types|index)\.ts$'; then
  require "a new automation: its row in the automations table" docs/automations.md
fi

# A token key added or removed (a changed value keeps its key on both sides of the diff).
token_keys() { git diff --cached -U0 -- tokens/index.ts | grep -E "^$1[[:space:]]+[A-Za-z]+:" | sed -E "s/^$1[[:space:]]+([A-Za-z]+):.*/\\1/" | sort -u; }
if [ "$(token_keys '\+')" != "$(token_keys '-')" ]; then
  require "a design token added or removed: its role in the token table" docs/design/design-system.md
fi

if changes_lines "^[+-][[:space:]]*'?[a-z0-9-]+'?: \{ urlPath" scripts/dashboards.ts; then
  require "the list of managed dashboards changed" README.md .apm/instructions/dashboards.instructions.md
fi

if changes_lines '^[+-][[:space:]]+"[a-z0-9:-]+": "' package.json && git diff --cached -U3 -- package.json | grep -q '"scripts"'; then
  require "an npm script changed: the Commands table" README.md
fi

if staged_files A | grep -qE '^docs/adr/[0-9]{4}-.*\.md$'; then
  require "a new ADR: its row in the index (write-adr)" docs/adr/README.md
fi

if staged_files A | grep -qE '^\.apm/skills/[^/]+/SKILL\.md$'; then
  require "a new skill: the skills list" .apm/instructions/project.instructions.md
fi

if staged_files A | grep -qE '^\.apm/hooks/[^/]+\.sh$'; then
  require "a new hook: its registration, its row and its cases" .apm/hooks/guards.json .apm/instructions/agent-config.instructions.md .apm/tests/guards.test.sh
fi

[ -z "$missing" ] && exit 0
has_trailer No-docs "$command" && exit 0
deny "Blocked: this commit changes what other files describe, but these are not staged with it:$missing" \
  "Update and stage them in the same commit. If the rule does not apply, add the trailer \`No-docs: <reason>\`."
