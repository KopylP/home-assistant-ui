#!/usr/bin/env bash
# Stop: Claude does not finish while the code it changed has not passed tests, typecheck and build (sdlc, Verify).
# Asks once per stop; without node_modules it stays silent.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

[ "$(hook_field stop_hook_active)" = True ] && exit 0
cd "$(hook_field cwd)" 2>/dev/null || true
cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
[ -x node_modules/.bin/vitest ] || exit 0
. "$HOOKS_DIR/lib/verification.sh"

code="$(code_of "$(worktree_tree)")"
main="$(code_of 'origin/main^{tree}' 2>/dev/null)"
[ "$code" = "$main" ] && exit 0                  # nothing changed in the code
[ "$code" = "$(recorded unit-passed)" ] && exit 0  # changed and verified

deny "The code changed since the last passing tests, typecheck and build. Run \`bash .claude/skills/sdlc/scripts/gate.sh\` before you finish," \
  "or say in your summary why it could not run (sdlc, Verify)."
