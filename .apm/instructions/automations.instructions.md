---
description: "Rules for the automations the repo owns"
applyTo: "automations/**"
---

# automations

Home Assistant automations as typed TypeScript (ADR-0010). The guide is `docs/automations.md`; add one with `ha-add-automation`.

- The repo owns only ids that start with `nocturne_`: build every automation with `automation()` (`define.ts`), never a literal config. No code may read, change or delete another automation.
- One module per automation, listed in `AUTOMATIONS` (`index.ts`), with its test (`<name>.test.ts`) and its row in `docs/automations.md`.
- HA 2024.10+ syntax, typed in `types.ts`; a new trigger, condition or action kind is typed there with a test, never cast.
- Ids English snake_case; `alias` and `description` Ukrainian (the owner reads them in HA), aliases unique.
- Every entity exists in the test HA (`sync.test.ts`, pitfall R3); every service exists there too (the e2e run).
- An automation changes the owner's home: a changelog entry under `Added` or `Changed`, and the e2e run before a deploy.
