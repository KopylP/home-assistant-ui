#!/usr/bin/env bash
# PreToolUse (Bash): the changelog follows the `write-changelog` skill (ADR-0008).
#   - a staged CHANGELOG.md must pass `scripts/changelog.ts validate`;
#   - a commit of UI source on a branch whose `## [Unreleased]` section is the same as on main needs an entry, or a
#     `No-changelog: <reason>` trailer (tests, refactoring, tooling: nothing the owner sees).
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
dir="$(commit_dir "$command")"
[ -n "$dir" ] || exit 0
cd "$dir" && cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

staged="$(staged_files)"

if printf '%s\n' "$staged" | grep -qx 'CHANGELOG.md'; then
  if [ -x node_modules/.bin/tsx ]; then
    file="$(mktemp)"
    git show :CHANGELOG.md > "$file"
    errors="$(node_modules/.bin/tsx scripts/changelog.ts validate "$file" 2>&1)" || {
      rm -f "$file"
      deny "Blocked: CHANGELOG.md breaks the write-changelog skill:" "$(printf '%s\n' "$errors" | grep -v '^FAIL' | sed "s#^$file: #- #")" \
        "Fix it (templates: .claude/skills/write-changelog/SKILL.md), stage it and commit again."
    }
    rm -f "$file"
  else
    echo "changelog-guard: node_modules is missing, so CHANGELOG.md was not validated; run npm install" >&2
  fi
fi

printf '%s\n' "$staged" | grep -E '^(assets|automations|behaviors|bundle|components|dashboards|theme|tokens)/' | grep -qvE '\.test\.ts$' || exit 0
has_trailer No-changelog "$command" && exit 0

# The lines of the `## [Unreleased]` section of a changelog text on stdin.
unreleased() { awk '/^## / { inside = ($0 == "## [Unreleased]"); next } inside && NF'; }
base="$(git show origin/main:CHANGELOG.md 2>/dev/null || git show main:CHANGELOG.md 2>/dev/null || true)"
[ "$(git show :CHANGELOG.md 2>/dev/null | unreleased)" != "$(printf '%s\n' "$base" | unreleased)" ] && exit 0

deny "Blocked: this branch changes the UI but adds nothing under ## [Unreleased] in CHANGELOG.md." \
  "If the owner could notice it (a look, a label, a behavior, a fix, a step in HA), add an entry with the write-changelog skill and stage it." \
  "If nothing visible changes (tests, refactoring, tooling), add the trailer \`No-changelog: <reason>\` to the commit message."
