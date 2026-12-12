#!/usr/bin/env bash
# Tests for the guard hooks. Run from anywhere: bash .apm/tests/guards.test.sh
# Each case feeds a hook the JSON Claude Code sends and checks the decision: deny (exit 2), ask (JSON) or allow (exit 0).
set -u

hooks="$(CDPATH='' cd -- "$(dirname -- "$0")/../hooks" && pwd)"
project="$(CDPATH='' cd -- "$hooks/../.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failures="$work/failures"
: > "$failures"

json() { python3 -c 'import json, sys; print(json.dumps(json.loads(sys.argv[1])))' "$1"; }
bash_input() { python3 -c 'import json, sys; print(json.dumps({"tool_name": "Bash", "tool_input": {"command": sys.argv[1]}, "cwd": sys.argv[2]}))' "$1" "$PWD"; }
edit_input() { python3 -c 'import json, sys; print(json.dumps({"tool_name": "Edit", "tool_input": {"file_path": sys.argv[1], "old_string": sys.argv[2], "new_string": "x"}, "transcript_path": sys.argv[3]}))' "$1" "$2" "${3:-/nonexistent}"; }

# expect <deny|ask|allow> <hook> <case name>, with the hook input on stdin.
expect() {
  want="$1"; hook="$2"; name="$3"
  out="$(CLAUDE_PROJECT_DIR="$PWD" "$hooks/$hook" 2>&1)"; code=$?
  case "$code:$out" in
    2:*) got=deny ;;
    0:*'"permissionDecision": "ask"'*) got=ask ;;
    0:*) got=allow ;;
    *) got="error $code" ;;
  esac
  if [ "$got" = "$want" ]; then
    echo "ok    $hook: $name"
  else
    echo "FAIL  $hook: $name (want $want, got $got)"
    printf '%s\n' "$out" | sed 's/^/      /'
    echo "$name" >> "$failures"
  fi
}

g() { git -c user.name=test -c user.email=test@example.invalid "$@"; }

# A repository with a pushed main and a pushed branch `feat`.
git init -q --bare "$work/origin.git"
git clone -q "$work/origin.git" "$work/repo" 2>/dev/null
cd "$work/repo" || exit 1
g checkout -q -b main
mkdir -p components dashboards scripts/e2e docs/adr docs/design .claude/skills tokens
cp "$project/scripts/changelog.ts" scripts/
ln -s "$project/node_modules" node_modules
printf 'node_modules\n.env\nfixtures/\ndist/\npreview/\n' > .gitignore
printf '# Changelog\n\nHeader.\n' > CHANGELOG.md
printf '# Design system\n' > docs/design/design-system.md; printf '# Sync pitfalls\n' > docs/design/sync-pitfalls.md; printf '# Automations\n' > docs/automations.md
printf '# ADRs\n' > docs/adr/README.md
printf "export const tokens = {\n  color: {\n    accent: '#f9d97f',\n  },\n}\n" > tokens/index.ts
printf "export const DASHBOARDS = {\n  lovelace: { urlPath: null, storage: 'lovelace.lovelace' },\n}\n" > scripts/dashboards.ts
printf 'export const a = 1\n' > components/tile.ts
printf 'test\n' > components/tile.test.ts
printf '# README\n' > README.md; printf '# CLAUDE\n' > CLAUDE.md
cat > docs/adr/0001-pick.md <<'ADR'
# Pick

- Status: Accepted

## Context

Why.

## Decision

We pick A.

## Updates
ADR
sed 's/Accepted/Proposed/' docs/adr/0001-pick.md > docs/adr/0002-draft.md
g add .gitignore CHANGELOG.md docs tokens scripts components README.md CLAUDE.md
g commit -q -m "chore: start"
g push -q -u origin main 2>/dev/null
g checkout -q -b feat
g push -q -u origin feat 2>/dev/null

stage() { for f in "$@"; do g add -f -- "$f"; done; }
reset_index() { g reset -q; g checkout -q -- . 2>/dev/null; g clean -qfd -e node_modules 2>/dev/null; }

