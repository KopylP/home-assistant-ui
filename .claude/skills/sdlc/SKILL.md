---
name: sdlc
description: Use when starting or finishing any change in this repo - a new card, behavior, layout or theme change, a bug fix, a refactor, a review, or a deploy to Home Assistant - and when unsure which checks must pass before calling work done.
---

# Development lifecycle (SDLC)

The project follows the superpowers workflow. Invoke the named superpowers skill at each stage; this file only adds what is specific to this repo. Project skills (`ha-add-component`, `ha-add-behavior`, ...) carry the how-to for each kind of change.

## Stages

1. **Brainstorm** (`superpowers:brainstorming`) before any new feature, component or behavior change. Ask only what the user alone can decide. A trivial fix skips this.
2. **Spec and plan** (`superpowers:writing-plans`) for multi-step work. Specs go to `docs/superpowers/specs/`, plans to `docs/superpowers/plans/`, named `YYYY-MM-DD-<topic>-design.md` / `YYYY-MM-DD-<topic>.md`, and are committed. Put a "Review Focus" list of edge cases in the plan. When the work deviates, append a "Deviations" section instead of leaving the plan stale.
3. **Isolate** (`superpowers:using-git-worktrees`) when the work is large or risky; small changes stay on a branch off `main`. Never work on `main` directly.
4. **Test first** (`superpowers:test-driven-development`). Write the failing test, watch it fail, then implement. The scaffolds (`bash .claude/skills/ha-add-component/scripts/new.sh` and its siblings) create the red test for you. Use `superpowers:systematic-debugging` for any bug or unexpected failure: find the cause before fixing, and prove it with a reproduction (a unit test or an e2e scenario). For a visual bug (clipped, hidden, misplaced) the reproduction is the clip probe or a zoomed phone screenshot (`ha-e2e`), taken before any CSS change. Measure the element and its clipping ancestors first; do not try values until it looks right. One measured hypothesis per change, and if a fix does not show up in the zoomed screenshot, go back to measuring.
5. **Implement** with `superpowers:executing-plans`, or `superpowers:subagent-driven-development` / `superpowers:dispatching-parallel-agents` for independent tasks. Behavior stays in `behaviors/`, values in `tokens/`, cards in `components/` (see `CLAUDE.md`).
6. **Verify** (`superpowers:verification-before-completion`): run `bash .claude/skills/sdlc/scripts/gate.sh`. It runs `npm test`, `npm run typecheck`, `npm run build` and then the e2e check (`ha-e2e`, needs Docker). Read the e2e screenshots: the phone one, zoomed on the changed card (the gate does not detect clipped or hidden content, see `ha-e2e`). Fix every line of `preview/out/e2e/problems.txt`, and only then say the work is done. Report failures with their output; never claim a pass you did not see. Use `bash .claude/skills/sdlc/scripts/gate.sh --no-e2e` only for changes that cannot affect what HA renders (docs, skills, tooling), and say so.
7. **Review** (`superpowers:requesting-code-review`, and `superpowers:receiving-code-review` for the feedback). A fresh agent reviews against the spec and plan; confirmed findings are fixed and the gate is re-run. Run it for features and for anything touching deploy.
8. **Commit** small, conventional messages (`feat:`, `fix:`, `docs:`, `chore:`), no `Co-Authored-By` or other attribution lines (global rule). Only when asked, or when the user's plan says so. Integrate with `superpowers:finishing-a-development-branch`.
9. **Deploy** only through `ha-deploy`: e2e green, drift checked with `ha-pull-from-live`, the user's explicit go after they switched Claude Code to manual approval, `HA_MANUAL_APPROVED=1`. Afterwards ask the user to hard-refresh and verify, and re-check drift.

## Working rules

- Long output (builds, tests, logs, diffs) goes to a temp file; read only what is needed. Subagent reports go to a temp file too and come back as a path plus one line.
- Never touch the live HA, `secrets.yaml` or the `investlab` integration without the explicit approval flow above. Reading over ssh is fine.
- No sensitive data in git: tokens live in the git-ignored `.env`; `docker/`, fixtures and screenshots hold only fake or non-secret data.
- If a step fails twice for the same reason, stop and report instead of retrying blindly.
