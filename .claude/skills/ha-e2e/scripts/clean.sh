#!/usr/bin/env bash
# Removes the e2e containers and the test Home Assistant storage.
source "$(dirname "$0")/../../_shared/lib.sh"
npm run --silent e2e:down
