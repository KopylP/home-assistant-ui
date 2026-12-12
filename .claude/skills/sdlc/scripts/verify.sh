#!/usr/bin/env bash
# Usage: verify.sh [vitest-path-filter]. With a filter it runs only that test first (fast red/green loop),
# then always the full gate: tests, typecheck, build.
source "$(dirname "$0")/lib.sh"

if [[ -n "${1:-}" ]]; then run_logged "vitest $1" npx vitest run "$1"; fi
run_logged "npm test" npm test
run_logged "typecheck" npm run typecheck
run_logged "build" npm run build
