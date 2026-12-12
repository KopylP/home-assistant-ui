# Automations as code and icon rules: implementation plan

Spec: `docs/superpowers/specs/2026-12-12-automations-and-icon-rules-design.md`

## Tasks

1. Icons: tests first (`assets/mdi.test.ts`, SVG rules in `assets/index.test.ts`), then `assets/mdi.ts`, components use roles, the e2e
   `[icons]` check, design system "Icons and art", `assets.instructions.md`, `ha-add-icon`.
2. ADR-0010 and its index row.
3. Automations: tests first (`automations/define.test.ts`, `automations/sync.test.ts`, `scripts/automation-sync.test.ts`,
   `scripts/ha-rest.test.ts`, `scripts/deploy.test.ts`), then the builders, the registry, the build output, `ha-rest.ts`, the deploy,
   the drift check and `rollback.sh`.
4. Test HA: `automation: !include automations.yaml`, probe helpers; `scripts/e2e/automations.ts` in the e2e run.
5. Hooks extended to `automations/`, with cases in `guards.test.sh`.
6. Docs: `docs/automations.md`, sync pitfalls R8 and R9, README, instructions, skills (`ha-add-automation`, `ha-deploy`,
   `ha-pull-from-live`, `ha-e2e`), changelog.

## Review Focus

- Nothing may delete or change an automation whose id does not start with `nocturne_`.
- A deploy with no repo automations makes no write to `automations.yaml`.
