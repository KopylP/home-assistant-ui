---
name: ha-design-review
description: Use when designing or reviewing anything the owner sees on a dashboard - a new or changed card, layout, label, icon, color or theme - before building it and again before calling it done, or when a card looks wrong, cramped, clipped or inconsistent.
---

# Design review

The bar is `docs/design/design-system.md`; read it first. Part 1 runs before building (sdlc phase 4), part 2 on the rendered result (phase 8).
Report each item as pass, fail (with the screenshot or measurement) or not applicable.

## Part 1: before building

1. **Purpose.** One sentence: what the owner learns or does with this card at a glance, on a phone.
2. **States.** Fill the state table of the design system for this card: what it shows when on, off, pending, timed out, unavailable,
   unknown, missing, with the bundle missing, and for a group partly on. Every row has an answer, in real Ukrainian text.
3. **Consistency.** Which existing component does the same job? Reuse it or match its sizes, type, radius and spacing. A new look
   needs the owner's yes, ideally on a screenshot (`npm run preview` or the e2e run).
4. **Tokens.** List the tokens it uses; a new role goes into `tokens/index.ts` (`ha-change-theme-token`) with its contrast pair in
   `theme/contrast.test.ts`.
5. **Targets.** Every control at least 44 × 44 px, 8 px apart; tap does the obvious thing, hold opens more-info.
6. **Text.** The longest string each label can show, measured against 390 px; titles never truncate.

## Part 2: on the rendered result

Run the e2e check (`ha-e2e`), then:

1. Open `preview/out/e2e/<scenario>-phone.png` for **every** scenario, crop the changed card and enlarge it 3x (Pillow). Then tablet and desktop.
2. Run `.claude/skills/ha-e2e/scripts/probe.sh "<text>"` for each text the change added or moved; it exits 1 on a clip. Look at its crop.
3. Check against the design system: nothing clipped or overlapping, alignment with neighbors, type sizes from the table, state said in text
   and not color alone, unavailable dimmed, the timed-out hint in the `stuck` scenario.
4. Theme changes: the theme tour (`ha-e2e`, "Theme tour") with `--audit`; no stock-blue or light leftovers.
5. Write the findings down. A fail is fixed (measure first, `sdlc` "Bugs") or, with the owner's agreement, recorded under "Known debt" in the design system.

## Automated parts

`theme/contrast.test.ts` (contrast pairs), `check-raw-values.sh` (raw colors), `bundle/smoke.test.ts` (no template throws), the e2e
texts and console errors. They catch regressions; they do not replace looking.
