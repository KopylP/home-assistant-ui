---
description: "Rules for the design tokens"
applyTo: "tokens/**"
---

# tokens

`index.ts` is the only place raw colors, radii, spacing and durations live (`ha-change-theme-token`).

- Name a token by its role (`textSecondary`), not its look. A new role gets its row in the token table of `docs/design/design-system.md` (`docs-sync-guard.sh`).
- A text or control color has its contrast pair in `theme/contrast.test.ts`: 4.5:1 for text, 3:1 for controls and meaningful graphics.
- A changed value can change what the owner sees: a `Changed` changelog entry.
