#!/usr/bin/env bash
# Runs the e2e check without Docker (a cloud session that cannot pull the Home Assistant image): Home Assistant from PyPI
# in a venv, with the same test config and dist files the Docker setup mounts, on 127.0.0.1:18123, then scripts/e2e/run.ts
# with the project's Playwright. Prints the runner's output; run.sh calls it and adds the summary.
#   E2E_NATIVE_DIR  where the venv, the config and the log live (default ~/.cache/nocturne-e2e)
#   PW_CHROMIUM     the Chromium binary when the installed one does not match the project's Playwright
# Leaves Home Assistant running for probe.sh; stop it with `native.sh --stop`.
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
set +e

dir="${E2E_NATIVE_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/nocturne-e2e}"
url=http://127.0.0.1:18123
pidfile="$dir/hass.pid"
stop() { [[ -f "$pidfile" ]] && kill "$(cat "$pidfile")" 2>/dev/null; rm -f "$pidfile"; sleep 3; }
[[ "${1:-}" == --stop ]] && { stop; echo "stopped"; exit 0; }

mkdir -p "$dir/config/www" "$dir/config/themes"
if [[ ! -x "$dir/venv/bin/hass" ]]; then
  py="$(command -v python3.13 || command -v python3)"
  echo "installing Home Assistant from PyPI into $dir/venv (once)"
  "$py" -m venv "$dir/venv" && "$dir/venv/bin/pip" install -q --upgrade pip && "$dir/venv/bin/pip" install -q homeassistant || exit 1
fi

scripts/fetch-button-card.sh && npm run --silent build || exit 1
config="$(cat docker/ha-config/configuration.yaml; printf '\nhttp:\n  server_host: 127.0.0.1\n  server_port: 18123\n')"
# A changed test config needs a restart; the dist files are read per request and the runner reloads the theme.
if [[ "$config" != "$(cat "$dir/config/configuration.yaml" 2>/dev/null)" ]]; then stop; printf '%s\n' "$config" > "$dir/config/configuration.yaml"; fi
cp dist/themes/*.yaml "$dir/config/themes/"
[[ -f "$dir/config/automations.yaml" ]] || echo '[]' > "$dir/config/automations.yaml"
cp dist/www/nocturne-ui.js preview/vendor/button-card.js "$dir/config/www/"

if ! curl -sf "$url/manifest.json" > /dev/null; then
  nohup "$dir/venv/bin/hass" -c "$dir/config" > "$dir/hass.log" 2>&1 &
  echo $! > "$pidfile"
  echo "started Home Assistant $("$dir/venv/bin/hass" --version), log: $dir/hass.log"
fi

if [[ -z "${PW_CHROMIUM:-}" && -x /opt/pw-browsers/chromium ]]; then export PW_CHROMIUM=/opt/pw-browsers/chromium; fi
HA_URL="$url" npx tsx scripts/e2e/run.ts
