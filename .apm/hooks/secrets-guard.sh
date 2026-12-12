#!/usr/bin/env bash
# PreToolUse (Bash): a commit never carries secrets or personal data (root AGENTS.md; sdlc, Commit rules).
#   files: .env, fixtures/live/ (a snapshot of the real HA config), secrets.yaml, HA .storage, dist/, preview/ (screenshots), keys
#   added lines: a Home Assistant access token (a JWT), a filled HA_TOKEN, an email, a phone number, a private network address
# Placeholders pass: example.com/.invalid/.test addresses, 192.0.2.x, 127.0.0.1 and the test container's own data. No bypass.
set -u
. "$(dirname -- "$0")/lib/hook.sh"

command="$(hook_field tool_input.command)"
dir="$(commit_dir "$command")"
[ -n "$dir" ] || exit 0
cd "$dir" && cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

forbidden='(^|/)\.env($|\.)|^fixtures/live/|(^|/)secrets\.yaml$|(^|/)\.storage/|^dist/|^preview/|(^|/)id_(rsa|ed25519)|\.pem$|\.key$'
files="$(staged_files ACMR | grep -E "$forbidden" | grep -v '\.example$' || true)"
[ -z "$files" ] || deny "Blocked: these files must never be committed (secrets, the live config, build output or screenshots):" "$files" \
  "Unstage them with: git restore --staged <file>"

hits="$(git diff --cached -U0 --no-color --no-ext-diff --diff-filter=ACMR | awk '
  function report(kind, value) { print "- " file ": " kind " " substr(value, 1, 40) }
  /^\+\+\+ / { file = substr($0, 7); next }
  !/^\+/ { next }
  {
    line = substr($0, 2)
    if (match(line, /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/)) report("access token", substr(line, RSTART, RLENGTH))
    if (match(line, /HA_TOKEN=[A-Za-z0-9_.-]+/) && substr(line, RSTART + 9, RLENGTH - 9) !~ /^(\.\.\.|xxx+|<.*|your.*|dummy.*|test.*|fake.*)$/ && RLENGTH > 25) report("token value", substr(line, RSTART, RLENGTH))
    rest = line
    while (match(rest, /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z][A-Za-z]+/)) {
      value = substr(rest, RSTART, RLENGTH); rest = substr(rest, RSTART + RLENGTH)
      domain = tolower(value); sub(/.*@/, "", domain)
      if (domain !~ /(^|\.)(example\.(com|org|net)|invalid|test|example|localhost|local|users\.noreply\.github\.com|anthropic\.com)$/) report("email", value)
    }
    rest = line
    while (match(rest, /\+[1-9][0-9 ()-]+[0-9]/)) {
      value = substr(rest, RSTART, RLENGTH); rest = substr(rest, RSTART + RLENGTH)
      digits = value; gsub(/[^0-9]/, "", digits)
      if (length(digits) >= 10 && length(digits) <= 15 && digits !~ /1234567|0000000/) report("phone", value)
    }
    rest = line
    while (match(rest, /(^|[^0-9.])(192\.168|10)\.[0-9]+\.[0-9]+(\.[0-9]+)?/)) {
      value = substr(rest, RSTART, RLENGTH); rest = substr(rest, RSTART + RLENGTH); sub(/^[^0-9]/, "", value)
      if (value ~ /^(192\.168\.[0-9]+\.[0-9]+|10\.[0-9]+\.[0-9]+\.[0-9]+)$/) report("private address", value)
    }
  }' | sort -u)"

[ -z "$hits" ] && exit 0
deny "Blocked: the commit adds what looks like a secret or personal data:" "$hits" \
  "Replace each value with a placeholder (HA_TOKEN=..., someone@example.com, 192.0.2.10) and stage the files again. A real token must be revoked in HA."
