---
name: ha-add-component
description: Use when adding a new Home Assistant card or tile to the dashboard library, such as a new room tile, sensor tile, or button-card variant, or when copying styles between cards tempts you.
---

# Add a component

Read `docs/design/design-system.md` first and run part 1 of `ha-design-review` (purpose, states, tokens, targets, text) before the code.

A component is a typed function in `components/` returning a `CardConfig` (a `custom:button-card` or native card). Dashboards only compose components; they hold no styles and no JS.

## Steps

0. `scripts/new.sh <kebab-name>` scaffolds `components/<name>.test.ts` and a throwing `components/<name>.ts`, and confirms the test is red. `scripts/verify.sh [components/<name>]` runs that test, then tests, typecheck and build.
1. Write `components/<name>.test.ts` first (the scaffold gives a start). Assert the structure (entity, name, tap/hold action, `triggers_update` limited to the card's own entities) and that no behavior is copied into the card (`window.__opt`, `localStorage`, `setTimeout` must not appear). Model it on `components/switch-tile.test.ts` and `components/cards.test.ts`. Run `npx vitest run components` and watch it fail.
2. Create `components/<name>.ts`. Props are a typed object. Colors, radii and spacing come from `tokens/index.ts` (add a token there if one is missing, see `ha-change-theme-token`). Build style lists with `entries()` from `components/panel.ts`.
3. Runtime logic goes through `window.NocturneUI.*` via `ui()` / `js()` from `components/js.ts`. If the logic does not exist yet, use `ha-add-behavior` first.
4. Custom artwork goes in `assets/icons/` (see `ha-add-icon`).
5. Add its row to the components table in `docs/design/design-system.md` (`docs-sync-guard.sh` checks it). Every entity it uses must exist in `docker/ha-config/configuration.yaml` (`dashboards/sync.test.ts`).
6. Use the component in a dashboard under `dashboards/`, then run `npm test` (the parity and `bundle/smoke.test.ts` tests evaluate every `[[[ ]]]` template against a fake hass) and `npm run typecheck`.

## Rules

- Fields placed with `position: absolute` take no space: give the card a height measured from its content (the clip probe reports it), and never a round guess.
- Every nested `button-card` has its own `ha-card` with a rounded corner and `overflow: hidden`. Give transparent inner cards `border-radius: 0` or the corner cuts the first glyph of text placed at the edge.
- After adding or changing a card, view it on the phone screenshot at 3x and run the clip probe on its texts (`ha-e2e`).
- `triggers_update` lists only the card's own entities, never a shared list copied from another card.
- State shown after a tap comes from the toggle store, not from per-card variables.
- Native cards (`tile`, `grid`, `light-brightness`) are passed through as plain config objects.
