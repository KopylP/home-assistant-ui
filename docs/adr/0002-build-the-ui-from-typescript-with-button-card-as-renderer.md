# Build the UI from TypeScript with button-card as the renderer

- Status: Accepted
- Date: 2026-11-21
- Deciders: owner

## Context

Everything custom in the Home Assistant UI lived only inside HA: 56 `custom:button-card` cards with mostly unique inline styles
(30 of 32 style blobs unique in Bedroom), behavior as JavaScript strings copied per card, nothing tested or versioned.
Recorded on 2026-12-12 from the spec `docs/superpowers/specs/2026-11-21-ha-theme-library-design.md`.

## Decision

We write the theme, dashboards and cards as TypeScript: design values in `tokens/`, cards as typed functions in `components/`
that return button-card configs, dashboards in `dashboards/` that only compose them. button-card (vendored in HA `www/`) stays the renderer.

## Options considered

- **YAML first, no build**: simplest, but behavior stays in strings, untestable, weak parameters.
- **TypeScript generator, button-card as renderer**: typed, tested, one source of design values; needs a build. Chosen.
- **Native Lit components**: full control, but rewrites every card and adds frontend code to maintain. Overkill.

## Consequences

Cards are reusable and tested; a raw color outside `tokens/` is a defect. We inherit button-card's quirks (nested `ha-card` corners,
absolutely positioned fields with no height, see `docs/design/design-system.md`). Revisit if button-card stops being maintained.

## Updates
