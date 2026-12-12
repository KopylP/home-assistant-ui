#!/usr/bin/env bash
# Removes the e2e containers and the test Home Assistant storage.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
npm run --silent e2e:down
