# Automations

Home Assistant automations written in this repo (ADR-0010). Add one with the `ha-add-automation` skill.

## What the repo owns

Exactly the automations whose `id` starts with `nocturne_`; `automation()` in `automations/define.ts` adds the prefix. Everything else in
HA (made in its UI, by blueprints or by other integrations such as `investlab`) is the owner's: no script reads, changes or deletes it.

| Automation | File | What it does | Entities |
|---|---|---|---|

None yet. A new automation adds its row (`docs-sync-guard.sh`).

## How one is written

- One module per automation, `automations/<name>.ts`, exporting the result of `automation({ id, alias, description, triggers, conditions?, actions, mode? })`,
  listed in `AUTOMATIONS` in `automations/index.ts`.
- HA 2024.10+ syntax, typed in `automations/types.ts`: `triggers` (`trigger: 'state'`), `conditions`, `actions` (`action: 'light.turn_on'`).
  A kind not typed yet is added there with a test. `turnOn` and `turnOff` pick the service from the entity's domain.
- `id`: English snake_case, without the prefix. `alias` and `description`: Ukrainian, the owner reads them in HA's automation list;
  the alias names the device and the effect («Торшер: вимкнути вночі»). Aliases are unique: HA names the entity after the alias.
- Entity ids are the ones the dashboards use; a new one is also defined in the test HA (pitfall R3).
- `mode`: `single` unless the automation must restart (`restart`, for a timer that a new trigger extends) or queue.

## Checks

| Check | Where |
|---|---|
| Builder rules: prefix, snake_case id, non-empty alias and description, a trigger and an action | `automations/define.test.ts` |
| Unique ids and aliases; every entity exists in the test HA | `automations/sync.test.ts` |
| What the automation does: its triggers, conditions and actions | `automations/<name>.test.ts` |
| HA accepts it, loads it, and every service it calls exists; a probe automation really runs | e2e run (`[automations]` problems, `scripts/e2e/automations.ts`) |
| The live copy was not edited in HA's UI | `npm run pull-from-live` |

## How it reaches HA

`npm run build` writes `dist/automations.json`. The deploy (`ha-deploy`) backs up `/config/automations.yaml`, saves each automation through
HA's config API (`POST /api/config/automation/config/<id>`, which validates, writes and reloads only it), deletes `nocturne_` automations
that left the repo, and fails unless HA loaded every one. That needs `automation: !include automations.yaml` in HA's
`configuration.yaml` (HA's default). `rollback.sh` restores `automations.yaml` from the backup.
A `nocturne_` automation edited in HA's UI is overwritten by the next deploy: port the edit into the repo first.
