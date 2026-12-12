#!/usr/bin/env bash
# Usage: gate.sh [--no-e2e]. The verification gate: tests, typecheck, build, raw colors, then the e2e check in Docker.
# Prints a summary; long output goes to temp logs. Exit 0 only when everything is green.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"

run_logged "npm test" npm test
run_logged "typecheck" npm run typecheck
run_logged "build" npm run build
run_logged "raw colors" bash .claude/skills/ha-change-theme-token/scripts/check-raw-values.sh

if [[ "${1:-}" == "--no-e2e" ]]; then
  echo "skip e2e (--no-e2e): say why in the report"
  exit 0
fi

"$(dirname "$0")/../../ha-e2e/scripts/run.sh"
