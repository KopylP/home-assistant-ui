---
name: ha-add-icon
description: Use when adding or changing a custom SVG icon or illustration for a Home Assistant card, or when an inline SVG string appears in card YAML or JavaScript.
---

# Add an icon

Custom artwork lives in `assets/icons/<name>.svg`, never inline in card config.

## Steps

0. `scripts/new.sh <kebab-name>` creates `assets/icons/<name>.svg` with placeholder colors and prints the `assets/index.ts` wiring; `scripts/verify.sh` runs the full gate.
1. Add the name to `IconName` and the template map in `assets/index.ts`, and the failing test to `assets/index.test.ts` (on state uses the on color, off state the off color, no `{{` left, unknown name throws). Run it and watch it fail.
2. Create the SVG. Replace every color with a placeholder: `{{brass}}`, `{{dark}}`, `{{glow}}`, `{{shade}}`, `{{reader}}`, `{{glowLayer}}`. Use `IconColors`/`IconState` in `assets/index.ts` for new color keys and add matching tokens in `tokens/index.ts`.
3. Gradients and other `defs` that only apply when lit belong in the on-only glow layer, so the off state carries none.
4. SVGs are imported as text (esbuild loader, and the `svg-as-text` plugin in `vitest.config.ts`); typing comes from `assets/svg.d.ts`.
5. Use it from a component through `renderIcon` (build time) or from `behaviors/views.ts` (runtime, state dependent). `npm test` and `npm run build`.

Plain Material icons stay as `mdi:` names; only custom art goes here.
