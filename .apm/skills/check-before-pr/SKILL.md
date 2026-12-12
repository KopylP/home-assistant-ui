---
name: check-before-pr
description: Use when a change is finished and about to be committed, pushed, opened as a pull request or deployed, or when asked "is this ready", "check my changes" or "finish up".
---

# Check before PR

A script covers what is mechanical; the rest needs judgment about the diff. Both run before the push, not after.

## Mechanical checks

Run `bash .claude/skills/check-before-pr/scripts/check.sh` from the repository root with everything committed, even for docs-only changes.
It runs the unit tests (contrast, sync and smoke tests included), typecheck, build, the raw-color check, the changelog rules, the hook tests
when `.claude/` changed, and fails on a forbidden file in the diff (`.env`, `fixtures/live/`, `secrets.yaml`, `dist/`, `preview/`).
A `PASSED` run is recorded, and a push of exactly that tree is allowed (`verification-guard.sh`).

It does not run the e2e check (Docker): run `ha-e2e` (or `gate.sh` without `--no-e2e`) for anything HA renders, and say plainly when it
could not run. A deploy needs a passing e2e run on the same tree.

## Judgment checks

Read the whole change: `git diff origin/main...HEAD`, `git diff`, and `git status --short`. Answer each:

1. **Looks right?** For anything HA renders: did you look at the phone screenshot zoomed 3x, every scenario, and run the clip probe on
   changed texts (`ha-design-review`)? Name the screenshots you looked at.
2. **Design quality?** Every state of the state table designed, tokens only, 44 px targets for new controls, contrast pairs added,
   real Ukrainian strings fit at 390 px (`docs/design/design-system.md`).
3. **In sync?** If state, taps, the bundle API, the dashboard list, entities or the deploy changed: which rows of
   `docs/design/sync-pitfalls.md` apply, and is each covered by its check (`ha-sync-review`)?
4. **Docs current?** Every document describing the old behavior updated in the same change (sdlc, "Documentation is part of done").
5. **ADR?** A hard-to-reverse decision recorded (`write-adr`)?
6. **Changelog?** Anything the owner sees or must do has an entry under `## [Unreleased]` (`write-changelog`); internal-only changes say so.
7. **Secrets and personal data?** No token, `.env` content, live config, email, phone or LAN address in the added lines or screenshots.
8. **Language?** English in code, comments, docs and commits; Ukrainian only in strings the dashboards show.
9. **Deploy impact?** Does the deploy need a step in HA first (a dashboard to create, a helper or entity, a HACS card, a hard refresh)? It is a
   `Setup required` entry, and the owner gets the list in order.
10. **Improved?** Is what this change taught held in a hook, a test, a rule, a skill step or a lesson (`docs/lessons.md`), or is there a reason not to?

## Output

Tell the owner plainly: passed, failed, not run (and why), what they must do before merging or deploying, in order.
A failed mechanical check, a clipped text or a secret blocks the push.
