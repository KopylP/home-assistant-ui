# A full UI/UX development process for this repo: design

Date: 2026-12-12. Status: approved by the owner's request ("an SDLC like signal-feed's, only what makes sense here").

## Intent and why

The repo already has a short `sdlc` skill and good scaffolding skills, but the rules live only as prose. The mistakes it has
already made (a card header that collapsed to zero height, glyphs cut by a rounded corner, optimistic toggle state cleared while
rendering, lists kept "in step" by hand) are caught by people looking, not by the tooling. The sibling repo `signal-feed` has a
mature process: phases with a gate, ADRs, a changelog with templates, a self-improvement loop and hooks that enforce the rules.

Goal: a complete process for UI/UX work in this repo, with explicit design-quality requirements, a register of the
synchronization mistakes already seen with a check for each, a changelog, ADRs and hooks, taking from `signal-feed` only what fits a
single-owner Home Assistant UI that is deployed by hand.

## What is taken from signal-feed, and what is not

| signal-feed | Here | Why |
|---|---|---|
| `sdlc` phases table with a gate | Yes, with a Design and a Look phase added | UI work needs a design step and an eyes-on check |
| `check-before-pr` (script + judgment questions) | Yes | One command for the mechanical part |
| `write-adr`, `docs/adr/` with template and index | Yes, and the existing decisions recorded | The spec's decisions were never recorded as ADRs |
| `write-changelog` with categories and templates | Yes, simplified: `Unreleased` stamped with the deploy version | No pipeline here; the deploy version is the backup id used for rollback |
| Changelog validator | Yes, in TypeScript with Vitest | The repo's own stack; no awk or Python |
| Self-improvement page | Yes, as `docs/lessons.md` | Same loop, shorter |
| Hooks: git, commit message, secrets/personal data, language, tests, docs sync, changelog, verification, ADR, orient, GitHub | Yes | They enforce rules the skills already state |
| Azure, Terraform, deploy order, format, package versions, PR description, instruction size | No | No Azure, no formatter, no release pipeline |
| APM (generated `AGENTS.md`, `.apm/` sources) | No | One tool (Claude Code), one folder of rules; plain `.claude/` files are enough (ADR-0007) |
| superpowers skills vendored as dependencies | No | The owner uses the superpowers plugin here already |

## New quality checks

- **Design quality:** `docs/design/design-system.md` (tokens, type scale, touch targets, contrast, the state matrix every card
  must design, layout, motion, Ukrainian text, rendering traps) and the `ha-design-review` skill. Automated: a WCAG contrast test on
  token pairs (`theme/contrast.test.ts`) and the existing raw-color check, now part of the gate.
- **Synchronization:** `docs/design/sync-pitfalls.md` lists each mistake already seen, its symptom and the check that catches it.
  New tests: every `NocturneUI.*` call in a managed dashboard exists in the bundle, every entity a dashboard uses exists in the
  test Home Assistant, no card carries copied state logic, and the smoke test covers every managed dashboard, not only the bedroom.
  `drift.sh` reads the dashboard list from `scripts/dashboards.ts` instead of a copy. Skill: `ha-sync-review`.

## Non-goals

- No visual change to any dashboard. Known design debt (controls under 44 px) is recorded, not fixed.
- No CI workflow: everything runs locally and in Claude Code sessions.

## Deviations

- **2026-12-12, APM and the superpowers skills are taken after all** (the owner asked for them). The two "No" rows above are reversed:
  the agent configuration is an APM package with sources in `.apm/` and an `AGENTS.md` of rules per folder (ADR-0007, rewritten while
  still Proposed), and eleven superpowers skills are pinned APM dependencies (ADR-0009). With APM come `generated-files-guard.sh`,
  `apm-sync-guard.sh` and `instructions-size-guard.sh` (the instruction size limit, also in the "No" row, now applies), `.githooks/`,
  and `orient-guard.sh` also requires the folder `AGENTS.md`.
