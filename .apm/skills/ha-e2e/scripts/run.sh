#!/usr/bin/env bash
# Runs the e2e environment: build, a test Home Assistant, the runner. In Docker when it is running (`npm run e2e`);
# otherwise, or with E2E_NATIVE=1 (the HA image cannot be pulled), natively with native.sh. Prints a summary; the log
# goes to a temp file. The last line, `exit <code>, log: ...`, is what verification-recorder.sh reads.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"

log="$(mktemp)"
if [[ "${E2E_NATIVE:-0}" != 1 ]] && docker info > /dev/null 2>&1; then
  mode=docker; npm run e2e > "$log" 2>&1 && code=0 || code=$?
else
  mode=native; bash "$(dirname "$0")/native.sh" > "$log" 2>&1 && code=0 || code=$?
fi

sed 's/^runner-1 *| *//' "$log" | grep -E "(\.png|browser problems|Error|started Home Assistant)" | tail -16 || true
if [[ -s preview/out/e2e/problems.txt ]]; then echo "--- problems"; cat preview/out/e2e/problems.txt; echo; fi
echo "mode: $mode"
echo "exit $code, log: $log, screenshots: preview/out/e2e/"
exit "$code"
