#!/usr/bin/env bash
# Usage: probe.sh "<exact text>" [width]   (run run.sh first so the test HA holds the current build)
# Uses the Docker test HA when Docker is running, otherwise the one native.sh left running (or E2E_NATIVE=1).
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
set +e
if [[ "${E2E_NATIVE:-0}" != 1 ]] && docker info > /dev/null 2>&1; then
  docker compose -f docker/docker-compose.yml up -d ha > /dev/null 2>&1
  docker compose -f docker/docker-compose.yml run --rm -e PROBE_DEBUG runner npx tsx scripts/e2e/probe.ts "$@"
else
  if [[ -z "${PW_CHROMIUM:-}" && -x /opt/pw-browsers/chromium ]]; then export PW_CHROMIUM=/opt/pw-browsers/chromium; fi
  HA_URL=http://127.0.0.1:18123 npx tsx scripts/e2e/probe.ts "$@"
fi