echo "== git-workflow-guard"
bash_input 'git push --force origin feat' | expect deny git-workflow-guard.sh "force push"
bash_input 'git push origin +feat' | expect deny git-workflow-guard.sh "plus refspec"
bash_input 'git push origin other' | expect deny git-workflow-guard.sh "another branch"
bash_input 'git push -u origin feat' | expect allow git-workflow-guard.sh "own branch"
bash_input 'git push origin main' | expect ask git-workflow-guard.sh "push to main"
bash_input 'git add -A' | expect deny git-workflow-guard.sh "add -A"
bash_input 'git add .' | expect deny git-workflow-guard.sh "add ."
bash_input 'git add -f .env' | expect deny git-workflow-guard.sh "add -f"
bash_input 'git add components/tile.ts' | expect allow git-workflow-guard.sh "add by name"
bash_input 'git commit -am "fix: x y"' | expect deny git-workflow-guard.sh "commit -am"
bash_input 'git commit --no-verify -m "fix: x y"' | expect deny git-workflow-guard.sh "no-verify"
bash_input 'git commit --amend --no-edit' | expect deny git-workflow-guard.sh "amend a pushed commit"
bash_input 'git commit -m "docs: never git push --force"' | expect allow git-workflow-guard.sh "quoted text is not a command"
bash_input 'git config user.name x' | expect deny git-workflow-guard.sh "change config"
bash_input 'git config --get user.name' | expect allow git-workflow-guard.sh "read config"
g checkout -q main
bash_input 'git commit -m "fix: x y"' | expect ask git-workflow-guard.sh "commit on main"
g checkout -q feat

echo "== commit-message-guard"
bash_input 'git commit -m "feat: add the kitchen dashboard"' | expect allow commit-message-guard.sh "conventional subject"
bash_input 'git commit -m "fix(disco): keep the title visible on phones"' | expect allow commit-message-guard.sh "with a scope"
bash_input 'git commit -m "Add the kitchen dashboard"' | expect deny commit-message-guard.sh "no type"
bash_input 'git commit -m "feat: add the kitchen dashboard."' | expect deny commit-message-guard.sh "trailing period"
bash_input 'git commit -m "fix: stuff"' | expect deny commit-message-guard.sh "one word"
bash_input "git commit -m \"feat: $(printf 'a%.0s' $(seq 1 70)) b\"" | expect deny commit-message-guard.sh "too long"
bash_input 'git commit -m "fix: label says «Немає відповіді» after 6 s"' | expect allow commit-message-guard.sh "quoted UI text"
bash_input 'git commit -m "fix: виправив торшер"' | expect deny commit-message-guard.sh "not English"
bash_input "$(printf 'git commit -F - <<%s\nfix: keep the title visible\n\nCo-Authored-By: Someone <a@example.com>\n%s' "'EOF'" EOF)" | expect deny commit-message-guard.sh "attribution line"
bash_input "$(printf 'git commit -F - <<%s\nfix: keep the title visible\nno blank line\n%s' "'EOF'" EOF)" | expect deny commit-message-guard.sh "no blank line before the body"
bash_input 'git commit -m "docs: notes from Claude Opus"' | expect deny commit-message-guard.sh "model name"

echo "== secrets-guard"
printf 'HA_TOKEN=abc\n' > .env; stage .env
bash_input 'git commit -m "chore: x y"' | expect deny secrets-guard.sh ".env staged"
reset_index
mkdir -p fixtures/live; printf '{}' > fixtures/live/lovelace.bedroom; stage fixtures/live/lovelace.bedroom
bash_input 'git commit -m "chore: x y"' | expect deny secrets-guard.sh "live snapshot staged"
reset_index
# The fixtures below are split so this file itself does not trip secrets-guard and language-guard.
printf 'token: %s.%s.c2lnbmF0dXJlLXZhbHVl\n' "eyJ""hbGciOiJIUzI1NiJ9" "eyJ""pc3MiOiJhYmNkZWYxMjM0NTYifQ" > README.md; stage README.md
bash_input 'git commit -m "docs: x y"' | expect deny secrets-guard.sh "access token"
reset_index
printf 'mail %s@%s\n' owner gmail.com > README.md; stage README.md
bash_input 'git commit -m "docs: x y"' | expect deny secrets-guard.sh "email"
reset_index
printf 'host %s.1.20\n' 192.168 > README.md; stage README.md
bash_input 'git commit -m "docs: x y"' | expect deny secrets-guard.sh "private address"
reset_index
printf 'HA_TOKEN=...\nsomeone@example.com at 192.0.2.10, 127.0.0.1:18123, ssh root@homeassistant.local\n' > README.md; stage README.md
bash_input 'git commit -m "docs: x y"' | expect allow secrets-guard.sh "placeholders"
reset_index

