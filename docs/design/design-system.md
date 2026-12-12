# Design system: the quality bar for every card

**Audience:** whoever designs, builds or reviews a card, a dashboard or the theme. The `ha-design-review` skill checks a change against
this page; `orient-guard.sh` asks you to read it before editing `components/`, `dashboards/`, `tokens/`, `theme/` or `assets/icons/`.
A rule that tooling checks names its check. A change that breaks a rule here either fixes it or records it under "Known debt".

## Principles

1. **Glanceable on a phone.** The phone (390 px) is the main screen. A card says what it is and what state it is in without a tap.
2. **The state is never a guess.** A tap shows its result at once, a device that does not answer says so, an unavailable device looks unavailable.
3. **One look.** Every value comes from `tokens/`; cards that do the same thing look the same. Dark only (`nocturne-brass`): calm surfaces, brass and gold accents.
4. **Nothing clipped, nothing hidden.** Every text and control is fully visible at every width, in every state.

## Tokens

- `tokens/index.ts` is the only place a raw color, radius, spacing or duration lives (`ha-change-theme-token`). `check-raw-values.sh` lists raw colors in
  `components/`, `behaviors/`, `dashboards/`, and `check-before-pr` runs it.
- Name a token by its role (`textSecondary`, `chipOff`), not its look (`grey2`). Reuse a role before adding one; a new role is listed below.

| Role | Tokens |
|---|---|
| Surfaces | `background` (page), `surface` (card), `control` and `chipOff` (buttons and chips at rest), `divider` |
| Text | `textPrimary`, `textSecondary`, `onAccent` (text on an accent fill) |
| Accent and state | `accent` (active, selected), `media` (playing), `printing`, `brass` (art outline), `glow`, `accentGlow` |
| Lamp and bulb art | `lampWarm`, `lampDark`, `lampOff`, `bulbDefault`, `bulbOff`, `bulbRing*`, `ring` |
| Shortcuts and ink | `swatch*`, `ink*`, `brightnessFallback` |
| Shape, space, motion | `radius.card` (28px), `space.cardPadding` (14px 16px), `motion.fadeMs` (650) |

## Color and contrast

- Text reaches **4.5:1** on its background, controls and meaningful graphics **3:1** (WCAG 2.2). `theme/contrast.test.ts` holds the pairs;
  a new text or control color adds its pair there.
- Off-state art (`lampOff`, `bulbOff`, about 1.5:1 on `surface`) is deliberately dim. It is decoration: the state is always also said in text.
- Color never carries a state alone: on/off/unavailable is in the label too (screen readers and colorblind eyes see the text).
- Dimming with `opacity` (labels 0.7, unavailable cards 0.45) lowers contrast: check the effective color stays readable.

## Typography

Use the sizes in use; a new size needs a reason in review.

| Use | Size / weight | Where |
|---|---|---|
| Panel title | 20px / 600 | `behaviors/views.ts` (`titleBlock`) |
| Tile name | 18px / 600 (16px in the compact printer row) | `switch-tile.ts`, `media-tile.ts`, `printer-tile.ts` |
| Subtitle, state | 14px, `textSecondary` or `accent` when active | `views.ts`, `printer-tile.ts` |
| Tile label | 13px, opacity 0.7 | `switch-tile.ts`, `media-tile.ts` |
| Chip, meta | 13px / 600, 12px | `disco-card.ts`, ink bars in `views.ts` |

Titles never truncate. The longest Ukrainian string a card can show fits at 390 px (for example «Немає відповіді», «3 з 3 увімкнено»).

## Layout and spacing

- Views are `sections` with `max_columns: 3`: one column on a phone (390), two on a tablet (820), three on a desktop (1440).
  The e2e run screenshots all three.
- Cards: `radius.card`, `surface`, padding `space.cardPadding` (tiles 16px). Gaps 6, 8 or 12 px. Wide art is capped and centered
  (the chandelier at 460 px) so fixed-size parts stay aligned.
- Tiles in a two-column grid keep one aspect ratio (`1 / 1.12`), so neighbors line up whatever their content.

## Touch targets

- A control is at least **44 × 44 px**, with at least 8 px between controls. Hold opens more-info; tap does the obvious action.
- A tap target never depends on a precise hit on a small icon: the whole tile or button is the target.

## States every card designs

A card that shows or controls an entity designs each state below, and the review looks at each (`docs/design/sync-pitfalls.md` explains why).

| State | What the owner sees |
|---|---|
| on / off | label «Увімкнено» / «Вимкнено», lit or dim art |
| pending (tapped, not confirmed) | the target state at once, same as confirmed |
| timed out (no answer in 6 s) | the real state and «Немає відповіді» |
| unavailable | «Недоступно» (or the device's own wording), card at opacity 0.45, taps ignored |
| unknown | a neutral label («Невідомо»), never a blank |
| entity missing from HA | the same as unavailable, never an error |
| bundle missing or stale | the card renders empty, never throws (`bundle/smoke.test.ts`) |
| group with some members off or gone | a count («1 з 3 увімкнено»), «Недоступна» when all are gone |

## Motion

Durations come from `tokens.motion` (fade 650 ms). Motion confirms a change; it never carries meaning on its own and never delays a label.

## Icons and art

Custom art is an SVG in `assets/icons/` with `{{placeholder}}` colors (`ha-add-icon`); standard icons are `mdi:` names. Glow and
gradients that apply only when lit belong to the on-only layer.

## Rendering traps (button-card)

Tests do not see these; the clip probe and a zoomed phone screenshot do (`ha-e2e`).

- A card whose `custom_fields` are all `position: absolute` has zero height: give it a height measured from its content, not a round number.
- Every nested button-card has its own `ha-card` with a rounded corner and `overflow: hidden`, which cuts the first glyph at a corner:
  set `border-radius: 0` on transparent inner cards.
- A unit test that repeats the CSS value you just wrote proves nothing about rendering.

## Components

A new component adds its row (`docs-sync-guard.sh` checks it).

| Component | File | What it is | States it designs |
|---|---|---|---|
| Switch tile | `components/switch-tile.ts` | Lamp art, name, label; tap toggles through the store | all of the state table |
| Media tile | `components/media-tile.ts` | Projector or player: label, volume and play-pause buttons | on/off/playing/paused/idle/unavailable/unknown |
| Printer tile | `components/printer-tile.ts` | Printer state and ink bars | idle/printing/stopped/unavailable/unknown, ink unknown («—») |
| Chandelier | `components/chandelier.ts` | Group art with one button per bulb, power, brightness, color shortcuts | group states, per-bulb states, members unknown (fallback list) |
| Disco card | `components/disco-card.ts` | Mode switch, effect chips, speed slider | on/off, selected effect |
| Round button | `components/round-button.ts` | A circular icon button used inside cards | at rest, pressed through button-card |
| Panel | `components/panel.ts` | The `nocturne_panel` template and transparent inner cards | none of its own |

## Known debt

Controls under 44 px, kept as they are until the owner asks for a visual change (`ha-design-review` reports new ones as failures):

- Chandelier color shortcuts and the color-wheel button: 34 px (`components/chandelier.ts`, `swatch` and the button after it).
- Media tile volume buttons: 38 px (`components/media-tile.ts`).
