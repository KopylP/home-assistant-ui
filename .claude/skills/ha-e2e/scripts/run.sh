#!/usr/bin/env bash
# Runs the e2e environment: build, Docker HA, runner. Prints a summary; the log goes to a temp file.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"

docker info > /dev/null 2>&1 || { echo "Docker is not running" >&2; exit 2; }
log="$(mktemp)"
if npm run e2e > "$log" 2>&1; then code=0; else code=$?; fi

grep -E "^runner-1 .*(\.png|browser problems|Error)" "$log" | sed 's/^runner-1 *| *//' | tail -15 || true
if [[ -s preview/out/e2e/problems.txt ]]; then echo "--- problems"; cat preview/out/e2e/problems.txt; fi
echo "exit $code, log: $log, screenshots: preview/out/e2e/"
exit "$code"
