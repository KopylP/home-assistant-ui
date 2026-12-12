# Check rendering in a throwaway Home Assistant

- Status: Accepted
- Date: 2026-11-21
- Deciders: owner

## Context

Unit tests check card configs, not what the browser draws. A fake-`hass` preview misses nested native cards. Three fixes in a row
(2026-12, the disco header: zero height, clipped first glyph, clipped subtitle) passed every test and were caught only by eye.

## Decision

`docker/` runs the official Home Assistant image with template entities driven by `input_boolean`s, and a Playwright runner that
deploys `dist/` through the real websocket code and screenshots the dashboards at phone, tablet and desktop widths in several scenarios.
Missing texts and console errors fail it; clipping is checked with the clip probe and by looking at the phone screenshot zoomed 3x.

## Options considered

- **Fake-`hass` preview only**: fast, but wrong for nested cards.
- **Testing against the live HA**: real, but touches the owner's home and needs approval for every run.
- **Throwaway HA in Docker**: real rendering, fake data, no risk. Chosen.

## Consequences

Every entity a dashboard uses must exist in `docker/ha-config/configuration.yaml` (`dashboards/sync.test.ts` checks it). The e2e run
needs Docker; where it cannot run, the report says so. A pass is not a visual review: the `ha-design-review` skill is.

## Updates
