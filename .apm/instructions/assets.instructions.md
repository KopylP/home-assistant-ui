---
description: "Rules for the SVG artwork"
applyTo: "assets/**"
---

# assets

Custom art is `icons/<name>.svg` with `{{placeholder}}` colors, registered in `index.ts` and rendered by `renderIcon` (`ha-add-icon`). Standard icons stay `mdi:` names.

- Every color is a placeholder fed from tokens; defs that apply only when lit belong to the on-only glow layer.
- SVGs are imported as text (esbuild loader, the plugin in `vitest.config.ts`, types in `svg.d.ts`).
