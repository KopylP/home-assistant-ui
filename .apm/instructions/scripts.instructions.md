---
description: "Rules for the build, deploy, drift and e2e scripts"
applyTo: "scripts/**"
---

# scripts

Node scripts run with `tsx`. The build bundles `artifacts.ts` with esbuild first, because plain node cannot import SVGs.

- `deploy.ts` writes to the live HA (ADR-0005): it refuses without `HA_MANUAL_APPROVED=1`, backs up first, never restarts HA, and the bundle and its resource version go before the dashboards (`planDeploy`, tested in `deploy.test.ts`). After a successful run it stamps `## [Unreleased]` in `CHANGELOG.md` with its version.
- Websocket traffic goes over `ssh ... 'nc homeassistant 8123'` with `HA_TOKEN` from `.env`; the ssh add-on's `SUPERVISOR_TOKEN` has no Core access.
- `dashboards.ts` is the one list of managed dashboards; shell scripts read it through `list-dashboards.ts`, never a copy.
- `changelog.ts` holds the `write-changelog` rules; change its tests with them.
- `e2e/` runs inside the Docker runner against the test HA only; scenarios and expected texts live in `e2e/scenarios.ts`.
