# Take the superpowers skills as APM dependencies

- Status: Accepted
- Date: 2026-12-12
- Deciders: owner

## Context

The `sdlc` skill links general-purpose skills from [`obra/superpowers`](https://github.com/obra/superpowers) (MIT) for clarifying,
planning, test-first work, debugging, verification and review. They were available only where the superpowers plugin was installed, so a
cloud session usually lacked them, and nothing pinned their version. Since ADR-0007 the agent configuration is an APM package that can
declare dependencies. `signal-feed` found (ADR-0029 there, APM 0.40.0) that the whole repository installs as a plugin with hooks for other
harnesses, while each skill folder installs on its own as a virtual package into `.claude/skills/`.

## Decision

We declare in `apm.yml` the superpowers skills the workflow uses, one entry per skill folder, pinned to the tag `v7.0.2`, and commit what
APM deploys like our own skills: `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`,
`dispatching-parallel-agents`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`,
`requesting-code-review`, `receiving-code-review`, `writing-skills`. Where one disagrees with this repo, `sdlc` and the folder rules win.

Left out: `using-git-worktrees` and `finishing-a-development-branch` (the session gives the branch; merging and deploying are the owner's),
`using-superpowers` and `diagnosing-superpowers` (they serve the plugin, which is not installed).

## Options considered

- **Keep them optional**: nothing to maintain; most sessions run without them, and `sdlc` points to skills that are not there.
- **The whole repository as a Claude plugin**: every skill and its session hook; brings the worktree and branch-finishing skills that
  contradict our rules, and a session-start hook we do not review.
- **Copy the skills into `.apm/skills/`**: full control; no upstream updates, and the copy drifts unnoticed.
- **One APM dependency per skill, pinned** (chosen): only the skills we use, updated by changing the tag; eleven entries in `apm.yml`,
  and the skills lose their `superpowers:` prefix.

## Consequences

- Every session has the skills, cloud sessions included, with no plugin setup, at the same version as `signal-feed`.
- Updating is a change of `ref` in `apm.yml` and a sync; read the upstream changes before bumping it, as for any dependency.
- Where a superpowers skill mentions `superpowers:<name>` or a skill we left out, read the prefix as the installed skill of that name and
  take the left-out step from `sdlc`.

## Updates

<!-- Append dated notes only (YYYY-MM-DD: note). Never rewrite the sections above after acceptance. -->
