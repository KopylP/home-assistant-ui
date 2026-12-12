---
name: sdlc
description: Use when starting, continuing or finishing any change in this repo - a new card, behavior, layout or theme change, a bug fix, a refactor, a review, or a deploy to Home Assistant - and when unsure which checks must pass before calling work done.
---

# Development lifecycle (SDLC)

The roadmap from an idea to a change that is live in Home Assistant. Each phase names the skill or page that holds the details, so this
page stays short. Preparing is not deploying: you stop at a pushed branch. Merging and deploying need the owner's go.

The general skills (`brainstorming`, `writing-plans`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`,
`requesting-code-review`, `receiving-code-review` and the rest) come from `obra/superpowers`, installed by APM next to ours (ADR-0009).
Where one disagrees with this repo, this repo wins: work on the branch you are given, finish with `check-before-pr`, and ask the owner
only what phase 2 says. The hooks (`.apm/AGENTS.md`) enforce the rules marked (hook). The agent configuration itself is edited in `.apm/`
and regenerated with `bash .githooks/apm-sync.sh` (ADR-0007).

## Phases

| # | Phase | What to do | Details |
|---|---|---|---|
| 1 | **Orient** | Never work on `main` unless the owner says so (hook). Read `docs/lessons.md`; before a card, dashboard, token or icon `docs/design/design-system.md`, before state, bundle or deploy code `docs/design/sync-pitfalls.md` (hook) | the folder `AGENTS.md` (hook), `docs/README.md` |
| 2 | **Clarify** | Before a new card, behavior or look: ask what only the owner can decide (which device, what it should show, what must not change). A fully specified fix needs no questions | `brainstorming` |
| 3 | **Decide** | A hard-to-reverse choice gets an ADR before the code | `write-adr` |
| 4 | **Design** | For anything the owner sees: the states it shows (the state table), phone first, tokens only, 44 px targets, the real Ukrainian strings. For a new look show the owner a screenshot (`npm run preview` or e2e) before building it all | `ha-design-review` (part 1) |
| 5 | **Plan** | Multi-step work: spec `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, plan `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`, committed. The plan's "Review Focus" lists edge cases and the sync pitfalls it touches; a deviation is appended, never hidden | `writing-plans` |
| 6 | **Build, test first** | The failing test first (the scaffolds of `ha-add-*` create it), then the code (hook: a code commit carries a test). Behavior in `behaviors/`, values in `tokens/`, cards in `components/` | `test-driven-development`, `ha-add-*` |
| 7 | **Verify** | `bash .claude/skills/sdlc/scripts/gate.sh`: tests, typecheck, build, raw colors, then e2e in Docker. Fix every line of `preview/out/e2e/problems.txt`. `--no-e2e` only when nothing HA renders changed, and say so | `verification-before-completion`, `ha-e2e` |
| 8 | **Look** | Judge the screenshots: the phone one zoomed 3x on what changed, every scenario, clip probe on each changed text. A passing gate is not a look | `ha-design-review` (part 2) |
| 9 | **Sync** | State, taps, the bundle API, the dashboard list or the deploy changed: walk the pitfall register | `ha-sync-review` |
| 10 | **Document** | Every doc that describes the old behavior is updated in the same commit (hook checks the common ones): see "Documentation is part of done" | below |
| 11 | **Changelog** | Anything the owner sees or must do: an entry under `## [Unreleased]` (hook) | `write-changelog` |
| 12 | **Improve** | Turn what this change taught into a hook, a test, a rule, a skill step or a lesson, or say why there is nothing | `docs/lessons.md` |
| 13 | **Gate** | `check-before-pr`: the script and its judgment questions | `check-before-pr` |
| 14 | **Review** | Features and anything touching deploy: a fresh agent reviews against the spec and plan; fixed findings re-run the gate | `requesting-code-review`, `receiving-code-review` |
| 15 | **Commit and push** | By the rules below; push your branch only (hook) | below |
| 16 | **Deploy** | Only through `ha-deploy`, with the owner's go after they switched Claude Code to manual approval (hook asks), e2e passed on this exact tree (hook) | `ha-deploy`, `ha-pull-from-live` |

Go back a phase when a later one shows a problem. Do not skip 7, 8, 11, 12 and 13 because a change looks small.

## Bugs

`systematic-debugging`: find the cause before fixing, and prove it with a reproduction that fails first (a unit test, an e2e
scenario). For a visual bug (clipped, hidden, misplaced) the reproduction is the clip probe or a zoomed phone screenshot, taken before any
CSS change: measure the element and its clipping ancestors, one measured hypothesis per change, and go back to measuring if the fix
does not show in the zoomed screenshot. A state bug starts at `docs/design/sync-pitfalls.md`: which row is it, and why did its check miss it?

## Documentation is part of done

1. Grep `docs/`, `.apm/` and `README.md` for every name you added, renamed or removed (component, function,
   token, script, dashboard, entity). Each hit is updated or consciously left.
2. A new component: its row in the components table of `design-system.md` (hook). A new state, token role or size: the matching section there.
3. A new pitfall or check: its row in `sync-pitfalls.md`. A new dashboard: `README.md` and `.apm/instructions/dashboards.instructions.md` (hook), the test HA entities.
4. A new command or npm script: `README.md` (hook). A new skill: the list in `.apm/instructions/project.instructions.md` (hook). A new hook: `.apm/hooks/guards.json`, its row in `.apm/instructions/agent-config.instructions.md` and its cases (hook). A changed rule of a folder: its `.apm/instructions/` file.
5. A decision: an ADR (`write-adr`), its row in `docs/adr/README.md` (hook).
6. The summary says which documents changed and which were left, and why. "No docs needed" is a claim to justify.

## Commit rules

- One logical change per commit: the code, its tests, docs, changelog entry and ADR together.
- Message: `type: summary` (`feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `style`, `perf`, `build`), English, up to 72 characters,
  no trailing period, saying what changed for a reader of the history; a body after a blank line says why (hook).
- No `Co-Authored-By`, `Claude-Session` or other attribution lines, and no model names (the owner's rule; hook).
- Trailers say why a rule does not apply, never to skip work it asks for: `No-test: <reason>`, `No-docs: <reason>`, `No-changelog: <reason>`.
- Stage files by name after `git status`, never `git add -A` / `.` / `-f`, never `commit -a`, `--no-verify` or an amend of a pushed commit (hook).
- Never commit `.env`, `fixtures/live/`, `secrets.yaml`, `dist/`, `preview/`, tokens or personal data (hook).
- Code is committed only after the unit gate passed on exactly that tree; a push only after `check-before-pr` passed on it (hook).
- Commit when the owner asks or the session's workflow requires it. A pull request only when asked (hook asks).

## Working rules

- Long output (builds, tests, logs, diffs) goes to a temp file; read only what is needed. Subagent reports come back as a path plus one line.
- Never touch the live HA, `secrets.yaml` or the `investlab` integration without the approval flow; reading over ssh is fine (hook).
- If a step fails twice for the same reason, stop and report instead of retrying blindly. Report failures with their output; never claim a pass you did not see.

## Common mistakes

| Mistake | Fix |
|---|---|
| "Tests pass, so it looks right" | Phase 8: the phone screenshot at 3x and the clip probe |
| Only the on and off states designed | Phase 4: every row of the state table |
| A new `NocturneUI` function used before the bundle has it, or a renamed one | `dashboards/sync.test.ts`; a `Contract changes` entry and a hard refresh |
| A new entity on a dashboard, not in the test HA | Add it to `docker/ha-config/configuration.yaml` (`sync.test.ts` fails otherwise) |
| CSS values tried until it looks right | Measure first (clip probe), one hypothesis per change |
| Deploying with drift unread | `ha-pull-from-live` first, tell the owner what differs |
| The same correction a second time | Phase 12: promote it to a hook or a test |
