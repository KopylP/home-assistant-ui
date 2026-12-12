# Manage the agent configuration with APM and enforce the process with hooks

- Status: Accepted
- Date: 2026-12-12
- Deciders: owner

## Context

The rules of this repo were prose in one `CLAUDE.md` and the skills, and were broken in practice (a deploy without e2e, docs left stale,
a card that rendered clipped). The sibling repo `signal-feed` enforces its rules with Claude Code hooks and manages its agent configuration
(skills, hooks, per-folder rules, external skills) with APM, which generates `.claude/` and the `AGENTS.md` files from `.apm/` sources.
The owner wants the same tooling here, so both repos are maintained the same way.

## Decision

The agent configuration is an APM package (`apm.yml`, APM 0.40, version pinned in `apm.lock.yaml`). The sources live in `.apm/`:
`skills/`, `hooks/` (with `hooks/guards.json`), `instructions/` (one per folder with rules, `applyTo` its folder) and `tests/guards.test.sh`.
`apm compile` writes `AGENTS.md` and a `CLAUDE.md` that imports it in each folder; `apm install` writes `.claude/skills/`,
`.claude/hooks/home-assistant-ui/`, the hook registration in `.claude/settings.json` and `apm.lock.yaml`. The generated files are committed,
so a fresh clone and a cloud session need no APM, and are never edited by hand.

Hooks enforce the written rules: a hook blocks (deny) what a rule forbids, asks the owner for what only the owner may approve (a write to
the live HA, a commit or push to `main`, a pull request), and otherwise stays silent. Each has cases in `.apm/tests/guards.test.sh`.

## Options considered

- **Prose only**: no tooling, but the rules are broken when they are inconvenient.
- **Plain hooks and one `CLAUDE.md` in `.claude/`**: what Claude Code reads directly, edited in place; no external skills with a pinned
  version, one long file of rules for every folder, and a second way of working next to `signal-feed`.
- **APM, as in signal-feed** (chosen): per-folder rules that load only where they apply, external skills pinned as dependencies (ADR-0009),
  drift checked by `apm audit`; costs generated files, a lock file and a sync step.

## Consequences

- An edit goes to `.apm/` or `apm.yml`, then `bash .githooks/apm-sync.sh`; `.githooks/` (enabled with `git config core.hooksPath .githooks`)
  regenerates on commit, merge and checkout. `generated-files-guard.sh` blocks edits of generated files, `apm-sync-guard.sh` a commit
  whose generated files do not match their sources, and `check-before-pr` runs `apm audit` and the hook tests when the configuration changed.
- APM deploys only skill folders with a `SKILL.md`, so helpers shared by the skills live in `skills/sdlc/scripts/`.
- A rule that keeps being broken becomes a hook with a test (`docs/lessons.md`). Hooks need `bash`, `git` and `python3`, present on the
  owner's Mac and in cloud sessions; regenerating needs `pip install apm-cli` at the locked version.

## Updates

<!-- Append dated notes only (YYYY-MM-DD: note). Never rewrite the sections above after acceptance. -->
