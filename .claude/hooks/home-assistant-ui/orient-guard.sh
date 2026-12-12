#!/usr/bin/env bash
# PreToolUse (Edit, Write): before changing a file, Claude has read the rules for it in this session (sdlc, Orient).
#   every file below a folder with rules -> the nearest AGENTS.md (or the CLAUDE.md that imports it), below the root
#   components/, dashboards/, tokens/, theme/, assets/icons/  -> docs/design/design-system.md (the design quality bar)
#   behaviors/, bundle/, scripts/deploy*, dashboards.ts, ha-ws.ts -> docs/design/sync-pitfalls.md (what must stay in step)
#   automations/, scripts/automation-sync.ts                    -> docs/automations.md (what the repo owns in HA)
# Tests are exempt. Once per session is enough: the transcript keeps the whole session. Only a real read counts (a tool call
# with the absolute path, or Claude Code loading the file), never a mention such as this guard's own message.
# APM deploys this script under .claude/hooks/, so the root comes from Claude Code or git, never from the script's path.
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

# was_read <absolute path>...: one of the files was read or loaded in this session.
was_read() {
  for path in "$@"; do
    grep -qF -e "\"file_path\":\"$path\"" -e "\"file_path\": \"$path\"" -e "Contents of $path" "$transcript" && return 0
  done
  return 1
}

guide=""
case "$relative" in
  *.test.ts) ;;
  components/*|dashboards/*.ts|tokens/*|theme/*|assets/icons/*) guide=docs/design/design-system.md; why="the design quality bar for every card" ;;
  behaviors/*|bundle/*|scripts/deploy*|scripts/dashboards.ts|scripts/ha-ws.ts) guide=docs/design/sync-pitfalls.md; why="what must stay in step and the check for each" ;;
  automations/*|scripts/automation-sync.ts) guide=docs/automations.md; why="which automations the repo owns and how they reach HA" ;;
esac
if [ -n "$guide" ] && [ -f "$root/$guide" ] && ! was_read "$root/$guide"; then
  deny "Blocked: $guide has not been read in this session, and it holds $why, which applies to $relative (sdlc, Orient)." \
    "Read $guide with the Read tool (once a session is enough), then make the change following it."
fi

# The rules of the folder (root AGENTS.md: rules for each folder live in its AGENTS.md, generated from .apm/instructions/).
dir="$(dirname -- "$file")"
folder=""
while [ "$dir" != "$root" ] && [ "${#dir}" -gt "${#root}" ]; do
  for name in AGENTS.md CLAUDE.md; do
    [ -f "$dir/$name" ] && { folder="$dir"; break 2; }
  done
  dir="$(dirname -- "$dir")"
done
[ -n "$folder" ] || exit 0
was_read "$folder/AGENTS.md" "$folder/CLAUDE.md" && exit 0
deny "Blocked: ${folder#"$root"/}/AGENTS.md has not been read in this session, and it holds the rules for $relative (root AGENTS.md: rules for each folder live in its AGENTS.md)." \
  "Read ${folder#"$root"/}/AGENTS.md with the Read tool first, then make the change following it. To change the rules themselves, edit .apm/instructions/."
