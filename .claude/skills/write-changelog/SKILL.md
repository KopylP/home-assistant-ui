---
name: write-changelog
description: Use when a change the owner would see on the dashboards, or a step they must do in Home Assistant, is finished and about to be committed, or when asked to write, fix or review a changelog entry or to record a deploy.
---

# Write a changelog entry

`CHANGELOG.md` tells the owner what changed on the dashboards and what they must do about it (ADR-0008). It is not a commit log:
write what is different on the screen and what to do, never how the code was rearranged.

## When an entry is needed

| Change | Entry? |
|---|---|
| Something looks or behaves differently on a dashboard (a card, a label, a layout, the theme) | Yes |
| A step in HA before or after the deploy (a dashboard, helper or entity to create, a HACS card, a hard refresh) | Yes, `Setup required` |
| A bundle function, dashboard path, theme name, resource URL or entity a dashboard needs changes | Yes, `Contract changes` |
| A bug the owner could notice | Yes, `Fixed` |
| button-card or another vendored frontend dependency changes | Yes, `Dependencies` |
| Tests, refactoring, tooling, skills, hooks, docs | No: the commit says `No-changelog: <reason>` |

`changelog-guard.sh` blocks a commit of UI source (`components/`, `dashboards/`, `behaviors/`, `bundle/`, `tokens/`, `theme/`, `assets/`)
on a branch whose `## [Unreleased]` section is unchanged against `main`, unless the message has the trailer.

## Where it goes

At the top, under `## [Unreleased]` (create it when missing, directly under the file header). After a successful deploy,
`scripts/deploy.ts` renames it to `## [<deploy version>] - <date>`, the same id as the backup `rollback.sh` restores; commit that as
`docs: record deploy <version> in the changelog`. Never write a version by hand.

Categories, in this order, empty ones left out: `Setup required` → `Contract changes` → `Added` → `Changed` → `Fixed` → `Removed` → `Dependencies`.

## Detailed categories

Every field is filled; write `none` when one does not apply.

```
### Setup required
- **Dashboard `kitchen`**: required, before the deploy
  - Where: Settings, Dashboards in Home Assistant
  - Do: create a dashboard with the URL `kitchen`; the deploy only saves its config
  - When: before the deploy
```

```
### Contract changes
- **Bundle: `NocturneUI.switchLabel` takes the card** (breaking | compatible)
  - Before: `switchLabel(hass, entity)`
  - After: `switchLabel(hass, card, entity)`
  - Affects: pages opened before the deploy show empty labels
  - Migration: hard refresh on every device (also under Setup required)
```

A contract is anything outside the code that something else depends on: `window.NocturneUI` names and arguments (the stored dashboards
call them), dashboard `url_path`s, the theme name, the bundle's resource URL, entity ids the dashboards need, and `.env` variables.

## Short categories

One line, starting with where on the dashboards it is, in bold; the effect first, no file or function names; quote Ukrainian UI text in «».

```
### Changed
- **Bedroom, torchere**: the label says «Немає відповіді» when the plug does not answer in 6 s.

### Fixed
- **Bedroom, disco**: the title and the power button were hidden on phones.

### Dependencies
- button-card 7.0.1 → 7.1.0 (vendored in HA `www/`).
```

`Added` is a new card, dashboard or capability; `Changed` the same thing looking or behaving differently; `Removed` names what replaces it.

## Checking

`npx tsx scripts/changelog.ts validate` checks headings (`[Unreleased]` first, deploy versions with a matching date, none in the future,
no duplicate), the categories and their order, no empty category, every field of a detailed entry, `(breaking)` or `(compatible)`,
one-line short entries with a bold place, and no "refactored" or "cleaned up". `changelog-guard.sh` runs it on every commit that stages
`CHANGELOG.md`, and `check-before-pr` runs it too.

## Common mistakes

| Mistake | Fix |
|---|---|
| "Updated the chandelier" | Say what the owner sees differently, and where |
| A renamed `NocturneUI` function only under `Changed` | A breaking `Contract changes` entry, and a hard refresh under `Setup required` |
| A new dashboard listed only under `Added` | Also `Setup required`: it must exist in HA before the deploy |
| A version written by hand | Leave `[Unreleased]`; the deploy stamps it |
| An entry for a refactor or a new test | Remove it; use the `No-changelog:` trailer |
