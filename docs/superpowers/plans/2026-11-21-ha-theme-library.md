# HA Theme and Component Library: Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the user's HA theme, the Bedroom dashboard, custom icons and shared card behavior into this repo as a typed, tested library that builds and deploys to HA.

**Architecture:** Design tokens generate the HA theme. Typed component functions emit `custom:button-card` configs; dashboards only compose components. Behavior is pure TypeScript, bundled into one browser file exposed as `window.SpalniaUI` and called from button-card `[[[ ]]]` strings. A deploy script pushes build output to HA over ssh.

**Tech Stack:** TypeScript, esbuild, Vitest, `yaml`, tsx, npm; button-card 7.0.1 (vendored copy stays in HA `www/`).

**Spec:** `docs/superpowers/specs/2026-11-21-ha-theme-library-design.md`

## Global Constraints

- HA host: `ssh root@homeassistant.local`. No direct write to HA unless the user switched Claude Code to manual approval and said so; tasks 1-9 never write to HA.
- Never copy `secrets.yaml`; no credentials in the repo; `.env` is gitignored.
- Raw color/size values live only in `tokens/`; components and dashboards reference tokens.
- Dashboards stay in storage mode; deploy via Lovelace WebSocket `lovelace/config/save`, using `SUPERVISOR_TOKEN` on the HA host; never restart HA; back up `.storage/lovelace.*` first.
- `custom_components/investlab` is out of scope.
- Rebuilt Bedroom dashboard matches the live one in card order, entities, names and actions.
- Theme name stays `spalnia-dark`; values: primary/accent `#f9d97f`, background `#0b0b0e`, card `#15151a`, radius `28px`, primary text `#f2f2f5`, secondary text `#8b8b96`, divider `#26262e`.
- Confirm timeout 6000 ms; fade animation 650 ms.
- Live snapshot used as fixtures: `fixtures/live/` (a read-only snapshot of the live HA config) (copied into the repo in Task 1 because the scratchpad can be cleared).

## Review Focus

- Switch reports `unavailable` while a tap is pending: UI must show unavailable, not a stale target.
- Real state flips externally (wall switch) while pending to the opposite target: pending must not mask the real state after timeout.
- Two taps within the confirm window: second tap reverses the target, only one final service call state is expected.
- `light.liustra_spalnia` has no `entity_id` attribute (group offline) and no cached members: fall back to the three known bulbs.
- Bundle failed to load or cached old: cards must not throw in HA render; deploy bumps the resource `?v=`.

---

### Task 1: Scaffold and fixtures

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `fixtures/live/` (copy of snapshot: `themes/`, `packages/`, `automations.yaml`, `lovelace.bedroom`, `lovelace.lovelace`), directories from the spec layout with `.gitkeep`
- Test: `scripts/smoke.test.ts`

**Interfaces:**
- Produces: npm scripts `build`, `test`, `typecheck`, `deploy`, `pull-from-live` (the last two wired in Task 8).

- [ ] **Step 1: `git init`; `.gitignore` covers `node_modules`, `dist`, `.env`, `.DS_Store`.**
- [ ] **Step 2: Write `scripts/smoke.test.ts` asserting `1 + 1 === 2`; run `npx vitest run`.** Expected: PASS once deps are installed.
- [ ] **Step 3: Install dev deps (typescript, vitest, esbuild, tsx, yaml); configure strict `tsconfig.json`, scripts in `package.json`.**
- [ ] **Step 4: Copy the snapshot into `fixtures/live/`; verify no `secrets` file is present.** Run: `ls fixtures/live; test ! -e fixtures/live/secrets.yaml && echo ok`. Expected: `ok`.
- [ ] **Step 5: Commit** `chore: scaffold project and live fixtures`.

### Task 2: Tokens and theme generator

**Files:**
- Create: `tokens/index.ts`, `theme/build-theme.ts`, `theme/build-theme.test.ts`

**Interfaces:**
- Produces: `tokens: Tokens` (colors, radius, spacing, motion); `buildTheme(t: Tokens): Record<string, string>` (HA theme variable map); `renderThemeYaml(name: string, vars: Record<string, string>): string`.

