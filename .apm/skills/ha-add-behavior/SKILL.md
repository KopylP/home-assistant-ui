---
name: ha-add-behavior
description: Use when a card needs logic that today would be a JavaScript string inside button-card YAML, such as optimistic toggles, confirm-after-state-change, group state, fade animations, or label formatting.
---

# Add a behavior

Behavior lives in `behaviors/` as pure TypeScript with tests, is wired in `bundle/runtime.ts`, and is called from cards as `window.NocturneUI.<fn>(...)`. Read `docs/design/sync-pitfalls.md` first and run `ha-sync-review` for the change: the `NocturneUI` names are a contract with the dashboards stored in HA (renaming one is a `Contract changes` changelog entry).

## Steps

0. `scripts/new.sh <kebab-name>` scaffolds `behaviors/<name>.ts` and a red test; `scripts/verify.sh [behaviors/<name>]` runs the full gate.
1. Write the pure core and its test in `behaviors/`. Inject the clock and anything environmental (storage, scheduler) instead of reading globals. Run it and watch it fail.
2. If it is a view (HTML or style string from hass state), put it in `behaviors/views.ts` and test it with a fake hass as in `behaviors/views.test.ts`.
3. Expose it in `createRuntime()` in `bundle/runtime.ts`. Cards that re-render after a change must be registered (`register(card)`) so `refreshAll()` reaches them.
4. Call it from a component through `ui()` from `components/js.ts`.
5. `npm test` (including `bundle/smoke.test.ts`) and `npm run typecheck`.

## The confirmed-toggle pattern

A switch toggles in the UI at once and the physical device confirms later. Use `createToggleStore` in `behaviors/toggle-store.ts` on top of `behaviors/confirmed-toggle.ts`:

- `tap` or `pend` sets a pending target; `resolveDisplay` shows the target while pending.
- Confirmation (real state equals target) or the 6000 ms timeout ends pending; after the timeout the real state is shown.
- An unavailable entity ignores taps and shows unavailable.
- Rendering never mutates state; transitions happen on tap and on the scheduled refresh.

Never copy this logic into a card string. Use `toggle`, `display` and `fade` from the store.
