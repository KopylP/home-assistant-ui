#!/usr/bin/env bash
# Read-only preflight for a deploy: full gate, the deploy plan, and the drift check.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"

run_logged "tests, typecheck, build" npm run verify
echo "--- deploy plan"
npm run --silent deploy -- --dry-run
echo "--- drift"
npm run --silent pull-from-live
