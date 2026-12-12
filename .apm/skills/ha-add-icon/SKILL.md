---
name: ha-add-icon
description: Use when a card needs a new or different icon - a Material (mdi) icon for a control or badge, or a custom SVG illustration - or when an mdi name or an inline SVG string appears in a card, a dashboard or its JavaScript.
---

# Add an icon

The rules are "Icons and art" in `docs/design/design-system.md`. A control or a device badge takes a Material icon by role; the lit
object itself (a lamp, a chandelier) is custom SVG art.

## A Material (mdi) icon

1. Look in `assets/mdi.ts` first: a role that means the same thing is reused, even if another icon looks nicer here.
2. A new meaning is a new role: `name: 'mdi:<icon>', // what it means`. Find the name in HA's icon picker; `assets/mdi.test.ts` fails if
   two roles share an icon.
3. Use it as `mdi.<role>`; a component that takes an icon types the parameter `MdiIcon`. Never write an `mdi:` name in a card.
4. Size and color by the control (the design system table); an icon-only control gets a `tooltip`.
5. `npm test`, then the e2e run: an `[icons]` problem means HA does not know the name.

## Custom SVG art

0. `scripts/new.sh <kebab-name>` creates `assets/icons/<name>.svg` with placeholder colors and prints the `assets/index.ts` wiring; `scripts/verify.sh` runs the full gate.
1. Add the name to `ICON_NAMES` and the template map in `assets/index.ts`, and the failing test to `assets/index.test.ts` (on state uses the on color, off state the off color, no `{{` left, unknown name throws). Run it and watch it fail.
2. Create the SVG on one line with single quotes, a `viewBox` and no width or height. Replace every color with a placeholder from `PLACEHOLDERS`: `{{brass}}`, `{{dark}}`, `{{glow}}`, `{{shade}}`, `{{reader}}`, `{{glowLayer}}`. A new color key goes into `PLACEHOLDERS`, `IconColors`/`IconState` and `renderIcon`, with matching tokens in `tokens/index.ts`. `assets/index.test.ts` checks the file.
3. Gradients and other `defs` that only apply when lit belong in the on-only glow layer, so the off state carries none.
4. SVGs are imported as text (esbuild loader, and the `svg-as-text` plugin in `vitest.config.ts`); typing comes from `assets/svg.d.ts`.
5. Use it from a component through `renderIcon` (build time) or from `behaviors/views.ts` (runtime, state dependent). `npm test` and `npm run build`.

