---
description: "Rules for the throwaway test Home Assistant"
applyTo: "docker/**"
---

# docker

A throwaway Home Assistant (official image) and a Playwright runner for the e2e check (ADR-0006, `ha-e2e`).

- Only fake data: never real tokens, `.env` contents or anything from the live HA. HA listens on `127.0.0.1:18123` only.
- Every entity a dashboard uses is defined in `ha-config/configuration.yaml`, driven by an `input_boolean` so a scenario can switch it on, off or unavailable. Entity ids follow the slug of the `name` (`dashboards/sync.test.ts` checks it).
- `configuration.yaml` includes `automations.yaml` like a real HA; the runner starts it empty. A service an automation calls must exist here too.
