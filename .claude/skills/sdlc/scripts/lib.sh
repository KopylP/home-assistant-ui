#!/usr/bin/env bash
# Shared helpers for the skill scripts (it lives in sdlc because APM deploys only skill folders). Source it:
# `source "$(dirname "$0")/../../sdlc/scripts/lib.sh"`.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && git rev-parse --show-toplevel)"
cd "$ROOT"

# Local secrets (HA_TOKEN) live in the git-ignored .env.
if [[ -f .env ]]; then set -a; source .env; set +a; fi

# Long output never goes to the console: it lands in a temp log, and only a summary is printed.
run_logged() {
  local label="$1"; shift
  local log; log="$(mktemp)"
  if "$@" > "$log" 2>&1; then
    echo "ok   $label"
  else
    local code=$?
    echo "FAIL $label (exit $code), log: $log"
    grep -E "FAIL|×|error|Error" "$log" | head -15 || true
    return "$code"
  fi
}

# kebab-case -> camelCase, e.g. printer-tile -> printerTile
camel() { echo "$1" | awk -F- '{ out=$1; for (i=2;i<=NF;i++) out=out toupper(substr($i,1,1)) substr($i,2); print out }'; }

require_kebab() { [[ "${1:-}" =~ ^[a-z][a-z0-9]*(-[a-z0-9]+)*$ ]] || { echo "usage: name must be kebab-case, got '${1:-}'" >&2; exit 2; }; }

refuse_if_exists() { [[ ! -e "$1" ]] || { echo "refusing to overwrite $1" >&2; exit 1; }; }

# Writes a heredoc template read from stdin to $1, replacing __NAME__ and __CAMEL__.
write_template() {
  local target="$1" name="$2"
  refuse_if_exists "$target"
  sed "s/__NAME__/$name/g; s/__CAMEL__/$(camel "$name")/g" > "$target"
  echo "created $target"
}

# Writes to HA are allowed only after manual approval was switched on and confirmed.
require_approval() {
  [[ "${HA_MANUAL_APPROVED:-}" == "1" ]] || { echo "Refusing to touch Home Assistant: switch Claude Code to manual approval and set HA_MANUAL_APPROVED=1" >&2; exit 3; }
}