- [ ] **Step 1: Test `build-theme.test.ts`: parse `fixtures/live/themes/spalnia-dark.yaml` and assert `parse(renderThemeYaml('spalnia-dark', buildTheme(tokens)))` deep-equals it (all 15 variables).**
- [ ] **Step 2: Run `npx vitest run theme`.** Expected: FAIL (modules missing).
- [ ] **Step 3: Implement tokens and generator; each theme variable derives from a named token, no literals in `theme/`.**
- [ ] **Step 4: Run tests.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: tokens and generated spalnia-dark theme`.

### Task 3: `confirmedToggle` behavior

**Files:**
- Create: `behaviors/confirmed-toggle.ts`, `behaviors/confirmed-toggle.test.ts`

**Interfaces:**
- Produces:
  - `type RealState = 'on' | 'off' | 'unavailable' | 'unknown'`
  - `type ToggleState = { kind: 'idle' } | { kind: 'pending'; target: boolean; at: number }`
  - `const CONFIRM_TIMEOUT_MS = 6000`
  - `function tap(state: ToggleState, real: RealState, now: number): ToggleState`
  - `function observe(state: ToggleState, real: RealState, now: number): ToggleState`
  - `function resolveDisplay(state: ToggleState, real: RealState, now: number): { on: boolean; status: 'settled' | 'pending' | 'timed-out' | 'unavailable' }`

- [ ] **Step 1: Write failing tests (pure, no timers needed, `now` injected):** `tap from idle on real off -> pending target true`; `resolveDisplay pending shows on:true status pending`; `observe real on clears pending to idle`; `pending older than 6000 -> status timed-out, on = real`; `second tap while pending flips target and resets at`; `tap while unavailable stays idle`; `unavailable real while pending -> status unavailable, on false`; `external flip to off while pending target true, after timeout -> on false`.
- [ ] **Step 2: Run `npx vitest run behaviors/confirmed-toggle`.** Expected: FAIL.
- [ ] **Step 3: Implement as pure functions; `observe` clears pending when real matches target or the timeout elapsed.**
- [ ] **Step 4: Run tests.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: confirmed toggle state machine`.

### Task 4: Fade timing, chandelier members, browser bundle

**Files:**
- Create: `behaviors/fade.ts`, `behaviors/chandelier-members.ts`, `behaviors/*.test.ts`, `bundle/entry.ts`, `scripts/build.ts`

**Interfaces:**
- Consumes: Task 3 exports.
- Produces:
  - `fadeProgress(changedAt: number | undefined, now: number): { animating: boolean; delayMs: number }` (window 650 ms; `delayMs` is the elapsed time to use as negative animation-delay)
  - `resolveMembers(group: { entity_id?: string[] } | undefined, cached: string[] | null, fallback: string[]): string[]` (max 6, group wins, then cache, then fallback)
  - `dist/www/spalnia-ui.js` defining `window.SpalniaUI = { tap, observe, resolveDisplay, fadeProgress, resolveMembers, CONFIRM_TIMEOUT_MS }`

- [ ] **Step 1: Tests:** fade `undefined -> not animating`; `300 ms after change -> animating, delayMs 300`; `700 ms -> not animating`. Members: group present wins; group missing uses cache; both missing uses fallback; list longer than 6 is cut to 6.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement both modules; `bundle/entry.ts` assigns the namespace; `scripts/build.ts` runs esbuild to an IIFE at `dist/www/spalnia-ui.js`.**
- [ ] **Step 4: Run `npm test && npm run build && node -e "require('./dist/www/spalnia-ui.js')"` with a `globalThis.window = globalThis` shim in the test.** Expected: tests pass, `window.SpalniaUI.resolveDisplay` is a function (assert in `bundle/entry.test.ts`).
- [ ] **Step 5: Commit** `feat: fade, chandelier members and browser bundle`.

### Task 5: Assets and icon registry

**Files:**
- Create: `assets/icons/lamp.svg`, `assets/icons/chandelier.svg`, `assets/index.ts`, `assets/index.test.ts`

**Interfaces:**
- Produces: `type IconName = 'lamp' | 'chandelier'`; `renderIcon(name: IconName, state: { on: boolean; accent: string; off: string; dark: string; brass: string }): string` (inline SVG markup using token colors).

