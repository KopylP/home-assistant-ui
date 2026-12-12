# Automations as code and icon rules: design

Owner's ask (2026-12-12): write Home Assistant automations through this repo in the future, and have rules for icons.
Decisions taken with the owner: automations are TypeScript like the dashboards; the repo owns only its own automations.

## Automations

- `automations/`: typed builders (`automation()`, `turnOn`, `turnOff`, the types of HA's 2024.10+ syntax), the registry
  `AUTOMATIONS` (empty until the owner asks for the first one), checks (`automationProblems`). Built to `dist/automations.json`.
- Ownership (ADR-0010): ids `nocturne_*`. The deploy saves them through the config API, deletes prefixed ones that left the repo,
  and never touches another automation; it backs up `automations.yaml` first and fails if HA did not load what it saved.
- Checks: builder rules and registry consistency (unit), entities in the test HA (unit), services in the test HA and a probe that
  HA really runs (e2e), the live copy against the build (`pull-from-live`).
- Process: `ha-add-automation` skill with a scaffold, `automations.instructions.md`, `docs/automations.md`, hooks extended to
  `automations/` (test, docs, changelog, orient, verification).

## Icons

- `assets/mdi.ts`: Material icons by role; cards never write an `mdi:` name; one meaning, one icon; e2e checks each name exists in HA.
- SVG art: registered, one line, single quotes, `viewBox` and no fixed size, placeholder colors only, nothing executable.
- "Icons and art" in the design system holds the rules; `ha-add-icon` covers both kinds.

## Not in scope

No automation is written yet: the first one comes from the owner. The Docker e2e entrypoint change is unverified in the cloud session
(the HA image cannot be pulled there); the native run covers the same checks.
