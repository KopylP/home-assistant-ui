#!/usr/bin/env bash
# PostToolUse (Bash): remembers which code passed which check, for verification-guard.sh and verification-stop.sh.
#   unit-passed:  tests, typecheck and build passed (gate.sh, verify.sh, `npm run verify`, or check.sh) -> the code paths of the tree
#   e2e-passed:   the e2e run passed (ha-e2e's run.sh, gate.sh without --no-e2e, `npm run e2e`)       -> the code paths of the tree
#   check-passed: check-before-pr's check.sh printed PASSED                                         -> the whole working tree
# PostToolUse runs only for commands that exit 0; the output is read too, because `| tail` hides a failing exit code.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
case "$command" in *gate.sh*|*verify*|*check.sh*|*e2e*|*run.sh*) ;; *) exit 0 ;; esac
cd "$(hook_field cwd)" 2>/dev/null || true
git rev-parse --show-toplevel >/dev/null 2>&1 || exit 0
cd "$(git rev-parse --show-toplevel)" || exit 0
. "$HOOKS_DIR/lib/verification.sh"

output="$(hook_field tool_response.stdout)
$(hook_field tool_response.stderr)"
words="$(simple_commands "$command")"
failed() { printf '%s\n' "$output" | grep -qE '^FAIL|FAILED|Tests? .*failed|error TS[0-9]+|^exit [1-9]|Error: '; }
failed && exit 0
code="$(code_of "$(worktree_tree)")"

if printf '%s\n' "$words" | grep -q 'check-before-pr/scripts/check\.sh'; then
  [ "$(printf '%s\n' "$output" | grep -v '^[[:space:]]*$' | tail -n 1)" = PASSED ] || exit 0
  record check-passed "$(worktree_tree)"
  record unit-passed "$code"
  exit 0
fi

unit=0; e2e=0
if printf '%s\n' "$words" | grep -q 'sdlc/scripts/gate\.sh'; then
  printf '%s\n' "$output" | grep -q '^ok   build' && unit=1
  printf '%s\n' "$words" | grep -q -- '--no-e2e' || { printf '%s\n' "$output" | grep -q '^exit 0, log:' && e2e=1; }
fi
printf '%s\n' "$words" | grep -qE '(^|/)verify\.sh( |$)' && printf '%s\n' "$output" | grep -q '^ok   build' && unit=1
printf '%s\n' "$words" | grep -qE '^npm run( --silent| -s)? verify( |$)' && unit=1
printf '%s\n' "$words" | grep -q 'ha-e2e/scripts/run\.sh' && printf '%s\n' "$output" | grep -q '^exit 0, log:' && e2e=1
printf '%s\n' "$words" | grep -qE '^npm run( --silent| -s)? e2e( |$)' && e2e=1

[ "$unit" = 1 ] && record unit-passed "$code"
[ "$e2e" = 1 ] && record e2e-passed "$code"
exit 0
