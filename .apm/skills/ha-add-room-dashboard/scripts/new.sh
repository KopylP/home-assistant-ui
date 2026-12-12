#!/usr/bin/env bash
# Usage: new.sh <kebab-room> <url_path>. Scaffolds dashboards/<room>.ts and its test, prints the registration to add.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
room="${1:-}"; require_kebab "$room"
url_path="${2:-}"; [[ -n "$url_path" ]] || { echo "usage: new.sh <kebab-room> <url_path>" >&2; exit 2; }

write_template "dashboards/$room.test.ts" "$room" <<'T'
import { expect, test } from 'vitest'
import { __CAMEL__ } from './__NAME__'

test('the dashboard has one view with the dark theme', () => {
  expect(__CAMEL__.views).toHaveLength(1)
  expect(__CAMEL__.views[0]).toMatchObject({ theme: 'nocturne-brass' })
})
T

write_template "dashboards/$room.ts" "$room" <<'T'
import { PANEL_TEMPLATE, panelTemplate } from '../components/panel'
import type { DashboardConfig } from './types'

export const __CAMEL__: DashboardConfig = {
  views: [
    {
      title: '__NAME__',
      path: '__NAME__',
      icon: 'mdi:home',
      type: 'sections',
      max_columns: 1,
      theme: 'nocturne-brass',
      sections: [{ type: 'grid', cards: [] }],
    },
  ],
  button_card_templates: { [PANEL_TEMPLATE]: panelTemplate() },
}
T

cat <<MSG
next:
  1. add '$url_path': $(camel "$room") to the object returned by buildDashboards() in dashboards/bedroom.ts (import it)
  2. add '$url_path' to DASHBOARDS in scripts/dashboards.ts (urlPath, storage file lovelace.<id>)
  3. the dashboard must already exist in HA (Settings, Dashboards); deploy only saves its config
  4. compose components, then run verify.sh
MSG
