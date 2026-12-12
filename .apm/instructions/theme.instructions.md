---
description: "Rules for the generated Home Assistant theme"
applyTo: "theme/**"
---

# theme

`build-theme.ts` maps tokens to HA theme variables for `dist/themes/nocturne-brass.yaml`; no literal values here. `contrast.ts` holds the WCAG check the contrast test uses.

- The theme is dark only. Test first in `build-theme.test.ts` (it compares with `fixtures/live/themes/` when that snapshot exists).
- For a theme change run the theme tour with `--audit` (`ha-e2e`): no stock-blue or light leftovers on HA's own screens.
- Renaming the theme is a breaking `Contract changes` entry: views name it, and the old file stays in HA until removed.
