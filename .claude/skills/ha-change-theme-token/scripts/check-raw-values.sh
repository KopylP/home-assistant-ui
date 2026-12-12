#!/usr/bin/env bash
# Lists raw colors outside tokens/ (hex or rgba literals in components, behaviors, dashboards). Exit 1 if any.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"

hits="$(grep -rnE '#[0-9a-fA-F]{3,8}\b|rgba?\(\s*[0-9]' components behaviors dashboards --include='*.ts' | grep -v '\.test\.ts' || true)"

if [[ -n "$hits" ]]; then echo "$hits" | head -20; echo "raw colors found: move them into tokens/index.ts"; exit 1; fi
echo "ok   no raw colors outside tokens/"
