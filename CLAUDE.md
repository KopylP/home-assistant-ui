# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

The user's Home Assistant UI as code: the `nocturne-brass` theme, dashboards, custom `custom:button-card` components, icons and shared card behavior. It builds to files that are pushed to a live HA (`ssh root@homeassistant.local`). The `custom_components/investlab` integration on that HA belongs to another repo and is out of scope. Specs and plans are in `docs/superpowers/`.

## Commands

- `npm test` runs Vitest; one file: `npx vitest run behaviors/confirmed-toggle`; one test: `npx vitest run -t "pend sets"`
- `npm run typecheck` (strict tsc), `npm run build` (writes `dist/`)
- `npm run deploy -- --dry-run` prints the deploy plan and touches nothing
- `npm run pull-from-live` read-only drift check against the live dashboards
- `bash .claude/skills/sdlc/scripts/gate.sh [--no-e2e]` the verification gate; `bash .claude/skills/check-before-pr/scripts/check.sh` before a push
- `npx tsx scripts/changelog.ts validate` checks `CHANGELOG.md`

## Architecture

Three build outputs come from one set of sources:

- `dist/themes/nocturne-brass.yaml`: `tokens/index.ts` is the only place raw colors, radii and spacing live; `theme/build-theme.ts` maps them to HA theme variables.
- `dist/dashboards/<url_path>.json`: `dashboards/*.ts` only compose functions from `components/`. A component returns a `button-card` config; styles come from tokens through `entries()` in `components/panel.ts`.
- `dist/www/nocturne-ui.js`: an IIFE bundle (`bundle/entry.ts`) that sets `window.NocturneUI = createRuntime(...)` (`bundle/runtime.ts`). Cards never contain logic; their `[[[ ]]]` strings call `window.NocturneUI.*` through `ui()` / `js()` in `components/js.ts`. button-card itself is the renderer and stays vendored in HA's `www/`.

Behavior is pure TypeScript in `behaviors/`:

- `confirmed-toggle.ts` is the state machine for "UI flips at once, the device confirms later" (6000 ms timeout); `toggle-store.ts` holds per-entity pending state and is shared by the torchere and the chandelier bulbs. Rendering must never mutate toggle state; only taps and the scheduled refresh do.
- `views.ts` produces the HTML/style strings cards display; `bundle/runtime.ts` registers cards so they are re-rendered after a toggle.

Assets: SVG sources in `assets/icons/` with `{{placeholder}}` colors, rendered by `renderIcon` in `assets/index.ts`. SVGs are imported as text: esbuild uses the `text` loader and `vitest.config.ts` has a plugin. Plain node cannot import them, which is why `scripts/build.ts` bundles `scripts/artifacts.ts` with esbuild before running it.

## Things that are easy to get wrong

- `fixtures/live/` is an optional, git-ignored local snapshot of the real HA config (it holds personal device data and must never be committed). The parity tests in `dashboards/bedroom.test.ts` and `theme/build-theme.test.ts` use it as an oracle when it exists and skip otherwise (bulbs 3-5 are an intentional deviation: they use the optimistic tap like bulbs 0-2).
- `bundle/smoke.test.ts` evaluates every `[[[ ]]]` template of the built dashboard against a fake hass; keep it green when adding cards.
- HA is touched only after the user switches Claude Code to manual approval and says so. A real deploy also requires `HA_MANUAL_APPROVED=1`. Never copy `secrets.yaml` from HA. Reading over ssh is fine.
- The deploy path talks to the Core websocket over `ssh … 'nc homeassistant 8123'` (the HA ssh server forbids port forwarding) with a long-lived token `HA_TOKEN` from the git-ignored `.env`; the ssh add-on's `SUPERVISOR_TOKEN` has no Core access. It has completed real deploys (each leaves a backup in `/config/.storage/backup-<stamp>`).
- Two dashboards are managed (`scripts/dashboards.ts`): `bedroom-room` and the default Overview `lovelace` (tabs Спальня + Робоча кімната; the work room view is the live one kept as `dashboards/workroom.live.json`, not componentized). Overview tabs have no icons so they show text.
- A passing gate does not prove a card looks right: the e2e check only looks for texts and console errors, so clipped, hidden or overlapping content passes. Cards are checked by eye at phone width zoomed to 3x and with the clip probe (`.claude/skills/ha-e2e/scripts/probe.sh "<text>"`), see `ha-design-review`. The button-card rendering traps (zero-height absolute fields, nested rounded corners cutting glyphs) are in `docs/design/design-system.md`.
- Dashboards are storage-mode in HA, so manual UI edits are overwritten by a deploy; run the drift check first.

## Process

- **Every change follows the `sdlc` skill** from start to finish: orient, clarify, decide (ADR), design, plan, test first, verify (`.claude/skills/sdlc/scripts/gate.sh`), look at the screenshots, sync review, docs, changelog, improve, `check-before-pr`, commit and push. Deploys only through `ha-deploy`.
- Read `docs/design/design-system.md` (the quality bar for cards) before touching `components/`, `dashboards/`, `tokens/`, `theme/` or `assets/icons/`, and `docs/design/sync-pitfalls.md` (what must stay in step) before `behaviors/`, `bundle/` or the deploy scripts. Lessons from past changes: `docs/lessons.md`. Map of the docs: `docs/README.md`.
- Hard-to-reverse decisions are ADRs in `docs/adr/` (`write-adr`); never rewrite an accepted one. What the owner sees or must do goes under `## [Unreleased]` in `CHANGELOG.md` (`write-changelog`); a deploy stamps it with its version.
- Hooks in `.claude/hooks/` (registered in `.claude/settings.json`, tested by `bash .claude/hooks/tests/guards.test.sh`) enforce the rules: git and commit messages, secrets and personal data, language, a test with code, docs and changelog in the same commit, a passing gate before a commit or push and a passing e2e before a deploy, and they ask the owner before anything writes to the live HA. Never bypass them; a trailer (`No-test:`, `No-docs:`, `No-changelog:`) states why a rule does not apply.
- Commits: `type: summary` in English, no `Co-Authored-By` or other attribution lines, no model names (the owner's rule).
- `docker/` is a throwaway test Home Assistant plus a Playwright runner (`npm run e2e`, skill `ha-e2e`). It holds only fake test data; never put real tokens or live HA data there. Every entity a dashboard uses must exist there (`dashboards/sync.test.ts`).

## Language

English for code, comments, docs, skills, ADRs, the changelog's prose and commit messages. Ukrainian only in what the dashboards show (string literals in code, quoted as «...» in docs).

## Project skills (`.claude/skills/`)

Process: `sdlc`, `check-before-pr`, `write-adr`, `write-changelog`, `ha-design-review`, `ha-sync-review`. Work: `ha-add-component`, `ha-add-room-dashboard`, `ha-add-behavior`, `ha-add-icon`, `ha-change-theme-token`, `ha-deploy`, `ha-pull-from-live`, `ha-e2e`. Use them for those tasks; each states the test to write first. Each skill has runnable helpers in its own `scripts/` (scaffolding, `verify.sh`, drift and deploy wrappers) on top of a shared `.claude/skills/_shared/lib.sh`; prefer them over retyping the commands.
