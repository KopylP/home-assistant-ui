---
name: ha-pull-from-live
description: Use when checking whether the live Home Assistant dashboards differ from this repo, after someone edited a dashboard in the HA UI, or before a deploy that could overwrite manual changes.
---

# Pull from live (drift check)

The repo is the source of truth. UI edits in HA are overwritten on deploy, so check first.

## Steps

1. `scripts/drift.sh [outdir]` builds, then runs `npm run pull-from-live` (read-only: it reads each managed dashboard's `/config/.storage/lovelace.*` over ssh (`scripts/dashboards.ts` lists them: `bedroom-room` and the default Overview `lovelace`) and compares it, key order ignored, with `dist/dashboards/<key>.json`). On drift it also saves normalized `<key>.live.json`, `<key>.built.json` and `<key>.diff.patch` per dashboard into `outdir` (default a temp dir) and prints a short diff.
2. `bedroom: live matches the build` means nothing to do. A `DRIFT` line gives live and built card counts.
   For automations it reads `/config/automations.yaml` and compares only the `nocturne_*` ones (`docs/automations.md`): `DRIFT <id>` was edited in HA's editor, `not deployed yet` and `no longer in the repo` say what the next deploy does.
3. On drift, do not overwrite silently. Read `diff.patch` and tell the user what differs. If the UI change should be kept, port it into a component, dashboard or automation in this repo (with a test), rebuild and re-check; otherwise deploy deliberately.
4. To refresh the fixtures after a deliberate live change, copy the new `lovelace.*` into `fixtures/live/` and update the parity test.

Reading over ssh needs no manual-approval switch; any write does (`ha-deploy`).
