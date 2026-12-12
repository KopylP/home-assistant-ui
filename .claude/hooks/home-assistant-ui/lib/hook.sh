# Shared helpers for the guards. Source it first: it reads the hook input from stdin once.
# A guard ends with `deny` (blocks the call, the reason goes to Claude), `ask` (the owner confirms), `note` (adds context) or by exiting 0.
# Ported from the signal-feed hooks (ADR-0007); keep the parsing helpers in step when fixing a bug in either.

HOOKS_DIR="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
HOOK_INPUT="$(cat)"

# Prints a field of the hook input by dotted path (`tool_input.command`), or nothing.
hook_field() {
  printf '%s' "$HOOK_INPUT" | python3 -c '
import json, sys
value = json.load(sys.stdin)
for key in sys.argv[1].split("."):
    value = value.get(key) if isinstance(value, dict) else None
print("" if value is None else value, end="")' "$1" 2>/dev/null
}

deny() {
  printf '%s\n' "$@" >&2
  exit 2
}

ask() {
  python3 -c '
import json, sys
print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "ask", "permissionDecisionReason": sys.argv[1]}}))' "$*"
  exit 0
}

# Adds context for Claude without blocking (for example, a check that could not run).
note() {
  python3 -c '
import json, sys
print(json.dumps({"hookSpecificOutput": {"hookEventName": sys.argv[1], "additionalContext": sys.argv[2]}}))' "$(hook_field hook_event_name)" "$*"
  exit 0
}

# Splits a shell command into simple commands, one per line, without redirections, leading assignments and wrappers (`env`, `sudo`).
# Quoted text and heredoc bodies are blanked, so a commit message that mentions `git push` is never read as a command.
simple_commands() {
  printf '%s\n' "$1" | awk -f "$HOOKS_DIR/lib/blank-quotes.awk" | sed -E \
    -e 's/[0-9]*>&[0-9-]+//g' \
    -e 's/&>>?[[:space:]]*[^[:space:];|&()]+//g' \
    -e 's/[0-9]*(>>?|>\||<<?<?-?)[[:space:]]*[^[:space:];|&()]*//g' |
    tr ';|&()`' '\n\n\n\n\n\n' | awk '
    {
      while (NF > 0 && ($1 ~ /^[A-Za-z_][A-Za-z0-9_]*=/ || $1 == "sudo" || $1 == "env" || $1 == "command" || $1 == "time" || $1 == "nohup" || $1 == "exec")) {
        $1 = ""
        $0 = $0
      }
      if (NF > 0) { $1 = $1; print }
    }'
}

# Prints one line per git invocation: `<dir> <subcommand> <args...>`, where <dir> is the `-C` directory or `.`.
git_invocations() {
  simple_commands "$1" | awk '
    $1 == "git" {
      dir = "."; i = 2
      while (i <= NF) {
        if ($i == "-C") { dir = $(i + 1); i += 2 }
        else if ($i == "-c") i += 2
        else if ($i ~ /^-/) i++
        else break
      }
      if (i > NF) next
      line = dir
      for (j = i; j <= NF; j++) line = line " " $j
      print line
    }'
}

# Prints the arguments of every invocation of a program (`gh`, `ssh`, `npm`), one invocation per line.
invocations_of() {
  simple_commands "$2" | awk -v program="$1" '
    { name = $1; sub(/.*\//, "", name) }
    name == program { $1 = ""; sub(/^ /, ""); print }'
}

# Prints the directory of the first `git commit` in the command, or nothing when there is none.
commit_dir() {
  git_invocations "$1" | awk '$2 == "commit" { print $1; exit }'
}

current_branch() {
  git -C "$1" symbolic-ref --quiet --short HEAD 2>/dev/null
}

# True when the text names a Claude model (sdlc: no model names in commits, code or titles).
mentions_model_name() {
  printf '%s\n' "$1" | grep -qiE 'claude[ -](opus|sonnet|haiku|fable)'
}

# True when the command's commit message carries the trailer with a reason, for example `No-changelog: internal only`.
has_trailer() {
  printf '%s\n' "$2" | grep -qiE "(^|[[:space:]\"'])$1:[[:space:]]*[^[:space:]\"']"
}

# Prints the staged files of the repository in the current directory, optionally filtered by `--diff-filter`.
staged_files() {
  git diff --cached --name-only ${1:+--diff-filter=$1}
}

# Prints the values of command-line options with the shell quoting removed (lib/option-value.awk): option_values <command> <names>
# [<names whose value "-" means the heredoc>] [<key>, for `-f key=value`]. Several values are separated by a blank line.
option_values() {
  printf '%s' "$1" | awk -v names="$2" -v stdin="${3:-}" -v key="${4:-}" -f "$HOOKS_DIR/lib/option-value.awk"
}

# Prints the message of the first `git commit` in the command (`-m`, `--message`, `-F -` with a heredoc), or nothing
# when it comes from a file or the editor.
commit_message() {
  printf '%s' "$1" | awk 'BEGIN { RS = "\001" } { if (match($0, /git( +-[Cc] +[^ ]+)* +commit( |$)/)) printf "%s", substr($0, RSTART) }' |
    awk -v names="-m --message" -v stdin="-F --file" -f "$HOOKS_DIR/lib/option-value.awk"
}

# Prints the lines of a text with Cyrillic outside quotes: the history and the docs are English (root AGENTS.md, Language).
english_problems() {
  printf '%s\n' "$1" | LC_ALL=C awk -v CYR="$(printf '[\320-\323][\200-\277]')" '
    { line = $0; gsub(/\302\253[^\302]*\302\273|"[^"]*"|`[^`]*`/, "", line); if (line ~ CYR) print $0 }'
}
