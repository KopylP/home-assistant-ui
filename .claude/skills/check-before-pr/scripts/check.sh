#!/usr/bin/env bash
# Pre-PR gate: unit tests, typecheck, build, raw colors, changelog rules, hook tests, forbidden files in the diff.
# Run from anywhere inside the repository. Prints PASSED or FAILED last; exit 1 if any check fails. The e2e check is separate (ha-e2e).
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1

fail=0
step() { printf '\n== %s\n' "$1"; }
quiet() { local log; log="$(mktemp)"; if "$@" > "$log" 2>&1; then echo ok; else tail -25 "$log"; fail=1; fi; rm -f "$log"; }

changed="$( { git diff --name-only origin/main...HEAD 2>/dev/null; git diff --name-only; git diff --cached --name-only; git ls-files --others --exclude-standard; } | sort -u)"

step "unit tests (npm test)"
quiet npm test
step "typecheck"
quiet npm run typecheck
step "build"
quiet npm run build
step "raw colors outside tokens/"
bash .claude/skills/ha-change-theme-token/scripts/check-raw-values.sh || fail=1
step "changelog rules"
npx --no-install tsx scripts/changelog.ts validate CHANGELOG.md || fail=1

if printf '%s\n' "$changed" | grep -qE '^(\.apm/|\.claude/|\.githooks/|apm\.)'; then
  step "hook tests"
  bash .apm/tests/guards.test.sh > /dev/null 2>&1 || { bash .apm/tests/guards.test.sh | grep FAIL; fail=1; }
  echo "done"
  step "agent configuration matches .apm/ (apm audit)"
  if command -v apm > /dev/null 2>&1; then
    apm audit --ci --no-policy > /dev/null 2>&1 && echo "no drift" || { echo "drift: run bash .githooks/apm-sync.sh and commit the result"; fail=1; }
  else
    echo "skipped: APM is not installed (pip install apm-cli==<apm_version in apm.lock.yaml>)"
  fi
else
  step "hook tests (skipped: the agent configuration is unchanged)"
fi

step "forbidden files in the diff"
forbidden='(^|/)\.env($|\.)|^fixtures/live/|(^|/)secrets\.yaml$|^dist/|^preview/|(^|/)\.storage/'
hits="$(printf '%s\n' "$changed" | grep -E "$forbidden" | grep -v '\.example$' || true)"
if [ -n "$hits" ]; then echo "Forbidden files changed:"; echo "$hits"; fail=1; else echo none; fi

step "result"
if [ "$fail" -eq 0 ]; then echo "PASSED"; else echo "FAILED"; fi
exit "$fail"
