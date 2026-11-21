# HA theme and component library: design

Date: 2026-11-21. Status: awaiting approval.

## Intent and why

Everything custom in the user's Home Assistant (theme, dashboards, button-card components, helper packages,
later automations) currently lives only inside HA (`/config`, `.storage`). It is hard to maintain: 56
`custom:button-card` cards carry mostly unique inline styles (30 of 32 style blobs unique in Bedroom, 22 of 24 in
Overview), behavior is JavaScript strings inside YAML and copied per card (the chandelier member lookup 6 times,
the optimistic toggle in every switch card), nothing is tested, nothing is versioned.

Goal: move it into this repo as a **modular, typed, tested library** that builds the theme, dashboards and one
frontend bundle, and deploys them to HA. Adding a new component, room, icon or theme token must be a small,
obvious change.

## Goals

- One source of truth for design tokens; the HA theme is generated from them.
- Reusable components with typed parameters; dashboards are compositions of components.
- Behavior (JS) lives in real TypeScript modules with unit tests, not in YAML strings.
- Rebuilt dashboards look and behave the same as today (Bedroom, Overview). The theme is not buggy.
- `assets/` holds custom icons (SVG sources), registered in one place.
- Project skills and a `CLAUDE.md` so future work follows the same structure.

## Non-goals

- Rewriting cards as native web components (Lit). button-card stays the renderer.
- Automations in phase 1 (phase 2, when the user decides). `custom_components/investlab` is another repo; untouched.
- Syncing manual UI edits automatically. Drift is detected (pull-from-live skill), not merged.

## Anti-goals

- A pixel or behavior regression on the existing dashboards.
- Secrets in the repo (`secrets.yaml` is never copied; deploy credentials stay out of git).
- Deploy that stops or restarts HA.

## Constraints

- HA reachable over `ssh root@homeassistant.local`. Touching HA directly only when the user switches Claude Code to
  manual approval and says so. Back up `.storage/lovelace.*` before any deploy.
- Dashboards are storage mode today. They stay storage mode; the repo pushes the generated config via the Lovelace
  WebSocket API, so HA keeps running.
- button-card 7.0.1 (vendored in `www/`) evaluates `[[[ ]]]` strings, so shared behavior is exposed to cards through
  a single global namespace from our bundle.

## Approaches considered

- A. YAML-first, no build: simplest, but JS stays as strings, untestable, weak parameterization.
- B. TypeScript generator + behavior bundle, button-card as renderer. **Chosen.**
- C. Native Lit components replacing button-card: full control, but rewrites all 56 cards and adds frontend code to
  maintain. Overkill.

## Layout

```
tokens/        colors, radii, spacing, motion: the only place raw values live
theme/         generates themes/spalnia-dark.yaml from tokens
assets/icons/  SVG sources (lamp, chandelier, ...) using token placeholders
components/    lightToggle, switchTile, mediaTile, panel, ... (typed props -> button-card config)
behaviors/     pure TS: confirmedToggle, chandelierMembers, animation timing (+ unit tests)
dashboards/    bedroom.ts, overview.ts, map.ts: composition only, no styles or JS
packages/      disco.yaml and other helper packages, copied as is
automations/   phase 2
scripts/       build, deploy, pull-from-live
docs/          specs, ADRs
.claude/skills project skills (below)
CLAUDE.md      created with /init once the scaffold exists
```

Stack (my call): TypeScript, esbuild for the bundle, Vitest, `yaml` for output. Build output goes to `dist/`:
`dist/themes/*.yaml`, `dist/dashboards/*.json`, `dist/www/spalnia-ui.js`.

## Switch mechanic (the torchere nuance)

Tap switches the UI immediately; the real switch confirms later. Today this is `_optimistic` set in `tap_action`,
cleared as a side effect inside `custom_fields` rendering, with a 6 s fallback timer. Design:

- `confirmedToggle` is a pure state machine: `idle` -> `pending{target, at}` on tap -> `idle` when the real state
  equals the target (confirmed) or after the timeout (`timedOut`: UI falls back to the real state and shows a short
  "no response" hint). `unavailable` blocks taps. Repeated taps while pending flip the pending target.
- One `resolveDisplay(real, pending, now)` function feeds label, icon art and glow, so the three never disagree.
  No side effects in rendering; state transitions happen on tap and on state-change/timer events.
- The 650 ms fade animation is driven from the same display state change.
- The service call goes out on tap, immediately. `triggers_update` lists only the card's own entity.
- Unit tests with fake timers: confirm before timeout, timeout fallback, double tap, unavailable, state flips
  externally while pending.

## Deploy (my call)

`scripts/deploy` over ssh: copy `dist/www` to `/config/www`, theme to `/config/themes` then `frontend.reload_themes`,
dashboards via Lovelace WebSocket (`lovelace/config/save`) through the Supervisor proxy using `SUPERVISOR_TOKEN`
on the HA host, so no new secret is stored. Bump the resource `?v=` query on each deploy to defeat caching. Backup
first, verify after.

## Planned project skills (`.claude/skills/`, written with superpowers:writing-skills)

1. `ha-add-component`: new component end to end (tokens, props, test, docs entry, example in a dashboard).
2. `ha-add-room-dashboard`: compose a new room or dashboard from components and register it for deploy.
3. `ha-add-behavior`: new TS behavior with a pure core, tests and exposure to cards; includes the
   confirmed-toggle pattern.
4. `ha-add-icon`: add an SVG to `assets/icons`, tokenize colors, register, use in a component.
5. `ha-change-theme-token`: change or add a design token and regenerate the theme.
6. `ha-deploy`: backup, build, push, reload, verify; requires manual-approval mode.
7. `ha-pull-from-live`: read live HA state to detect drift against the repo and report it.

`CLAUDE.md` is generated with `/init` after the scaffold exists (on an empty repo it would record nothing).

## Phases

1. Scaffold, tokens, theme, assets, `confirmedToggle`, first components (torchere, chandelier), Bedroom dashboard,
   tests, skills, `CLAUDE.md`. Verify visually in HA before moving on.
2. Remaining components, Overview and Map dashboards, packages.
3. Automations (if the user wants them), further rooms.

## Left to the builder

Exact component prop shapes, naming, how the bundle namespace is exposed to `[[[ ]]]`, test layout, how the
visual comparison with the current dashboards is done.
