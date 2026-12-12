---
name: ha-deploy
description: Use when pushing the built theme, dashboards, frontend bundle or the repo's automations to the live Home Assistant, or when asked to deploy, release or publish changes to HA.
---

# Deploy to Home Assistant

This touches the live HA. Do it only when the owner has switched Claude Code to manual approval and said so, then run with `HA_MANUAL_APPROVED=1`. Without it `npm run deploy` refuses.

## Steps

Scripts are in `scripts/` next to this file; run them from anywhere. Long output goes to a temp log and only a summary is printed.

0. One-time: the HA ssh add-on's own token has no Core API access, so create a long-lived access token (HA profile, Security) and put `HA_TOKEN=...` in the git-ignored `.env`. `scripts/check-access.sh` verifies ssh, the token and the websocket (read-only).
1. Run the e2e check first (`ha-e2e`, `../ha-e2e/scripts/run.sh`) on exactly the tree you deploy, and read its screenshots (`ha-design-review`, part 2); it is not part of the preflight. `verification-guard.sh` refuses a deploy whose tree has no passing e2e run. Then `scripts/preflight.sh` (read-only): tests, typecheck, build, the deploy plan and the drift check. Show the plan and the drift line to the user.
2. Show the owner the `## [Unreleased]` section of `CHANGELOG.md`, and do its `Setup required` steps in order with them (some must happen before the deploy). Get the owner's go for the real run, then `HA_MANUAL_APPROVED=1 scripts/deploy.sh --go` (it re-runs the preflight first; `ha-live-guard.sh` asks the owner to confirm).
3. It backs up `/config/.storage/lovelace*` and `/config/automations.yaml` into `/config/.storage/backup-<version>/`, copies `nocturne-ui.js` and the theme, bumps the resource `?v=` so browsers drop the cached bundle, saves each dashboard, saves the repo's `nocturne_*` automations through HA's config API and deletes those that left the repo (never any other automation, ADR-0010), checks HA loaded them, and reloads themes, in that order. Websocket traffic goes through `ssh root@homeassistant.local 'nc homeassistant 8123'` because the HA ssh server forbids port forwarding. A failed HA call aborts the deploy. HA is never restarted.
4. On success `scripts/deploy.ts` renames `## [Unreleased]` in `CHANGELOG.md` to the deploy version (the backup id). Commit it: `docs: record deploy <version> in the changelog`.
5. Ask the owner to hard-refresh and check the cards. Then `ha-pull-from-live` should report no drift.

## Rollback

Find the version to return to in `CHANGELOG.md` (each deployed section is named by its backup id). `HA_MANUAL_APPROVED=1 scripts/rollback.sh <version>` copies `/config/.storage/backup-<version>/lovelace*` and `automations.yaml` back over ssh; then reload automations in HA. Do this only when the user asks. It does not roll back the bundle or theme files.

The websocket path is covered by a local test (`scripts/ha-ws.test.ts`) and has completed real deploys; if a step fails, stop and report the error rather than retrying blindly.
