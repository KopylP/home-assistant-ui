---
name: ha-sync-review
description: Use when a change touches entity state, taps, the toggle store, triggers_update, group members, the NocturneUI bundle API, the list of dashboards, the entities a dashboard uses or the deploy, or when a card shows a stale, stuck, flickering or wrong state, renders empty after a deploy, or differs from the live HA.
---

# Sync review

The register is `docs/design/sync-pitfalls.md`: each pitfall that already happened here, its symptom, the rule and the check that catches it.

## For a change

1. List what the change touches: device state (S rows), the dashboards and the bundle (B rows), the repo, the live HA and the test HA (R rows).
2. For each row that applies, name its check and make sure the change keeps it meaningful: a new tapped entity goes through the toggle
   store, a new `NocturneUI` function exists before a card calls it (`dashboards/sync.test.ts`), a new entity is in the test HA, a new
   dashboard is in `scripts/dashboards.ts` only.
3. A new way to get out of step that no row describes: write its failing test or e2e scenario first, then add the row. This is the Improve phase.
4. A changed contract (a bundle function, a dashboard path, the theme name, an entity id): a `Contract changes` entry and, when browsers must
   reload, a hard refresh under `Setup required` (`write-changelog`).

## For a symptom

| Symptom | Start at |
|---|---|
| A tap flips back, or two cards of one device disagree | S1, S2 (rendering side effects, copied logic) |
| A tap stays on forever, or never shows «Немає відповіді» | S3 (timeout), the `stuck` e2e scenario |
| Wrong state after a wall switch, unavailable device or double tap | S4 to S6 |
| Bulbs missing or wrong on the chandelier | S8 (members, cache, fallback) |
| Cards empty after a deploy | B1, B2 (missing function, cached bundle): hard refresh, then `sync.test.ts` |
| The live HA differs from the repo | R1 (manual edit): `ha-pull-from-live` |
| e2e passes but a card shows «Недоступно» everywhere | R3 (entity missing in the test HA) |

Reproduce first (a unit test with an injected clock, or an e2e scenario), then fix, then make sure the row's check would have caught it.
