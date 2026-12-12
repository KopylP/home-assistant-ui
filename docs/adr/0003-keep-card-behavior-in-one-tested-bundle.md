# Keep card behavior in one tested bundle

- Status: Accepted
- Date: 2026-11-21
- Deciders: owner

## Context

button-card evaluates `[[[ ]]]` strings in the browser. The live cards copied logic into those strings: the chandelier member lookup
six times, an optimistic toggle in every switch card, each with its own timers and storage, so cards disagreed about state.
Recorded on 2026-12-12 from the 2026-11-21 spec.

## Decision

Behavior is pure TypeScript in `behaviors/`, tested with injected clock and storage, and shipped as one IIFE bundle
(`dist/www/nocturne-ui.js`) that sets `window.NocturneUI`. Card templates only call it through `ui()` / `act()` in `components/js.ts`,
which catch errors so a missing or stale bundle renders empty instead of throwing.

## Options considered

- **Logic in card strings**: no build step, but untestable and copied.
- **One global bundle**: tested once, shared state across cards; the stored dashboards now depend on the names the bundle exports. Chosen.

## Consequences

The `NocturneUI` function names are a contract between the dashboards stored in HA and the bundle a browser has cached:
renaming one breaks open pages until a hard refresh (a `Contract changes` changelog entry; `dashboards/sync.test.ts` checks
every call exists). Deploy bumps the resource `?v=` so browsers fetch the new bundle.

## Updates
