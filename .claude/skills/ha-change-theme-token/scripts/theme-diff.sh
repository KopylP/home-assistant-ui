#!/usr/bin/env bash
# Builds and shows how dist/themes/nocturne-brass.yaml differs from the live fixture, ignoring YAML quoting.
# A diff is expected only when the live theme is meant to change.
source "$(dirname "$0")/../../_shared/lib.sh"

run_logged "build" npm run build
# The live file still carries the old theme name (spalnia-dark); compare as if it were renamed.
strip() { tr -d '"' < "$1" | sed 's/spalnia-dark/nocturne-brass/'; }

if diff -u <(strip fixtures/live/themes/spalnia-dark.yaml) <(strip dist/themes/nocturne-brass.yaml) > /dev/null; then
  echo "ok   theme equals the live fixture"
else
  diff -u <(strip fixtures/live/themes/spalnia-dark.yaml) <(strip dist/themes/nocturne-brass.yaml) | head -40
fi
