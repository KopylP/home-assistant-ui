# Enforce the process with Claude Code hooks, without APM

- Status: Proposed
- Date: 2026-12-12
- Deciders: owner

## Context

The rules of this repo were prose in `CLAUDE.md` and the skills, and were broken in practice (a deploy without e2e, docs left stale).
The sibling repo `signal-feed` enforces its rules with PreToolUse hooks and manages its agent configuration with APM, which generates
`AGENTS.md` files and `.claude/` from `.apm/` sources for several tools.

## Decision

We enforce the written rules with Claude Code hooks: plain scripts in `.claude/hooks/`, registered in `.claude/settings.json` and tested
by `.claude/hooks/tests/guards.test.sh`. A hook blocks (deny) what a rule forbids, asks the owner for what only the owner may approve
(a write to the live HA, a commit or push to `main`, a pull request), and otherwise stays silent. We do not use APM here.

## Options considered

- **Prose only**: no tooling, but the rules are broken when they are inconvenient.
- **Hooks with APM, as in signal-feed**: one source for several tools and dependency pinning, but generated files, a lock file and a
  sync step for a repo with one tool and one folder of rules.
- **Plain hooks in `.claude/`**: what Claude Code reads directly, edited in place. Chosen.

## Consequences

A rule that keeps being broken becomes a hook with a test (`docs/lessons.md`). Hooks need `bash`, `git` and `python3`, present on the
owner's Mac and in cloud sessions. Revisit APM if a second agent tool or shared skills across repos are wanted.

## Updates
