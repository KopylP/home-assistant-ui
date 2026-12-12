---
description: "Rules for the card components"
applyTo: "components/**"
---

# components

A component is a typed function returning a `CardConfig` (a `custom:button-card` or a native card). Add one with `ha-add-component`, after part 1 of `ha-design-review`; the bar is `docs/design/design-system.md`.

- Colors, radii and spacing come from `tokens/` (`const c = tokens.color`), never a raw value (`check-raw-values.sh`). Style lists are built with `entries()` from `panel.ts`.
- Logic goes through `window.NocturneUI.*` with `ui()` / `act()` from `js.ts`, which catch errors so a missing bundle renders empty. Never `window.__opt`, `localStorage`, `setTimeout` or other state in a card string (`dashboards/sync.test.ts`).
- `triggers_update` lists only the card's own entities; `'all'` only where members are dynamic (the chandelier).
- State shown after a tap comes from the toggle store; every row of the state table in the design system has an answer.
- Fields that are all `position: absolute` take no space: give the card a height measured from its content (clip probe), never a round guess.
- A transparent inner button-card gets `border-radius: 0`, or its `ha-card` corner cuts the first glyph.
- Controls are at least 44 × 44 px. A new component adds its row to the components table of the design system (`docs-sync-guard.sh`).
- Tests sit next to the code (`<name>.test.ts`); assert structure and that no behavior is copied in. They do not prove rendering: look at the e2e screenshots.
