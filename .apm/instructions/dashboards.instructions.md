---
description: "Rules for the dashboards"
applyTo: "dashboards/**"
---

# dashboards

A dashboard composes components and nothing else: no hex colors, no JS strings, no style lists (`ha-add-room-dashboard`).

- The managed dashboards are listed once, in `scripts/dashboards.ts` (`bedroom-room` and the default Overview `lovelace`); `buildDashboards()` must name the same ones (`sync.test.ts`).
- The Overview has the tabs «Спальня» and «Робоча кімната» without icons, so they show text. The work room view is the live one kept as `workroom.live.json`, not componentized.
- Views are `sections` with `max_columns: 3` and `theme: 'nocturne-brass'`.
- Every entity a dashboard uses exists in `docker/ha-config/configuration.yaml` (`sync.test.ts`), or the e2e run proves nothing.
- Parity tests compare with `fixtures/live/` when it exists (git-ignored, never committed); bulbs 3-5 deliberately use the optimistic tap like bulbs 0-2.
