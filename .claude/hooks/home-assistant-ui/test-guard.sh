#!/usr/bin/env bash
# PreToolUse (Bash): a commit that changes UI code changes a test too (sdlc, Build test first: "the failing test first";
# a bug fix comes with a test that fails without it). Tests sit next to the code as `*.test.ts`.
# A change no test can see (a comment, a rename the compiler checks, an e2e-only script) says why with a `No-test: <reason>` trailer.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
dir="$(commit_dir "$command")"
[ -n "$dir" ] || exit 0
cd "$dir" && cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

staged="$(staged_files ACMRD)"
code="$(printf '%s\n' "$staged" | grep -E '^(assets|automations|behaviors|bundle|components|dashboards|theme|tokens|scripts)/.*\.ts$|^assets/icons/.*\.svg$' |
  grep -vE '\.test\.ts$|\.d\.ts$|^scripts/e2e/' || true)"
[ -n "$code" ] || exit 0
printf '%s\n' "$staged" | grep -qE '\.test\.ts$' && exit 0
has_trailer No-test "$command" && exit 0

deny "Blocked: this commit changes UI code but no test (sdlc: write the failing test, then the code):" \
  "$(printf '%s\n' "$code" | sed 's/^/- /')" \
  "Add or change the test that shows the new behavior or fails without the fix, and stage it." \
  "If no test can see the change, add the trailer \`No-test: <reason>\` to the commit message."