- [ ] **Step 1: Extract the two inline SVGs from `fixtures/live/lovelace.bedroom` (torchere `viewBox 0 0 100 140`, chandelier `viewBox 0 0 300 160`) into the `.svg` files with `{{accent}}`-style placeholders replacing colors.**
- [ ] **Step 2: Test: `renderIcon('lamp', {on:true,...})` contains the on color, no `{{`; `on:false` contains the off color; unknown names fail typecheck (`// @ts-expect-error`).**
- [ ] **Step 3: Implement the registry; svg files imported as text by esbuild loader and by Vitest (`?raw`).**
- [ ] **Step 4: Run tests.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: svg icon assets and registry`.

### Task 6: Components

**Files:**
- Create: `docs/bedroom-inventory.md`, `components/panel.ts`, `components/switch-tile.ts`, `components/chandelier.ts`, plus one file per further card kind found in the inventory, each with a `*.test.ts`, `components/types.ts`

**Interfaces:**
- Consumes: `tokens`, `renderIcon`, `window.SpalniaUI` names from Task 4.
- Produces: `type CardConfig = Record<string, unknown>`; `panelTemplate(): CardConfig` (button_card_templates entry named `spalnia_panel`); `switchTile(p: { entity: string; name: string; icon: IconName }): CardConfig`; `chandelier(p: { group: string; fallback: string[] }): CardConfig[]`.

- [ ] **Step 1: Write `docs/bedroom-inventory.md`: classify all 32 Bedroom cards by kind (switch with animated art, chandelier bulbs, media tile, printer sensor, numeric input, sliders, others) with entity and count per kind. Component list for the rest of this task comes from it.**
- [ ] **Step 2: Test `switchTile`: output has `type: 'custom:button-card'`, the given entity and name, `hold_action` more-info, `triggers_update` equal to `[entity]` only, `tap_action.javascript` and `label`/`custom_fields` strings contain `SpalniaUI.` calls and no copy of the confirm logic, and the card state key is derived from the entity.**
- [ ] **Step 3: Run `npx vitest run components`.** Expected: FAIL.
- [ ] **Step 4: Implement `panel`, `switchTile`, `chandelier` (state held on the card instance, e.g. `this._toggle`, advanced only on tap and on state-change evaluation, never inside art/glow rendering), then the remaining component kinds from the inventory, one test each.**
- [ ] **Step 5: Run tests.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: button-card components`.

### Task 7: Bedroom dashboard and parity

**Files:**
- Create: `dashboards/bedroom.ts`, `dashboards/bedroom.test.ts`, `dashboards/types.ts`

**Interfaces:**
- Consumes: Task 6 components.
- Produces: `bedroom: DashboardConfig` (one `sections` view titled `Спальня`, `button_card_templates: { spalnia_panel }`); `buildDashboards(): Record<string, DashboardConfig>` keyed by dashboard url_path (`bedroom-room`).

