---
description: "Rules for the SVG artwork"
applyTo: "assets/**"
---

# assets

Icons follow "Icons and art" in `docs/design/design-system.md`; add or change one with `ha-add-icon`.

- `mdi.ts` is the one list of standard icons, by role: cards and dashboards use `mdi.<role>`, never an `mdi:` name, and no two roles share an icon (`mdi.test.ts`). The e2e run checks each name exists in HA.
- Custom art is `icons/<name>.svg`, registered in `ICON_NAMES` in `index.ts` and drawn by `renderIcon`. One line, single quotes, a `viewBox` and no fixed size; every color a placeholder from `PLACEHOLDERS`, fed from tokens; no script, handlers, outside links or text (`index.test.ts`).
- Defs that apply only when lit belong to the on-only glow layer.
- SVGs are imported as text (esbuild loader, the plugin in `vitest.config.ts`, types in `svg.d.ts`).