echo "== ha-live-guard"
bash_input "ssh root@homeassistant.local 'cat /config/.storage/lovelace.bedroom'" | expect allow ha-live-guard.sh "read over ssh"
bash_input 'ssh -n "${HA_SSH_HOST:-root@homeassistant.local}" "cat /config/.storage/x" | python3 -c pass' | expect allow ha-live-guard.sh "read with the host variable"
bash_input "ssh root@homeassistant.local 'ls /config/www && grep -c x /config/configuration.yaml'" | expect allow ha-live-guard.sh "several reads"
bash_input "ssh root@homeassistant.local 'cp a b'" | expect ask ha-live-guard.sh "write over ssh"
bash_input "ssh root@homeassistant.local 'cat a > /config/b'" | expect ask ha-live-guard.sh "redirect over ssh"
bash_input "ssh root@homeassistant.local 'sed -i s/a/b/ /config/x'" | expect ask ha-live-guard.sh "sed -i over ssh"
bash_input "ssh root@homeassistant.local 'nc homeassistant 8123'" | expect ask ha-live-guard.sh "websocket"
bash_input "ssh root@homeassistant.local" | expect ask ha-live-guard.sh "interactive ssh"
bash_input "ssh root@homeassistant.local cat /config/secrets.yaml" | expect deny ha-live-guard.sh "secrets.yaml"
bash_input "scp dist/www/nocturne-ui.js root@homeassistant.local:/config/www/" | expect ask ha-live-guard.sh "scp to the host"
bash_input "scp root@homeassistant.local:/config/.storage/lovelace.bedroom /tmp/" | expect allow ha-live-guard.sh "scp from the host"
bash_input "npm run deploy -- --dry-run" | expect allow ha-live-guard.sh "dry run"
bash_input "npm run deploy" | expect ask ha-live-guard.sh "real deploy"
bash_input "HA_MANUAL_APPROVED=1 bash .claude/skills/ha-deploy/scripts/deploy.sh --go" | expect ask ha-live-guard.sh "deploy.sh --go"
bash_input "HA_MANUAL_APPROVED=1 bash .claude/skills/ha-deploy/scripts/rollback.sh 20261212154500" | expect ask ha-live-guard.sh "rollback"
bash_input "bash .claude/skills/ha-pull-from-live/scripts/drift.sh" | expect allow ha-live-guard.sh "drift check"
bash_input 'git commit -m "docs: never read secrets.yaml from homeassistant; HA_MANUAL_APPROVED=1"' | expect allow ha-live-guard.sh "quoted mention"
bash_input "curl -X POST http://homeassistant.local:8123/api/services/light/turn_on" | expect ask ha-live-guard.sh "curl to the API"

echo "== test-guard"
printf 'export const a = 2\n' > components/tile.ts; stage components/tile.ts
bash_input 'git commit -m "fix: a b"' | expect deny test-guard.sh "code without a test"
bash_input 'git commit -m "fix: a b" -m "No-test: a comment only"' | expect allow test-guard.sh "No-test trailer"
printf 'test 2\n' > components/tile.test.ts; stage components/tile.test.ts
bash_input 'git commit -m "fix: a b"' | expect allow test-guard.sh "code with its test"
reset_index
mkdir -p automations; printf 'export const a = 1\n' > automations/night.ts; stage automations/night.ts
bash_input 'git commit -m "feat: a b"' | expect deny test-guard.sh "automation without a test"
reset_index
mkdir -p scripts/e2e; printf 'x\n' > scripts/e2e/run.ts; stage scripts/e2e/run.ts
bash_input 'git commit -m "chore: a b"' | expect allow test-guard.sh "e2e runner"
reset_index

