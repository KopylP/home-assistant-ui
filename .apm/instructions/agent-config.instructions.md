---
description: "Rules for the agent configuration that APM deploys: skills, hooks, instructions"
applyTo: ".apm/**"
---

# .apm: the agent configuration (APM)

APM 0.40 (ADR-0007) builds what Claude Code reads from the sources here: `skills/` (to `.claude/skills/`), `hooks/` (scripts to `.claude/hooks/home-assistant-ui/`, `hooks/guards.json` into `.claude/settings.json`) and `instructions/` (to the `AGENTS.md` of each folder, which a generated `CLAUDE.md` imports). `apm.yml` declares the package and its dependencies; `apm.lock.yaml` records what was written.

## Sources and generated files

- Edit only the sources. The generated files are committed (a fresh clone and a cloud session need no APM) and never edited by hand (`generated-files-guard.sh`).
- After a change run `bash .githooks/apm-sync.sh` (`apm compile`, then `apm install`) and commit the sources with what it generated. Enable the git hooks once per clone: `git config core.hooksPath .githooks` (`pre-commit` regenerates and stages, `post-merge` and `post-checkout` regenerate).
- An instruction is `instructions/<name>.instructions.md` with `description` (quoted) and `applyTo: "<folder>/**"`; `"**"` is the root `AGENTS.md`. Keep each short, about 60 lines (`instructions-size-guard.sh`); detail belongs in `docs/` or a skill.
- A skill is `skills/<name>/SKILL.md` plus its `scripts/`; APM deploys only folders with a `SKILL.md`, so shared helpers live in `skills/sdlc/scripts/` (`lib.sh`, `verify.sh`). Scripts find the project with git, never by a path relative to themselves.
- External skills are `apm.yml` dependencies pinned to a tag: the `obra/superpowers` skills, one entry per skill folder (ADR-0009). Install the APM version `apm.lock.yaml` names (`pip install apm-cli==<version>`). `apm audit --ci --no-policy` checks for drift.
- A dependency can bring code: superpowers ships `.ts` examples, so `tsconfig.json` and `vitest.config.ts` exclude `apm_modules/`, `.claude/` and `.apm/`. Keep it so when adding a dependency, and run the gate after a bump.

## Hooks

`deny` (exit 2) blocks the call and says why; `ask` makes the owner confirm it; a deny wins over an ask.

| Hook | On | Enforces |
|---|---|---|
| `git-workflow-guard.sh` | Bash | `sdlc`: no force push, push to or deletion of another branch, `--no-verify`, `git add -f/-A/./-u`, `commit -a`, amend after push or `git config` change; ask before a commit on or a push to main |
| `commit-message-guard.sh` | `git commit` | `sdlc` Commit: `type: summary` in English, up to 72 characters, no attribution lines or model names |
| `github-guard.sh` | Bash | `sdlc`: never approve a PR or name a model in one; ask before opening or merging a PR |
| `ha-live-guard.sh` | Bash | `ha-deploy`, ADR-0005: read-only ssh passes; ask before anything that writes to the live HA (deploy, rollback, `nc`, copies, an interactive shell); never `secrets.yaml` |
| `secrets-guard.sh` | `git commit` | root `AGENTS.md` Never commit: `.env`, `fixtures/live/`, `secrets.yaml`, tokens, emails, phones, LAN addresses |
| `apm-sync-guard.sh` | `git commit` | ADR-0007: committed generated files match `.apm/` (`apm audit`); skipped when the git hooks are enabled |
| `language-guard.sh` | `git commit` | root `AGENTS.md` Language: no Cyrillic outside quotes and string literals (`lib/english-only.awk`) |
| `instructions-size-guard.sh` | `git commit` | this file: a staged instruction is at most 70 lines |
| `test-guard.sh` | `git commit` | `sdlc` Test first: code comes with a test, or a `No-test:` trailer |
| `docs-sync-guard.sh` | `git commit` | `sdlc` Docs: a new component, token, behavior, dashboard, automation, skill, hook or ADR comes with the doc that lists it, or `No-docs:` |
| `changelog-guard.sh` | `git commit` | `write-changelog`: `CHANGELOG.md` validates; code changes add an entry or carry `No-changelog:` |
| `verification-guard.sh` | commit, push, deploy | `sdlc` Verify: a commit passed the unit gate, a push passed `check.sh`, a deploy passed e2e, each on exactly that tree |
| `verification-recorder.sh` | PostToolUse Bash | records the tree a passing gate, `check.sh` or e2e ran on (`.git/claude-sdlc/`) |
| `verification-stop.sh` | Stop | Claude does not finish while changed code has not passed the tests (asks once) |
| `generated-files-guard.sh` | Edit, Write | ADR-0007: a generated file is not edited; the message names its source |
| `orient-guard.sh` | Edit, Write | `sdlc` Orient: the nearest folder `AGENTS.md`, and `design-system.md`, `sync-pitfalls.md` or `automations.md` for the code they govern, were read this session |
| `adr-guard.sh` | Edit, Write | `write-adr`: the Decision of an accepted or superseded ADR is never rewritten |

## Hook rules

- Bash portable to macOS: POSIX awk, no `sed -i` without a suffix; `python3` only for the hook JSON and `lib/ha-remote.py`. Every hook sources `lib/hook.sh`, whose helpers split a command with quoted text blanked, so a message that mentions `git push` is not a command.
- A message names the rule and its source and says what to do instead. A new "never" that a command can break gets a guard in `hooks/guards.json`, a row above and cases in `tests/guards.test.sh`.
- Never bypass a guard. When one is wrong, fix it and its test in their own commit. Run `bash .apm/tests/guards.test.sh` after changing a hook; hooks load when a session starts (`/hooks` reloads them).
