---
name: ha-add-automation
description: Use when the owner wants Home Assistant to do something on its own - on a time, a state change, sunrise or sunset, a device turning on or off - or when adding, changing or removing an automation in this repo.
---

# Add an automation

The rules are `docs/automations.md` and ADR-0010: the repo owns only `nocturne_` automations and never touches the owner's others.

## Steps

1. **Pin the behavior with the owner** (`brainstorming`): when it fires, what it checks, what it does, and what must never happen
   (a light turned off while someone is in the room). Name the entities the dashboards already use.
2. **Scaffold:** `scripts/new.sh <kebab-name>` creates `automations/<name>.ts` and its test, and prints the wiring.
3. **Test first:** in `automations/<name>.test.ts` assert the triggers, conditions and actions the owner agreed (the exact entity,
   time and service), and that the id is `nocturne_<name>`. Run it and watch it fail.
4. **Write it** with `automation()`, `turnOn`/`turnOff` and the types in `automations/types.ts`; add a missing kind there with a test.
   Add it to `AUTOMATIONS` in `automations/index.ts`, and a new entity or service to `docker/ha-config/configuration.yaml`.
5. **Docs:** its row in `docs/automations.md`; an entry in `CHANGELOG.md` (`Added`: where and what happens, in the owner's words).
6. **Verify:** the gate, then the e2e run (`ha-e2e`): an `[automations]` problem means HA refused it, did not load it or lacks a service.
7. **Deploy** with `ha-deploy` (owner approval): run the drift check first; the dry run lists `save-automation` for it.

## Changing or removing one

- Change the module and its test; a changed `id` is a new automation (the old one is deleted on deploy): keep ids stable.
- Removing: delete the module, its entry in `AUTOMATIONS` and its row; the deploy deletes it from HA. Say so under `Removed`.
- The owner edited it in HA's UI: `npm run pull-from-live` shows the drift; port the edit into the repo before the next deploy.