echo "== docs-sync-guard"
printf 'export const b = 1\n' > components/chip.ts; printf 't\n' > components/chip.test.ts; stage components/chip.ts components/chip.test.ts
bash_input 'git commit -m "feat: a b"' | expect deny docs-sync-guard.sh "new component without its row"
printf '# Design system\n| Chip |\n' > docs/design/design-system.md; stage docs/design/design-system.md
bash_input 'git commit -m "feat: a b"' | expect allow docs-sync-guard.sh "new component with its row"
reset_index
printf "export const tokens = {\n  color: {\n    accent: '#ffd97f',\n  },\n}\n" > tokens/index.ts; stage tokens/index.ts
bash_input 'git commit -m "feat: a b"' | expect allow docs-sync-guard.sh "a token value changed"
printf "export const tokens = {\n  color: {\n    accent: '#f9d97f',\n    warning: '#ff0000',\n  },\n}\n" > tokens/index.ts; stage tokens/index.ts
bash_input 'git commit -m "feat: a b"' | expect deny docs-sync-guard.sh "a token added"
reset_index
printf "export const DASHBOARDS = {\n  lovelace: { urlPath: null, storage: 'lovelace.lovelace' },\n  kitchen: { urlPath: 'kitchen', storage: 'lovelace.kitchen' },\n}\n" > scripts/dashboards.ts; stage scripts/dashboards.ts
bash_input 'git commit -m "feat: a b"' | expect deny docs-sync-guard.sh "dashboard list changed"
bash_input 'git commit -m "feat: a b" -m "No-docs: a test fixture"' | expect allow docs-sync-guard.sh "No-docs trailer"
reset_index
printf '# New\n' > docs/adr/0003-new.md; stage docs/adr/0003-new.md
bash_input 'git commit -m "docs: a b"' | expect deny docs-sync-guard.sh "ADR without its index row"
reset_index
mkdir -p .apm/skills/ha-new .apm/instructions; printf -- '---\nname: ha-new\n---\n' > .apm/skills/ha-new/SKILL.md; stage .apm/skills/ha-new/SKILL.md
bash_input 'git commit -m "docs: a b"' | expect deny docs-sync-guard.sh "new skill not in the skills list"
printf 'ha-new\n' > .apm/instructions/project.instructions.md; stage .apm/instructions/project.instructions.md
bash_input 'git commit -m "docs: a b"' | expect allow docs-sync-guard.sh "new skill in the skills list"
reset_index
mkdir -p .apm/hooks; printf '#!/bin/sh\n' > .apm/hooks/new-guard.sh; stage .apm/hooks/new-guard.sh
bash_input 'git commit -m "chore: a b"' | expect deny docs-sync-guard.sh "new hook without registration and cases"
reset_index
mkdir -p automations; printf 'export const a = 1\n' > automations/night.ts; stage automations/night.ts
bash_input 'git commit -m "feat: a b"' | expect deny docs-sync-guard.sh "new automation without its row"
printf '# Automations\n| night |\n' > docs/automations.md; stage docs/automations.md
bash_input 'git commit -m "feat: a b"' | expect allow docs-sync-guard.sh "new automation with its row"
reset_index
printf 'export const PREFIX = 1\n' > automations/define.ts; stage automations/define.ts
bash_input 'git commit -m "feat: a b"' | expect allow docs-sync-guard.sh "the automation builders"
reset_index

echo "== changelog-guard"
printf 'export const a = 3\n' > components/tile.ts; stage components/tile.ts
bash_input 'git commit -m "fix: a b"' | expect deny changelog-guard.sh "UI change without an entry"
bash_input 'git commit -m "fix: a b" -m "No-changelog: internal rename"' | expect allow changelog-guard.sh "No-changelog trailer"
reset_index
mkdir -p automations; printf 'export const a = 1\n' > automations/night.ts; stage automations/night.ts
bash_input 'git commit -m "feat: a b"' | expect deny changelog-guard.sh "automation without an entry"
reset_index
printf 'export const a = 3\n' > components/tile.ts; stage components/tile.ts
printf '# Changelog\n\nHeader.\n\n## [Unreleased]\n\n### Fixed\n- **Bedroom, torchere**: the label was empty.\n' > CHANGELOG.md; stage CHANGELOG.md
bash_input 'git commit -m "fix: a b"' | expect allow changelog-guard.sh "UI change with an entry"
printf '# Changelog\n\nHeader.\n\n## [Unreleased]\n\n### Fixed\n- the label was empty\n' > CHANGELOG.md; stage CHANGELOG.md
bash_input 'git commit -m "fix: a b"' | expect deny changelog-guard.sh "invalid entry"
reset_index
printf 'x\n' > components/tile.test.ts; stage components/tile.test.ts
bash_input 'git commit -m "test: a b"' | expect allow changelog-guard.sh "a test only"
reset_index