- [ ] **Step 1: Parity test: flatten cards of `fixtures/live/lovelace.bedroom` and of `bedroom` into tuples `[type, entity-or-null, name-or-null, tap_action.action]` in order and assert equal; assert no card config contains a raw hex color (all from tokens through the theme/template).**
- [ ] **Step 2: Run `npx vitest run dashboards`.** Expected: FAIL.
- [ ] **Step 3: Compose the dashboard from components; no styles or JS in this file.**
- [ ] **Step 4: Run tests.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: bedroom dashboard composed from components`.

### Task 8: Build outputs, deploy and pull-from-live scripts

**Files:**
- Modify: `scripts/build.ts` (also writes `dist/themes/spalnia-dark.yaml`, `dist/dashboards/bedroom-room.json`)
- Create: `scripts/deploy.ts`, `scripts/pull-from-live.ts`, `scripts/deploy.test.ts`

**Interfaces:**
- Produces: `planDeploy(distDir: string): DeployStep[]` (pure, lists backup, copies, theme reload, dashboard save, resource version bump); `npm run deploy -- --dry-run` prints the plan and touches nothing; without the flag it requires `HA_MANUAL_APPROVED=1`; `npm run pull-from-live` reads `.storage/lovelace.bedroom` over ssh and prints whether it differs from `dist/`.

- [ ] **Step 1: Test `planDeploy`: first step is backup of `.storage/lovelace.*`; theme step precedes `frontend.reload_themes`; resource URL carries a `?v=` different from the previous run; plan contains no restart step.**
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement; the executor runs each step over ssh and refuses without `HA_MANUAL_APPROVED=1`; dashboard save goes through the Supervisor core websocket on the host with `SUPERVISOR_TOKEN`.**
- [ ] **Step 4: Run `npm test && npm run build && npm run deploy -- --dry-run`.** Expected: tests pass; dry run lists the plan, no ssh call made.
- [ ] **Step 5: Commit** `feat: build outputs and deploy tooling`.

### Task 9: Project skills

**Files:**
- Create: `.claude/skills/<name>/SKILL.md` for `ha-add-component`, `ha-add-room-dashboard`, `ha-add-behavior`, `ha-add-icon`, `ha-change-theme-token`, `ha-deploy`, `ha-pull-from-live`

- [ ] **Step 1: Invoke superpowers:writing-skills and follow it for each skill (baseline-test the guidance against a real scenario in this repo, e.g. add a throwaway icon, before finalizing).**
- [ ] **Step 2: Each skill points at the concrete files and commands from Tasks 2-8, states the test to write first, and `ha-deploy` states the manual-approval requirement and backup.**
- [ ] **Step 3: Verify each `SKILL.md` has valid frontmatter (`name` equals directory, `description` starts with "Use when").** Run: `grep -L '^description: Use when' .claude/skills/*/SKILL.md`. Expected: no output.
- [ ] **Step 4: Commit** `docs: project skills`.

### Task 10: CLAUDE.md and README

**Files:**
- Create: `CLAUDE.md` (via `/init`), `README.md`

- [ ] **Step 1: Run `/init` now that the scaffold exists; ensure CLAUDE.md records layout, commands, the manual-approval rule for HA, the token rule, and links to the skills.**
- [ ] **Step 2: Write a short `README.md` (build, test, deploy dry run).**
- [ ] **Step 3: Run `npm run typecheck && npm test && npm run build`.** Expected: all pass.
- [ ] **Step 4: Commit** `docs: CLAUDE.md and README`.

### Task 11: Review

- [ ] **Step 1: Launch one fresh review agent on the whole repo against the spec and this plan; it writes its report to a temp file and answers with the path and a one-line summary.**
- [ ] **Step 2: Read the report from the file, fix confirmed findings, re-run `npm run typecheck && npm test`.**
- [ ] **Step 3: Report to the user; live deploy is a separate step after they switch to manual approval.**

---

## Deviations from this plan (after review)

- `window.SpalniaUI` exposes view-level functions (`switchLabel`, `lampArt`, `bulb`, `members`, `toggle`, …) instead of `{ tap, observe, resolveDisplay, … }`; the pure state machine stays in `behaviors/` and is used by `toggle-store.ts`.
- `chandelier({ group })` takes no `fallback`: the three-bulb fallback list lives in `bundle/entry.ts`.
- `docs/bedroom-inventory.md` was not written; `fixtures/live/` plus `dashboards/bedroom.test.ts` serve as the inventory.
- Every template is wrapped by `ui()` / `guard()` / `act()` (`components/js.ts`) so a missing or stale bundle never throws in HA.
- Deploy order is resource version first, then dashboards, then theme; failed HA calls abort the deploy.
- Open: whether button-card re-renders on `card._config = {...}` (verify on the live HA by tapping a switch that never confirms); chandelier bulbs 0-2 use fixed positions and 3-5 a computed arc.
- Renamed after the plan: the theme `spalnia-dark` is now `nocturne-brass` (a general HA theme, not a bedroom one), the bundle `spalnia-ui.js` / `window.SpalniaUI` is `nocturne-ui.js` / `window.NocturneUI`, and the card template `spalnia_panel` is `nocturne_panel`. Device entity ids such as `light.liustra_spalnia` are real HA entities and keep their names. `fixtures/live/` is untouched, so it still shows the old names.
- The deploy reuses the old `spalnia-ui.js` resource entry for the new bundle. The old files `/config/www/spalnia-ui.js` and `/config/themes/spalnia-dark.yaml` stay on the HA until someone removes them by hand.
