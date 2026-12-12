---
name: ha-change-theme-token
description: Use when changing or adding a color, radius, spacing or motion value in the Home Assistant theme, or when a raw hex color or pixel value is about to be written into a component or dashboard.
---

# Change a theme token

`tokens/index.ts` is the only place raw values live. `theme/build-theme.ts` maps tokens to HA theme variables; components read tokens directly.

## Steps

1. For a value that appears in the HA theme: update the expected variable in the test or fixture first (`theme/build-theme.test.ts` compares against `fixtures/live/themes/spalnia-dark.yaml`; update that fixture only when the live theme is meant to change). Run it and watch it fail.
2. Change or add the token in `tokens/index.ts`; map new theme variables in `buildTheme()`.
3. A text or control color: add or update its pair in `theme/contrast.test.ts` (4.5:1 for text, 3:1 for controls); a new role gets its row in `docs/design/design-system.md` (`docs-sync-guard.sh` checks it).
4. Components import `tokens` (`const c = tokens.color`); never type a hex string in `components/` or `dashboards/`.
5. `scripts/verify.sh` (tests, typecheck, build); `scripts/check-raw-values.sh` lists raw colors outside `tokens/`. The theme is `dist/themes/nocturne-brass.yaml`.
6. Deploying is `ha-deploy`; the theme reloads through `frontend.reload_themes`.
