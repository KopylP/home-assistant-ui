#!/usr/bin/env bash
# Usage: probe.sh "<exact text>" [width]   (run `npm run e2e` first so the test HA holds the current build)
set -uo pipefail
cd "$(dirname "$0")/../../../.."
docker compose -f docker/docker-compose.yml up -d ha >/dev/null 2>&1
docker compose -f docker/docker-compose.yml run --rm -e PROBE_DEBUG runner npx tsx scripts/e2e/probe.ts "$@"
