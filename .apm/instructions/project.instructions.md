---
description: "Project-wide rules: what the repo is, commands, architecture, process, language, what never to commit"
applyTo: "**"
---

# Home Assistant UI

The owner's Home Assistant UI as code: the `nocturne-brass` theme, dashboards, `custom:button-card` components, icons, shared card behavior and the automations the repo owns, built into files pushed to a live HA (`ssh root@homeassistant.local`). `custom_components/investlab` on that HA belongs to another repo and is out of scope. Map of the docs: `docs/README.md`.
Rules for each folder live in its `AGENTS.md`. APM generates them (ADR-0007): edit `.apm/instructions/`, never an `AGENTS.md` or `CLAUDE.md` (`.apm/AGENTS.md`).

## Commands

- `npm test` (Vitest; one file: `npx vitest run behaviors/confirmed-toggle`), `npm run typecheck` (strict tsc), `npm run build` (writes `dist/`)
- `bash .claude/skills/sdlc/scripts/gate.sh [--no-e2e]` the verification gate; `bash .claude/skills/check-before-pr/scripts/check.sh` before a push
- `npm run e2e` renders the dashboards in a throwaway HA in Docker; `npm run deploy -- --dry-run` prints the deploy plan; `npm run pull-from-live` read-only drift check
- `npx tsx scripts/changelog.ts validate` checks `CHANGELOG.md`; `bash .githooks/apm-sync.sh` regenerates the agent configuration

## Architecture

One set of sources, four outputs in `dist/`: the theme (`tokens/` -> `theme/`), the dashboards (`dashboards/` compose `components/`, each returning a button-card config), the bundle `nocturne-ui.js` (`bundle/`, `behaviors/`) that sets `window.NocturneUI`, and `automations.json` (`automations/`; the repo owns only `nocturne_*` ids, ADR-0010, `docs/automations.md`). Cards hold no logic: their `[[[ ]]]` strings call `window.NocturneUI.*` (ADR-0002, ADR-0003). button-card is the renderer, vendored in HA's `www/`.

## Process

- **Every change follows the `sdlc` skill** from start to finish; deploys only through `ha-deploy`. Lessons from past changes: `docs/lessons.md`.
- Before a card, dashboard, token or icon read `docs/design/design-system.md`; before state, bundle or deploy code `docs/design/sync-pitfalls.md` (`orient-guard.sh`).
- Hard-to-reverse decisions are ADRs in `docs/adr/` (`write-adr`); never rewrite an accepted one. What the owner sees or must do goes under `## [Unreleased]` in `CHANGELOG.md` (`write-changelog`).
- The hooks (`.apm/AGENTS.md` lists them) enforce the rules and ask the owner before anything writes to the live HA. Never bypass them; a trailer (`No-test:`, `No-docs:`, `No-changelog:`) says why a rule does not apply.
- Commits: `type: summary` in English, no `Co-Authored-By` or other attribution lines, no model names (the owner's rule).
- The live HA is touched only after the owner switched Claude Code to manual approval and said so, and a real deploy needs `HA_MANUAL_APPROVED=1`. Reading over ssh is fine; never copy `secrets.yaml`.
- Dashboards are storage mode in HA: a deploy overwrites manual UI edits, so run the drift check first (ADR-0005).
- A passing gate does not prove a card looks right: look at the phone screenshot zoomed 3x and run the clip probe (`ha-design-review`).

## Language

English for code, comments, docs, skills, ADRs, the changelog's prose and commit messages. Ukrainian only in what the dashboards show (string literals in code, quoted as «...» in docs).

## Never commit

`.env` (`HA_TOKEN`), `fixtures/live/` (a snapshot of the real HA config with personal device data), `secrets.yaml`, `dist/`, `preview/`, tokens, emails, phone numbers or LAN addresses.

## Skills

Process: `sdlc`, `check-before-pr`, `write-adr`, `write-changelog`, `ha-design-review`, `ha-sync-review`. Work: `ha-add-component`, `ha-add-room-dashboard`, `ha-add-behavior`, `ha-add-icon`, `ha-add-automation`, `ha-change-theme-token`, `ha-deploy`, `ha-pull-from-live`, `ha-e2e`; each states the test to write first and has helpers in its `scripts/` (shared `lib.sh` in `sdlc/scripts/`). From `obra/superpowers` (ADR-0009): `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `dispatching-parallel-agents`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `requesting-code-review`, `receiving-code-review`, `writing-skills`.
