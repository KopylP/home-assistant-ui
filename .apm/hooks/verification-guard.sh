#!/usr/bin/env bash
# PreToolUse (Bash): the Verify and Gate phases of the `sdlc` skill, before the code leaves the working tree.
#   git commit of code: tests, typecheck and build passed on exactly this code (gate.sh, verify.sh or `npm run verify`)
#   git push of a branch that changes code: check-before-pr's check.sh PASSED on exactly the pushed tree
#   a real deploy: the e2e run passed on exactly this code (ha-deploy step 1; sync pitfall R6)
# Without node_modules nothing can be verified: a commit or push goes on and Claude is told to report it. A deploy never does.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
words="$(simple_commands "$command")"
deploy=0
if printf '%s\n' "$words" | grep -qE '(^|/)deploy\.sh( .*)? --go( |$)' ||
  printf '%s\n' "$words" | grep -E '^npm run( --silent| -s)? deploy( |$)|(^|/)scripts/deploy\.ts( |$)' | grep -qv -- '--dry-run'; then
  deploy=1
fi
invocation="$(git_invocations "$command" | awk '$2 == "commit" || $2 == "push" { print; exit }')"
[ "$deploy" = 1 ] || [ -n "$invocation" ] || exit 0

dir=.
[ -z "$invocation" ] || { set -f; set -- $invocation; set +f; dir="$1"; action="$2"; }
cd "$(hook_field cwd)" 2>/dev/null || true
cd "$dir" 2>/dev/null && cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
. "$HOOKS_DIR/lib/verification.sh"

if [ "$deploy" = 1 ]; then
  [ "$(recorded e2e-passed)" = "$(code_of "$(worktree_tree)")" ] && exit 0
  deny "Blocked: the e2e check has not passed on this code, so what you deploy was never rendered (ha-deploy step 1; sync pitfall R6)." \
    "Run \`bash .claude/skills/ha-e2e/scripts/run.sh\` (Docker), read the screenshots (ha-design-review, part 2), then deploy."
fi

if [ "$action" = commit ]; then
  staged_files | grep -qE "$CODE_PATTERN" || exit 0
  [ -x node_modules/.bin/vitest ] ||
    note "node_modules is missing, so the tests of this commit could not run. Run npm install, or say so in your report (sdlc, Verify)."
  [ "$(recorded unit-passed)" = "$(code_of "$(worktree_tree)")" ] && exit 0
  deny "Blocked: the code changed since the last passing tests, typecheck and build (sdlc, Verify)." \
    "Run \`bash .claude/skills/sdlc/scripts/gate.sh --no-e2e\` (or \`npm run verify\`) on this code, then commit."
fi

# push
{ git diff --name-only origin/main...HEAD 2>/dev/null || git diff --name-only main...HEAD 2>/dev/null; } | grep -qE "$CODE_PATTERN" || exit 0
[ -x node_modules/.bin/vitest ] ||
  note "node_modules is missing, so check-before-pr could not pass before this push. Say so in your report (sdlc, Gate)."
[ "$(recorded check-passed)" = "$(git rev-parse 'HEAD^{tree}')" ] && exit 0
deny "Blocked: check-before-pr has not passed on what you push (sdlc: the Gate comes before the push)." \
  "Commit everything, run \`bash .claude/skills/check-before-pr/scripts/check.sh\`, answer its judgment questions, then push."
