#!/usr/bin/env bash
# Usage: rollback.sh <backup-version>. Restores /config/.storage/lovelace* and /config/automations.yaml from the deploy backup.
# Writes to HA: only when the user asks, with manual approval on and HA_MANUAL_APPROVED=1.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
require_approval
version="${1:-}"; [[ "$version" =~ ^[0-9]{14}$ ]] || { echo "usage: rollback.sh <14-digit backup version>" >&2; exit 2; }

backup="/config/.storage/backup-$version"
ssh "${HA_SSH_HOST:-root@homeassistant.local}" "ls $backup/ && cp $backup/lovelace* /config/.storage/ && if [ -f $backup/automations.yaml ]; then cp $backup/automations.yaml /config/automations.yaml && echo 'restored automations.yaml'; fi && echo restored"
echo "reload the browser for the dashboards; if automations.yaml was restored, reload automations (Developer tools, YAML, Automations)"
echo "the theme and bundle files are not rolled back"
