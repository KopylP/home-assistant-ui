# Deploy over the websocket with a backup, the repo as the source of truth

- Status: Accepted
- Date: 2026-11-21
- Deciders: owner

## Context

Dashboards are in storage mode in HA. The first plan used the ssh add-on's `SUPERVISOR_TOKEN`, which turned out to have no Core
API access, and the HA ssh server forbids port forwarding. Recorded on 2026-12-12 from the spec, `scripts/deploy.ts` and `README.md`.

## Decision

The repo is the source of truth: a deploy overwrites the managed dashboards (`scripts/dashboards.ts`). `scripts/deploy.ts` backs up
`/config/.storage/lovelace*` to `backup-<version>`, copies the bundle and theme, bumps the resource `?v=`, saves each dashboard with
`lovelace/config/save` and reloads themes, over `ssh ... 'nc homeassistant 8123'` with a long-lived `HA_TOKEN` from `.env`.
It never restarts HA, and a real run needs `HA_MANUAL_APPROVED=1` after the owner switched Claude Code to manual approval.

## Options considered

- **YAML-mode dashboards**: files instead of storage, but a migration of the live setup and no UI editing at all.
- **Storage mode, pushed over the websocket**: HA keeps running, UI edits stay possible but are overwritten. Chosen, with a drift check.

## Consequences

Manual UI edits are lost on the next deploy unless ported first (`ha-pull-from-live`). Rollback restores dashboards from the backup,
not the bundle or theme files. The deploy version names the backup and, since ADR-0008, the changelog section.

## Updates
