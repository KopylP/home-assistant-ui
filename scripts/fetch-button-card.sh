#!/usr/bin/env bash
# Downloads the pinned public button-card release into preview/vendor (git-ignored). Used by the e2e
# environment and the local preview; it needs nothing from the live Home Assistant.
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="v7.0.1" # keep in step with the resource version in HA
target="preview/vendor/button-card.js"

if [[ -s "$target" ]]; then exit 0; fi

mkdir -p preview/vendor
curl -fsSL -o "$target" "https://github.com/custom-cards/button-card/releases/download/$VERSION/button-card.js"
echo "fetched button-card $VERSION"
