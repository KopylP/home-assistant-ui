#!/usr/bin/env bash
# Read-only: ssh reachable, HA_TOKEN set, websocket auth works, lovelace resources listed.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"

[[ -n "${HA_TOKEN:-}" ]] || { echo "HA_TOKEN is not set: create a long-lived access token (HA profile, Security) and export it" >&2; exit 2; }
ssh -o BatchMode=yes -o ConnectTimeout=5 "${HA_SSH_HOST:-root@homeassistant.local}" true && echo "ok   ssh"
npm run --silent ha-check
