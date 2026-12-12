# Synchronization pitfalls

**Audience:** whoever changes how a card reads or changes state, the bundle, the deploy or the list of dashboards. The `ha-sync-review`
skill walks a change through this page; `orient-guard.sh` asks you to read it before editing `behaviors/`, `bundle/` or the deploy scripts.

Many things here must agree with each other: what the owner tapped and what the device reports, every card that shows one entity,
the dashboards stored in HA and the bundle a browser cached, the repo and the live HA, the build and the test HA. Each pitfall below
happened in this repo or its live predecessor, or was found in review. Each names the check that catches it now; a new pitfall adds a
row and, first, its check.

## Device state and the UI

| # | Pitfall | Symptom | Rule | Check |
|---|---|---|---|---|
| S1 | State changed as a side effect of rendering (the live `_optimistic` flag cleared in `custom_fields`) | A tap flips back at random, depending on when the card re-renders | Rendering never creates or extends pending state; it may only drop an entry the real state confirmed. Taps and the scheduled refresh drive the rest (ADR-0004) | `behaviors/toggle-store.test.ts`, `behaviors/confirmed-toggle.test.ts` |
| S2 | Toggle logic copied into a card (`window.__opt`, its own `setTimeout`, `localStorage`), or a card that calls the service itself (the media tile and the disco switch did, until 2026-12) | Two cards of one entity disagree; one times out, the other does not; a tap shows nothing until HA answers | One store per page; cards call `NocturneUI.toggle` / `display` / `switchOn` | `dashboards/sync.test.ts` (no card state logic), `components/cards.test.ts` |
| S3 | A device that never answers | The UI shows the tapped state forever | Pending ends after 6000 ms; then the real state and «Немає відповіді» | `confirmed-toggle.test.ts` (timeout), e2e scenario `stuck` |
| S4 | The entity goes unavailable while a tap is pending | The card shows the stale target | Unavailable wins over pending; taps on it are ignored | `confirmed-toggle.test.ts`, e2e scenario `unavailable` |
| S5 | A wall switch flips the device while a tap is pending | After the timeout the card still shows the target | After confirm or timeout only the real state counts | `confirmed-toggle.test.ts` (external flip), `toggle-store.test.ts` |
| S6 | Two quick taps | A lost tap, or a final state that differs from the last tap | The second tap reverses the target; both service calls go out | `toggle-store.test.ts` (two taps) |
| S7 | The service call fails | The card keeps the pending target until the timeout without a refresh | A rejected call refreshes the cards | `toggle-store.test.ts` (rejected service call) |
| S8 | A group's members are unknown (the group is offline) | Bulbs disappear or point at the wrong lights | Live members, then the cached list, then the fallback; never an empty list | `behaviors/chandelier-members.test.ts`, `bundle/runtime.test.ts` |
| S9 | `triggers_update` copied from another card | The card re-renders on unrelated changes, or misses its own | List only the card's own entities; `'all'` only where members are dynamic (the chandelier) | `components/switch-tile.test.ts`, the scaffold of `ha-add-component`, review |
| S10 | An entity whose "on" is not `on` (a media player is `playing`, `paused`, `idle`, `buffering`; off is `off` or `standby`) | A tap on a playing player never confirms: pending runs to the timeout and «Немає відповіді» | The store maps each domain's states to on/off before comparing (`realStateOf`) | `behaviors/toggle-store.test.ts` (media players) |

## The dashboards and the bundle

| # | Pitfall | Symptom | Rule | Check |
|---|---|---|---|---|
| B1 | A card calls a `NocturneUI` function the bundle does not export (renamed, removed, typo) | The card renders empty; no test failed, because templates catch errors | Every call in a managed dashboard exists in `createRuntime` | `dashboards/sync.test.ts` |
| B2 | A browser keeps the old bundle after a deploy | New cards render empty until a hard refresh | Deploy bumps the resource `?v=`; a renamed or changed function is a `Contract changes` entry with "hard refresh" under `Setup required` | `scripts/deploy.test.ts`, `write-changelog` |
| B3 | The bundle failed to load | A whole dashboard throws | Templates go through `ui()` / `act()` and fall back to an empty value | `bundle/smoke.test.ts` (every managed dashboard, with and without the bundle) |
| B4 | Dashboards saved before their bundle is live | Cards call functions the old bundle lacks | The bundle and its resource version go first (`planDeploy`) | `scripts/deploy.test.ts` (resource before dashboards) |

## The repo, the live HA and the test HA

| # | Pitfall | Symptom | Rule | Check |
|---|---|---|---|---|
| R1 | A manual edit in the HA UI | The next deploy silently overwrites it | Run the drift check before a deploy and port wanted edits into the repo first (ADR-0005) | `ha-pull-from-live`, `ha-deploy` preflight |
| R2 | A list kept "in step" by hand (the drift script had its own copy of the dashboard list) | A new dashboard is built and deployed but never drift-checked | One list, `scripts/dashboards.ts`; scripts read it (`scripts/list-dashboards.ts`) | `dashboards/sync.test.ts` (build list equals deploy list) |
| R3 | A dashboard uses an entity the test HA does not define | The e2e run shows it unavailable in every scenario and still passes | Add the entity to `docker/ha-config/configuration.yaml`, driven by an `input_boolean` | `dashboards/sync.test.ts` (entities exist in the test HA) |
| R4 | A deployed artifact is renamed (theme `spalnia-dark`, bundle `spalnia-ui.js`) | A dead resource or theme stays in HA | Reuse or remove the old entry in the deploy; record a `Contract changes` entry with the migration | `scripts/deploy.ts` (old resource reused), `write-changelog` |
| R5 | The live snapshot in `fixtures/live/` is older than the live HA | Parity tests pass against an outdated oracle | Refresh it after a deliberate live change (`ha-pull-from-live` step 4); it stays git-ignored | parity tests in `dashboards/bedroom.test.ts`, `theme/build-theme.test.ts` |
| R6 | Deploying a tree that did not pass e2e | What is live was never rendered anywhere | A deploy needs a passing e2e run on exactly that tree | `verification-guard.sh` |
| R7 | The e2e check taps before Home Assistant's one-time reload of a freshly opened page (2026.2 and later) | The pending tap is wiped; the timeout hint never shows and the run fails for no product reason | A check that depends on page memory first waits for the page to settle | `scripts/e2e/settle.ts` in `run.ts` and `probe.ts` |
| R8 | A repo automation (`nocturne_*`) edited in HA's automation editor, or a deploy script that touches any other automation | The next deploy overwrites the owner's edit, or deletes an automation the repo does not own | The repo owns only prefixed ids; port a live edit before deploying (ADR-0010) | `scripts/automation-sync.test.ts` (never another id), `npm run pull-from-live` |
| R9 | An automation calls a service HA does not have (a typo, an integration the test HA lacks) | HA's config API accepts it (it checks only the schema); it fails silently when it fires | Every called service exists in the test HA, which carries stand-ins like its entities | e2e run (`[automations]`), `scripts/automation-sync.test.ts` (`unknownServices`) |

## Known gaps

- The drift check compares the live HA with the new build, so your own change also shows as drift. Read the diff: anything you did
  not change is a manual edit (R1).
- The `unavailable` and `stuck` e2e scenarios do not set every `input_boolean`; a state left by the scenario before can leak in.
