#!/usr/bin/env bash
# PreToolUse (Bash): what we write about the project is English (root AGENTS.md, Language). Added lines with Cyrillic are blocked unless
# it is text the dashboards show: a TypeScript string literal, or quoted text in prose («...», "...", `...`, **...** in Markdown).
# Data files (JSON, YAML, SVG) and CHANGELOG.md are not checked.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
dir="$(commit_dir "$command")"
[ -n "$dir" ] || exit 0
cd "$dir" && cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

found="$(git diff --cached -U0 --diff-filter=ACMR | LC_ALL=C awk -f "$HOOKS_DIR/lib/english-only.awk" | head -10)"
[ -n "$found" ] || exit 0
deny "Blocked: added lines are not English (root AGENTS.md, Language: English for code, comments, docs, skills and commits; Ukrainian only in what the dashboards show):" \
  "$found" \
  "Write it in English. Quote UI text in «» (or keep it in a TypeScript string literal); a comment is always English."