echo "== language-guard"
printf "// повертає назву\nexport const a = 'Торшер'\n" > components/tile.ts; stage components/tile.ts
bash_input 'git commit -m "fix: a b"' | expect deny language-guard.sh "Ukrainian comment"
printf "// the lamp label\nexport const a = 'Торшер'\n" > components/tile.ts; stage components/tile.ts
bash_input 'git commit -m "fix: a b"' | expect allow language-guard.sh "Ukrainian string literal"
printf "# README\nКартка торшера\n" > README.md; stage README.md
bash_input 'git commit -m "fix: a b"' | expect deny language-guard.sh "Ukrainian prose"
printf '# README\nThe label says «Немає відповіді».\n' > README.md; stage README.md
bash_input 'git commit -m "fix: a b"' | expect allow language-guard.sh "quoted UI text"
reset_index

echo "== adr-guard"
edit_input "$PWD/docs/adr/0001-pick.md" "We pick A." | expect deny adr-guard.sh "decision of an accepted ADR"
edit_input "$PWD/docs/adr/0001-pick.md" "## Updates" | expect allow adr-guard.sh "updates of an accepted ADR"
edit_input "$PWD/docs/adr/0002-draft.md" "We pick A." | expect allow adr-guard.sh "decision of a proposed ADR"

echo "== orient-guard"
transcript="$work/transcript.jsonl"; printf '{}\n' > "$transcript"
edit_input "$PWD/components/tile.ts" "a" "$transcript" | expect deny orient-guard.sh "component before the design system"
edit_input "$PWD/behaviors/x.ts" "a" "$transcript" | expect deny orient-guard.sh "behavior before the sync pitfalls"
edit_input "$PWD/components/tile.test.ts" "a" "$transcript" | expect allow orient-guard.sh "a test"
edit_input "$PWD/automations/night.ts" "a" "$transcript" | expect deny orient-guard.sh "automation before docs/automations.md"
edit_input "$PWD/README.md" "a" "$transcript" | expect allow orient-guard.sh "a file with no guide"
printf '{"tool_input":{"file_path":"%s"}}\n' "$PWD/docs/design/design-system.md" >> "$transcript"
edit_input "$PWD/components/tile.ts" "a" "$transcript" | expect allow orient-guard.sh "component after reading the design system"
printf '# AGENTS.md\n' > components/AGENTS.md
edit_input "$PWD/components/tile.ts" "a" "$transcript" | expect deny orient-guard.sh "component before its folder AGENTS.md"
edit_input "$PWD/components/tile.test.ts" "a" "$transcript" | expect deny orient-guard.sh "a test before its folder AGENTS.md"
printf '{"tool_input":{"file_path":"%s"}}\n' "$PWD/components/AGENTS.md" >> "$transcript"
edit_input "$PWD/components/tile.ts" "a" "$transcript" | expect allow orient-guard.sh "component after its folder AGENTS.md"
printf '# CLAUDE.md\n' > tokens/CLAUDE.md; printf 'Contents of %s (project instructions)\n' "$PWD/tokens/CLAUDE.md" >> "$transcript"
printf '{"tool_input":{"file_path":"%s"}}\n' "$PWD/docs/design/sync-pitfalls.md" >> "$transcript"
edit_input "$PWD/tokens/index.ts" "a" "$transcript" | expect allow orient-guard.sh "a folder CLAUDE.md loaded by Claude Code"
rm -f components/AGENTS.md tokens/CLAUDE.md

echo "== generated-files-guard"
edit_input "$PWD/.claude/skills/sdlc/SKILL.md" "a" | expect deny generated-files-guard.sh "a deployed skill"
edit_input "$PWD/.claude/hooks/home-assistant-ui/orient-guard.sh" "a" | expect deny generated-files-guard.sh "a deployed hook"
edit_input "$PWD/components/AGENTS.md" "a" | expect deny generated-files-guard.sh "a folder AGENTS.md"
edit_input "$PWD/CLAUDE.md" "a" | expect deny generated-files-guard.sh "the root CLAUDE.md"
edit_input "$PWD/.apm/skills/sdlc/SKILL.md" "a" | expect allow generated-files-guard.sh "a skill source"
edit_input "$PWD/components/tile.ts" "a" | expect allow generated-files-guard.sh "ordinary code"

