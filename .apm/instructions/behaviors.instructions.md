---
description: "Rules for the pure behavior modules"
applyTo: "behaviors/**"
---

# behaviors

Pure TypeScript with tests, shipped in the bundle. Add one with `ha-add-behavior`; the sync rules are in `docs/design/sync-pitfalls.md`.

- No globals: inject the clock, storage and scheduler (`StoreDeps`), so tests control time.
- `confirmed-toggle.ts` is the state machine (ADR-0004): a tap shows the target at once; the real state or the 6000 ms timeout ends pending; unavailable wins and ignores taps.
- `toggle-store.ts` holds one pending state per entity for the whole page; every card that toggles goes through it. Rendering never creates or extends pending state; only a tap and the scheduled refresh do.
- `views.ts` returns the HTML and style strings cards show, with Ukrainian labels for every state (unknown included), colors from `tokens/`.
- A new edge case (a double tap, an external flip, a failed call) gets a test with an injected clock, and a row in `sync-pitfalls.md` if it is a new way to get out of step.
