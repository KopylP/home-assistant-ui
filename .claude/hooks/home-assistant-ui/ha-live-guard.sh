#!/usr/bin/env bash
# PreToolUse (Bash): the live Home Assistant is touched only with the owner's approval (root AGENTS.md, ha-deploy, ADR-0005).
#   deny: reading or copying secrets.yaml from the HA host
#   ask:  a deploy or rollback (`npm run deploy` without --dry-run, deploy.sh --go, rollback.sh, HA_MANUAL_APPROVED=1), an ssh
#         command that can write, an interactive ssh, a websocket over nc, scp/rsync to the host, curl to its API
#   allow: read-only ssh (cat, ls, grep, ...), the dry run, the drift check, ha-check
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
case "$command" in *homeassistant*|*HA_SSH_HOST*|*deploy*|*rollback*|*HA_MANUAL_APPROVED*) ;; *) exit 0 ;; esac

approval="The owner approves writes to the live Home Assistant only after switching Claude Code to manual approval (ha-deploy)."
words="$(simple_commands "$command")"
unquoted="$(printf '%s\n' "$command" | awk -f "$HOOKS_DIR/lib/blank-quotes.awk")"

case "$unquoted" in *HA_MANUAL_APPROVED=1*) ask "This command runs with HA_MANUAL_APPROVED=1 and can write to the live Home Assistant. $approval" ;; esac
if printf '%s\n' "$words" | grep -qE '(^|/)rollback\.sh( |$)'; then
  ask "A rollback overwrites the live dashboards and automations.yaml from a backup. $approval"
fi
if printf '%s\n' "$words" | grep -qE '(^|/)deploy\.sh( .*)? --go( |$)' ||
  printf '%s\n' "$words" | grep -E '^npm run( --silent| -s)? deploy( |$)|(^|/)scripts/deploy\.ts( |$)' | grep -qv -- '--dry-run'; then
  ask "A real deploy writes the bundle, the theme, the dashboards and the repo's automations to the live Home Assistant. $approval"
fi

result="$(python3 "$HOOKS_DIR/lib/ha-remote.py" "$command" 2>/dev/null || echo allow)"
case "$result" in
  deny\ *) deny "Blocked: ${result#deny }" ;;
  ask\ *) ask "${result#ask }. Reading over ssh is fine without asking. $approval" ;;
esac
exit 0