echo "== instructions-size-guard"
mkdir -p .apm/instructions
seq 1 80 > .apm/instructions/long.instructions.md; stage .apm/instructions/long.instructions.md
bash_input 'git commit -m "docs: a b"' | expect deny instructions-size-guard.sh "an instruction of 80 lines"
seq 1 40 > .apm/instructions/long.instructions.md; stage .apm/instructions/long.instructions.md
bash_input 'git commit -m "docs: a b"' | expect allow instructions-size-guard.sh "an instruction of 40 lines"
reset_index

echo "== apm-sync-guard"
cp -R "$project/.githooks" .githooks
stage components/tile.ts
bash_input 'git commit -m "fix: a b"' | expect allow apm-sync-guard.sh "no agent configuration staged"
mkdir -p .apm/instructions; printf -- '---\napplyTo: "**"\n---\n' > .apm/instructions/x.instructions.md; stage .apm/instructions/x.instructions.md
bash_input 'git commit -m "docs: a b"' | expect deny apm-sync-guard.sh "sources staged without a matching generated output"
g config core.hooksPath .githooks
bash_input 'git commit -m "docs: a b"' | expect allow apm-sync-guard.sh "git hooks enabled: pre-commit regenerates"
g config --unset core.hooksPath
rm -rf .githooks
reset_index

echo "== github-guard"
bash_input 'gh pr create --title "Add the kitchen dashboard" --body x' | expect ask github-guard.sh "open a pull request"
bash_input 'gh api -X PUT repos/o/r/pulls/3/merge' | expect ask github-guard.sh "merge through the API"
bash_input 'gh pr review 3 --approve' | expect deny github-guard.sh "approve"
bash_input 'gh api repos/o/r/pulls/3' | expect allow github-guard.sh "read a pull request"

echo "== verification"
printf 'export const a = 4\n' > components/tile.ts; stage components/tile.ts
bash_input 'git commit -m "fix: a b"' | expect deny verification-guard.sh "code commit without a passing gate"
record_run() { python3 -c 'import json, sys; print(json.dumps({"tool_name": "Bash", "tool_input": {"command": sys.argv[1]}, "tool_response": {"stdout": sys.argv[2]}, "cwd": sys.argv[3]}))' "$1" "$2" "$PWD" | "$hooks/verification-recorder.sh"; }
record_run 'bash .claude/skills/sdlc/scripts/gate.sh --no-e2e' "$(printf 'ok   npm test\nFAIL typecheck (exit 2)\n')"
bash_input 'git commit -m "fix: a b"' | expect deny verification-guard.sh "a failed gate is not recorded"
record_run 'bash .claude/skills/sdlc/scripts/gate.sh --no-e2e' "$(printf 'ok   npm test\nok   typecheck\nok   build\nok   raw colors\n')"
bash_input 'git commit -m "fix: a b"' | expect allow verification-guard.sh "code commit after the gate"
bash_input 'npm run deploy' | expect deny verification-guard.sh "deploy without e2e"
record_run 'bash .claude/skills/ha-e2e/scripts/run.sh' "$(printf 'exit 0, log: /tmp/x, screenshots: preview/out/e2e/\n')"
bash_input 'npm run deploy' | expect allow verification-guard.sh "deploy after e2e on this code"
bash_input 'npm run deploy -- --dry-run' | expect allow verification-guard.sh "dry run needs nothing"
g commit -q -m "fix: a b" -m "No-test: fixture"
bash_input 'git push origin feat' | expect deny verification-guard.sh "push without check-before-pr"
record_run 'bash .claude/skills/check-before-pr/scripts/check.sh' "$(printf '== result\nPASSED\n')"
bash_input 'git push origin feat' | expect allow verification-guard.sh "push after check-before-pr"
printf 'export const a = 5\n' > components/tile.ts
python3 -c 'import json, sys; print(json.dumps({"stop_hook_active": False, "cwd": sys.argv[1]}))' "$PWD" | expect deny verification-stop.sh "stop with unverified code"
python3 -c 'import json, sys; print(json.dumps({"stop_hook_active": True, "cwd": sys.argv[1]}))' "$PWD" | expect allow verification-stop.sh "second stop goes through"

echo
if [ -s "$failures" ]; then echo "FAILED: $(wc -l < "$failures") case(s)"; exit 1; fi
echo "all cases passed"
