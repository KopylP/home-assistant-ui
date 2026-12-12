# Home Assistant UI

The `nocturne-brass` theme, dashboards, custom `button-card` components and shared card behavior for a personal
[Home Assistant](https://www.home-assistant.io/), written as TypeScript and built into files that are pushed to a live
instance.

> **Status:** personal project. The repo is the source of truth for the UI: dashboards are overwritten on every deploy.

## Features

- **One source of design values.** Colors, radii and spacing live in `tokens/` and feed both the HA theme and the cards.
- **Cards as functions.** Each card is a typed function in `components/` that returns a `custom:button-card` config; dashboards only compose them.
- **No logic in YAML.** Card behavior (optimistic toggles that confirm after the device answers, group state, fade animations) is pure, tested TypeScript, shipped as one browser bundle.
- **Responsive layouts.** The bedroom view is one column on phones, two on tablets and three on wide screens.
- **Safe deploys.** A dry run, an approval gate, a backup before every write, and a drift check against the live dashboards.
- **Real-HA end-to-end checks.** A throwaway Home Assistant in Docker renders the dashboards with simulated device states and takes screenshots.

## How it works

One set of sources produces three build outputs in `dist/`:

| Output | Built from | Goes to HA as |
|---|---|---|
| `themes/nocturne-brass.yaml` | `tokens/`, `theme/build-theme.ts` | a theme file |
| `dashboards/<url_path>.json` | `dashboards/`, `components/` | a Lovelace dashboard config |
| `www/nocturne-ui.js` | `bundle/`, `behaviors/` | a Lovelace module resource (`window.NocturneUI`) |

Cards never contain logic. Their `[[[ ]]]` templates call `window.NocturneUI.*`, and a missing or stale bundle makes
them render empty instead of throwing. `button-card` itself stays vendored in HA's `www/`.

Two dashboards are managed: `bedroom-room` and the default Overview (`lovelace`, tabs "Спальня" and "Робоча кімната").

## Requirements

- Node.js 24 or newer and npm
- Docker, for the end-to-end checks only
- `ssh` access to the Home Assistant host (`root@homeassistant.local` by default, override with `HA_SSH_HOST`) and a long-lived access token, for deploys only

## Getting started

```bash
npm install
npm test            # unit tests
npm run typecheck   # strict tsc
npm run build       # writes dist/
```

For a local look without touching a real Home Assistant:

```bash
npm run e2e         # needs Docker; screenshots land in preview/out/e2e/
```

## Commands

| Command | What it does |
|---|---|
| `npm test` | Vitest; one file: `npx vitest run behaviors/confirmed-toggle` |
| `npm run typecheck` | Strict TypeScript check |
| `npm run build` | Builds the theme, dashboards and bundle into `dist/` |
| `npm run verify` | Tests, typecheck and build in one go |
| `npm run e2e` | Builds, then runs the Docker end-to-end check (`npm run e2e:down` removes it) |
| `npm run preview` | Quick Docker-free render with a fake `hass` (misses nested native cards) |
| `npm run deploy -- --dry-run` | Prints the deploy plan and touches nothing |
| `npm run pull-from-live` | Read-only drift check of the live dashboards against the build |
| `npm run ha-check` | Read-only check that the HA connection and token work |
| `bash .claude/skills/sdlc/scripts/gate.sh` | The verification gate: tests, typecheck, build, raw colors, then e2e (`--no-e2e` to skip it) |
| `bash .claude/skills/check-before-pr/scripts/check.sh` | The pre-push check: the gate without e2e, the changelog rules, hook tests, forbidden files |
| `npx tsx scripts/changelog.ts validate` | Checks `CHANGELOG.md` against the `write-changelog` rules |

## Project structure

```
tokens/       design values: colors, radii, spacing, motion
theme/        tokens -> HA theme variables
components/   card functions returning button-card configs
dashboards/   views composed from components
behaviors/    pure TypeScript logic with tests (confirmed toggle, fades, group members)
bundle/       the browser runtime that exposes window.NocturneUI
assets/       SVG artwork with {{placeholder}} colors
scripts/      build, deploy, drift check, preview and the e2e runner
docker/       throwaway test Home Assistant and the Playwright runner image
fixtures/     optional, git-ignored local snapshot of your live config for parity tests
docs/         design system, sync pitfalls, ADRs, lessons, specs and plans (docs/README.md)
.claude/      Claude Code skills (lifecycle, scaffolding, deploy) and the hooks that enforce the process
CHANGELOG.md  what changed on the dashboards, per deploy
```

## Development process

Every change follows the `sdlc` skill (`.claude/skills/sdlc/SKILL.md`): design against the
[design system](docs/design/design-system.md), test first, the verification gate, a look at the phone screenshots, a review of the
[synchronization pitfalls](docs/design/sync-pitfalls.md), docs, a [changelog](CHANGELOG.md) entry and, for a hard-to-reverse choice,
an [ADR](docs/adr/README.md). Hooks in `.claude/hooks/` enforce the rules and ask before anything writes to the live Home Assistant.

## Testing

- **Unit tests** cover the theme, behaviors, views, components and dashboards. `bundle/smoke.test.ts` evaluates every card
  template of every managed dashboard against a fake `hass`. `dashboards/sync.test.ts` checks that the dashboards, the bundle and the
  test Home Assistant agree, and `theme/contrast.test.ts` holds the contrast pairs of the design system. If you keep a snapshot of your live config in `fixtures/live/` (git-ignored), extra parity
  tests check that the built dashboards match it in card order, entity, name and tap action; without it they are skipped.
- **End-to-end** (`npm run e2e`) starts the official Home Assistant image with template entities driven by
  `input_boolean`s, deploys `dist/` into it through the same websocket code as the real deploy, and opens the dashboard at
  phone, tablet and desktop widths in several scenarios: everything off, everything on, a switch that never confirms, and
  unavailable devices. Missing texts and browser errors fail the run. Scenarios live in `scripts/e2e/scenarios.ts`.

## Deployment

Deploys write to a live Home Assistant, so they are gated:

1. `npm run verify` and `npm run e2e` pass, and `npm run pull-from-live` shows no unexpected drift.
2. `npm run deploy -- --dry-run` shows the plan: backup, bundle, theme, resource version, dashboards, theme reload.
3. A real run needs `HA_MANUAL_APPROVED=1` and `HA_TOKEN`:

   ```bash
   HA_MANUAL_APPROVED=1 npm run deploy
   ```

After a successful run the deploy renames `## [Unreleased]` in `CHANGELOG.md` to its version; commit that.
Each deploy backs up `/config/.storage/lovelace*` to `/config/.storage/backup-<version>/` first, bumps the bundle's resource
version so browsers drop their cache, and never restarts Home Assistant. A failed HA call aborts the deploy. Dashboards are
stored in HA, so manual edits in its UI are overwritten by the next deploy.

The HA ssh server forbids port forwarding, so the websocket runs over `ssh root@homeassistant.local 'nc homeassistant 8123'`.

## Configuration

Local secrets live in a git-ignored `.env` at the repo root:

```bash
# Long-lived access token: HA profile, Security tab
HA_TOKEN=...

# Optional: ssh target of the Home Assistant host (default root@homeassistant.local)
HA_SSH_HOST=root@homeassistant.local
```

Nothing sensitive belongs in git: tokens and the host live in `.env`, a snapshot of your real config in `fixtures/live/` (both git-ignored), and `docker/` and the e2e scenarios contain only fake data for the throwaway container.

## Troubleshooting

- **Cards show no art or labels after a deploy.** The page was open before the bundle was registered. Hard-refresh
  (Cmd+Shift+R; restart the app on a phone).
- **`npm run ha-check` says `HA_TOKEN is not set`.** Add `HA_TOKEN=...` to the git-ignored `.env` at the repo root.
- **A fresh test Home Assistant redirects `/lovelace` to its own Home dashboard.** Expected on an empty install; the e2e run
  uses the `bedroom-room` dashboard for that reason.
