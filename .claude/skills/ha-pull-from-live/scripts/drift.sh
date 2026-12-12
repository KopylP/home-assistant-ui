#!/usr/bin/env bash
# Usage: drift.sh [outdir]. Read-only. Builds, compares live vs build, and on drift saves both normalized
# configs into outdir (default: a temp dir) and prints a short diff.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
out="${1:-$(mktemp -d)}"; mkdir -p "$out"

run_logged "build" npm run build
npm run --silent pull-from-live | tee "$out/summary.txt"

# The managed dashboards come from scripts/dashboards.ts, the list the build and the deploy use.
npx --no-install tsx scripts/list-dashboards.ts | while read -r key storage; do
  grep -q "^$key: DRIFT" "$out/summary.txt" || continue
  # -n: ssh must not read the dashboard list from the loop's stdin.
  ssh -n "${HA_SSH_HOST:-root@homeassistant.local}" "cat /config/.storage/$storage" | python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin)["data"]["config"], indent=2, sort_keys=True, ensure_ascii=False))' > "$out/$key.live.json"
  python3 -c 'import json,sys; print(json.dumps(json.load(open(sys.argv[1])), indent=2, sort_keys=True, ensure_ascii=False))' "dist/dashboards/$key.json" > "$out/$key.built.json"
  diff -u "$out/$key.live.json" "$out/$key.built.json" > "$out/$key.diff.patch" || true
  echo "saved $out/$key.{live,built}.json and $key.diff.patch ($(wc -l < "$out/$key.diff.patch") diff lines)"
  cut -c1-200 "$out/$key.diff.patch" | head -30
done
