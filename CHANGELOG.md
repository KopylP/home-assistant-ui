# Changelog

What changed on the dashboards and what the owner must do about it. Newest first. Not a commit log: only changes someone using the
dashboards or deploying them would notice are listed.

Entries go under `## [Unreleased]` in the same commit as the change. A successful deploy renames that section to its deploy version,
`## [20261212154500] - 2026-12-12`, the same id as the backup `rollback.sh` restores (ADR-0008).
Categories, in order: Setup required, Contract changes, Added, Changed, Fixed, Removed, Dependencies. Templates and rules: the
`write-changelog` skill (`.claude/skills/write-changelog/SKILL.md`). History before 2026-12-12 is in the git log.

## [Unreleased]

### Setup required
- **Hard refresh on every device**: required, after the deploy
  - Where: every browser and the HA app that shows the dashboards
  - Do: reload without cache (pull to refresh in the app), so the page loads the new bundle
  - When: after the deploy

### Contract changes
- **Bundle: new `NocturneUI.switchOn`, `NocturneUI.groupAvailable`; `NocturneUI.discoTitle` takes the card** (compatible)
  - Before: `discoTitle(hass)`; no `switchOn` or `groupAvailable`
  - After: `discoTitle(hass, card?)`, `switchOn(hass, card, entity)`, `groupAvailable(hass, card)`
  - Affects: a page that still runs the old bundle renders the new media tile, disco card and chandelier controls empty
  - Migration: hard refresh on every device (under Setup required)

### Added
- **Automations**: automations written in this repo (ids «nocturne_…») go live with each deploy; automations made in HA's editor are never changed or deleted. None exist yet.

### Changed
- **Bedroom, chandelier**: when every bulb is unavailable the art, power button and controls dim and ignore taps; color shortcuts show their names («Тепле біле», «Усі кольори») on hover.
- **Bedroom, unavailable devices**: the name and «Недоступно» stay readable in grey; only the art and the buttons dim.
- **Bedroom, disco**: effect chips are 44 px tall; a selected effect is filled while the mode plays and outlined while it is off; the slider is called «Швидкість».
- **Bedroom, disco and Freestyle**: a tap shows the new state at once and «Немає відповіді» after 6 s without an answer, like the other tiles; Freestyle's buttons dim and ignore taps while it is off.
- **Bedroom**: the printer moved under the torchere and Freestyle, so on a tablet both columns are about the same height; panels no longer show a hand cursor where a tap does nothing.

### Fixed
- **Bedroom, Freestyle**: an unknown or buffering state shows «Невідомо» or «Завантажує», never a blank.
