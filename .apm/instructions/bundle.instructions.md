---
description: "Rules for the browser bundle that exposes window.NocturneUI"
applyTo: "bundle/**"
---

# bundle

`entry.ts` sets `window.NocturneUI = createRuntime(...)` (`runtime.ts`), an IIFE built to `dist/www/nocturne-ui.js` (ADR-0003).

- The names and arguments `createRuntime` returns are a contract with the dashboards stored in HA and the bundle a browser cached: a rename or a changed signature is a breaking `Contract changes` changelog entry with a hard refresh under `Setup required`. `dashboards/sync.test.ts` checks every call a dashboard makes exists.
- A function that changes what a card shows registers the card (`register(card)`) so `refreshAll()` reaches it.
- `smoke.test.ts` runs every template of every managed dashboard, with and without the bundle; keep it green.
