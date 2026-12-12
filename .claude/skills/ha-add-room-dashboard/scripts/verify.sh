#!/usr/bin/env bash
# Thin wrapper: full gate (tests, typecheck, build); optional vitest path filter first.
exec "$(dirname "$0")/../../sdlc/scripts/verify.sh" "$@"
