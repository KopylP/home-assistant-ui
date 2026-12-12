---
name: ha-add-room-dashboard
description: Use when adding a new room or dashboard to the Home Assistant UI, composing existing components into a view, or registering another dashboard for build and deploy.
---

# Add a room dashboard

A dashboard is a composition of components in `dashboards/<room>.ts` exporting a `DashboardConfig` (`views` plus `button_card_templates`).

## Steps

0. `scripts/new.sh <kebab-room> <url_path>` scaffolds `dashboards/<room>.ts` and its test and prints the registration steps; `scripts/verify.sh` runs the full gate.
1. Write `dashboards/<room>.test.ts` first. Compare card order, entity, name and tap action of the built view against a snapshot of the live dashboard in `fixtures/live/` when the room already exists in HA, otherwise assert the intended list. Copy the `flatten` helper from `dashboards/bedroom.test.ts`.
2. Create `dashboards/<room>.ts` from components only. No hex colors, no JS strings, no style lists in this file (the bedroom test greps for hex).
3. Register it in `buildDashboards()` keyed by its HA `url_path`, and add it to `DASHBOARDS` in `scripts/dashboards.ts` (build key, HA `urlPath`, storage file; the default dashboard uses `urlPath: null`).
4. Run `npm test && npm run build`; the dashboard appears as `dist/dashboards/<url_path>.json`.
5. Same commit: the dashboard list in `README.md` and `.apm/instructions/dashboards.instructions.md` (`docs-sync-guard.sh` checks it), every entity it uses in `docker/ha-config/configuration.yaml` (`dashboards/sync.test.ts`), and a `Setup required` changelog entry to create it in HA (`write-changelog`).
6. Deploying is `ha-deploy`.

## Notes

- Each view sets `theme: 'nocturne-brass'`.
- The panel template `nocturne_panel` must be in `button_card_templates` when a card uses `template: 'nocturne_panel'`.
- A new dashboard that does not exist in HA yet must be created in HA first (Settings, Dashboards); deploy only saves its config.
