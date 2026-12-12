#!/usr/bin/env bash
# PreToolUse (Bash): a commit message follows sdlc, Commit rules: `type: summary` with a known type, English, up to 72 characters,
# no trailing period, a blank line before the body, no attribution lines (the owner's rule) and no model names.
# A message from a file or the editor is not read.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
[ -n "$(commit_dir "$command")" ] || exit 0
message="$(commit_message "$command")"
[ -n "$message" ] || exit 0

subject="$(printf '%s\n' "$message" | sed -n '1p')"
problems="$(printf '%s\n' "$subject" | awk '
  length($0) > 72 { print "- the subject is longer than 72 characters (" length($0) ")" }
  /\.$/ { print "- the subject ends with a period" }
  !/^(feat|fix|docs|chore|refactor|test|style|perf|build|revert)(\([a-z0-9-]+\))?!?: [^ ]/ {
    print "- the subject does not start with `type: ` (feat, fix, docs, chore, refactor, test, style, perf, build, revert)"
  }
  { rest = $0; sub(/^[a-z]+(\([^)]*\))?!?: /, "", rest); if (split(rest, words, " ") < 2) print "- one word does not say what changed" }')"

if [ "$(printf '%s\n' "$message" | wc -l)" -gt 1 ] && [ -n "$(printf '%s\n' "$message" | sed -n '2p')" ]; then
  problems="$problems
- no blank line between the subject and the body"
fi
not_english="$(english_problems "$message")"
[ -z "$not_english" ] || problems="$problems
$(printf '%s\n' "$not_english" | sed 's/^/- not English (quote UI text in «»): /')"
printf '%s\n' "$message" | grep -qiE '^[[:space:]]*(Co-Authored-By|Claude-Session):|Generated with \[?Claude' && problems="$problems
- an attribution line (Co-Authored-By, Claude-Session, Generated with): the owner's rule is no attribution in this repo"
mentions_model_name "$message" && problems="$problems
- it names a model"

problems="$(printf '%s\n' "$problems" | sed '/^$/d')"
[ -n "$problems" ] || exit 0
deny "Blocked: the commit message breaks the sdlc skill (Commit rules):" "Subject: $subject" "$problems" \
  "Rewrite it, for example \"fix: disco header keeps its title visible on phones\", with the why in a body after a blank line."
