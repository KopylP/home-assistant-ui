#!/usr/bin/env bash
# PreToolUse (Bash): the GitHub rules of the `sdlc` skill, for `gh` commands and their `gh api` equivalents.
#   deny: approving a pull request, a model name in a pull request
#   ask:  opening or merging a pull request (only when the owner asks)
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
case "$command" in *gh*) ;; *) exit 0 ;; esac

pr_create='Open a pull request: the sdlc skill opens one only when the owner asks.'
pr_merge='Merge a pull request: merging is the owner'\''s decision; the sdlc skill merges only after the owner confirms.'

api_method() {
  method=GET
  while [ $# -gt 0 ]; do
    case "$1" in
      -X|--method) printf '%s\n' "${2:-GET}" | tr '[:lower:]' '[:upper:]'; return ;;
      -X*) printf '%s\n' "${1#-X}" | tr '[:lower:]' '[:upper:]'; return ;;
      --method=*) printf '%s\n' "${1#--method=}" | tr '[:lower:]' '[:upper:]'; return ;;
      -f|-F|--field|--raw-field|--input) method=POST ;;
    esac
    shift
  done
  echo "$method"
}

api_path() {
  while [ $# -gt 0 ]; do
    case "$1" in
      -X|--method|-f|-F|--field|--raw-field|--input|-H|--header|-q|--jq|-t|--template|--hostname|--cache|-p|--preview) shift 2 ;;
      -*) shift ;;
      *) printf '%s\n' "${1#/}"; return ;;
    esac
  done
}

invocations_of gh "$command" | {
  ask_reason=""
  while read -r group action args; do
    set -f
    # shellcheck disable=SC2086 # plain words: quoted text is already blanked
    set -- $args
    set +f
    case "$group $action" in
      "pr review") case " $* " in *" --approve "*|*" -a "*) deny "Blocked: never approve a pull request yourself (sdlc)." ;; esac ;;
      "pr create") ask_reason="$pr_create" ;;
      "pr merge") ask_reason="$pr_merge" ;;
      api*)
        [ "$(api_method "$action" "$@")" = GET ] && continue
        case "$(api_path "$action" "$@")" in
          */pulls/*/reviews*) case "$command" in *APPROVE*) deny "Blocked: never approve a pull request yourself (sdlc)." ;; esac ;;
          */pulls/*/merge|*/auto_merge*|*/merges) ask_reason="$pr_merge" ;;
          */pulls) ask_reason="$pr_create" ;;
        esac ;;
    esac
  done
  if [ "$ask_reason" = "$pr_create" ] && mentions_model_name "$command"; then
    deny "Blocked: the pull request names a model (sdlc: no model names in titles or descriptions)."
  fi
  [ -z "$ask_reason" ] || ask "$ask_reason"
}
