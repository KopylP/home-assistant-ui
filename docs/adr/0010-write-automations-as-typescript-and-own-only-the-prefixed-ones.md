# Write automations as TypeScript and own only the prefixed ones

- Status: Accepted
- Date: 2026-12-12
- Deciders: owner

## Context

The owner wants to write Home Assistant automations through this repo, next to the dashboards that show the same devices. The live HA
already has automations made in its UI, and HA's own integrations add more (blueprints, `custom_components/investlab`, which belongs to
another repo). HA keeps UI-editable automations in `/config/automations.yaml`, loaded by `automation: !include automations.yaml`, and
offers a config API (`POST` and `DELETE /api/config/automation/config/<id>`, as of 2026.2) that validates one automation, writes it into
that file without touching the others, and reloads only it. The HA ssh server forbids port forwarding, so HTTP to Core runs over the
stdio of `ssh host 'nc homeassistant 8123'`, like the websocket (ADR-0005).

## Decision

We write automations as typed TypeScript in `automations/`, built by `automation()` into `dist/automations.json` in HA's 2024.10+
syntax (`triggers`, `conditions`, `actions`). The repo owns exactly the automations whose `id` starts with `nocturne_`: the deploy
saves each through the config API after backing up `automations.yaml`, deletes a `nocturne_` automation that left the repo, and never
reads, changes or deletes any other. Aliases and descriptions are Ukrainian (the owner reads them in HA); ids are English snake_case.

## Options considered

- **TypeScript builders (chosen)**: types and tests like the dashboards, one place for entity ids, checks against the test HA; the YAML
  HA shows is generated, so an edit in HA's UI is drift.
- **YAML files copied into `/config/automations/`**: close to HA's docs, but no types or tests, and a package split needs a
  `configuration.yaml` change and a restart.
- **Own the whole `automations.yaml`**: simplest to deploy, but it would wipe the owner's UI-made automations.
- **Node-RED or AppDaemon**: more power, but another runtime to host and nothing the dashboards share.

## Consequences

- An automation gets the same process as a card: a test first, a sync check that its entities exist in the test HA, an e2e run that HA
  accepts it, a changelog entry, and a deploy only with the owner's approval.
- A `nocturne_` automation edited in HA's UI is overwritten by the next deploy: `npm run pull-from-live` reports it first (ADR-0005).
- The deploy depends on `automation: !include automations.yaml` (HA's default); it fails with that instruction when HA does not load
  the saved automation.
- `rollback.sh` restores `automations.yaml` from the backup too, and reloads automations.
- Revisit if automations outgrow the trigger, condition and action types here, or need code that HA's YAML cannot express.

## Updates

<!-- Append dated notes only (YYYY-MM-DD: note). Never rewrite the sections above after acceptance. -->
