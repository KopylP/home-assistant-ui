#!/usr/bin/env bash
# Usage: rollback.sh <backup-version>. Restores /config/.storage/lovelace* from the deploy backup.
# Writes to HA: only when the user asks, with manual approval on and HA_MANUAL_APPROVED=1.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
require_approval
version="${1:-}"; [[ "$version" =~ ^[0-9]{14}$ ]] || { echo "usage: rollback.sh <14-digit backup version>" >&2; exit 2; }

ssh "${HA_SSH_HOST:-root@homeassistant.local}" "ls /config/.storage/backup-$version/ && cp /config/.storage/backup-$version/lovelace* /config/.storage/ && echo restored"
echo "restart is not needed for dashboards, but reload the browser; the theme and bundle files are not rolled back"
