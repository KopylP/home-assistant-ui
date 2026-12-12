#!/usr/bin/env bash
# Usage: deploy.sh --go. Real deploy: needs HA_MANUAL_APPROVED=1 and HA_TOKEN. Runs the preflight first.
# Never run without the user's explicit go after they switched Claude Code to manual approval.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"

[[ "${1:-}" == "--go" ]] || { echo "usage: deploy.sh --go (see preflight.sh for the read-only part)" >&2; exit 2; }
require_approval
[[ -n "${HA_TOKEN:-}" ]] || { echo "HA_TOKEN is not set" >&2; exit 2; }

"$(dirname "$0")/preflight.sh"
log="$(mktemp)"
if npm run --silent deploy > "$log" 2>&1; then tail -3 "$log"; else echo "deploy failed, log: $log"; tail -15 "$log"; exit 1; fi
echo "next: hard-refresh the browser, check the cards, then run ha-pull-from-live/scripts/drift.sh"
