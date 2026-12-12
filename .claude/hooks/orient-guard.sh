#!/usr/bin/env bash
# PreToolUse (Edit, Write): before changing a file, Claude has read the rules for it in this session (sdlc, Orient).
#   components/, dashboards/, tokens/, theme/, assets/icons/  -> docs/design/design-system.md (the design quality bar)
#   behaviors/, bundle/, scripts/deploy*, dashboards.ts, ha-ws.ts -> docs/design/sync-pitfalls.md (what must stay in step)
# Tests are exempt. Once per session is enough: the transcript keeps the whole session. Only a real read counts (a tool call
# with the absolute path, or Claude Code loading the file), never a mention such as this guard's own message.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

file="$(hook_field tool_input.file_path)"
transcript="$(hook_field transcript_path)"
[ -n "$file" ] && [ -r "$transcript" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null)}"
[ -n "$root" ] || exit 0
root="$(CDPATH='' cd -- "$root" && pwd)"
case "$file" in "$root"/*) ;; *) exit 0 ;; esac
relative="${file#"$root"/}"

was_read() {
  grep -qF -e "\"file_path\":\"$1\"" -e "\"file_path\": \"$1\"" -e "Contents of $1" "$transcript"
}

case "$relative" in
  *.test.ts) exit 0 ;;
  components/*|dashboards/*.ts|tokens/*|theme/*|assets/icons/*) guide=docs/design/design-system.md; why="the design quality bar for every card" ;;
  behaviors/*|bundle/*|scripts/deploy*|scripts/dashboards.ts|scripts/ha-ws.ts) guide=docs/design/sync-pitfalls.md; why="what must stay in step and the check for each" ;;
  *) exit 0 ;;
esac
[ -f "$root/$guide" ] || exit 0
was_read "$root/$guide" && exit 0
deny "Blocked: $guide has not been read in this session, and it holds $why, which applies to $relative (sdlc, Orient)." \
  "Read $guide with the Read tool (once a session is enough), then make the change following it."
