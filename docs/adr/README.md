# Architecture decision records

An ADR captures one significant decision: the context, what we chose, the alternatives and the consequences.
The code shows what we built; an ADR explains why, so the reasoning survives after the chat or the memory of it is gone.

## When to write one

Write an ADR when the decision is hard to reverse or shapes other work: how the UI is built and rendered, where behavior lives,
how state is shown and confirmed, how and what is deployed to Home Assistant, how rendering is tested, how the process is enforced.
Skip it for a new card, a token value, a refactor or anything easy to undo. The `write-adr` skill walks through it.

## Rules

- One decision per file, named `NNNN-imperative-title.md` (zero-padded number, lowercase, dashes). Start from [`template.md`](template.md).
- Status is `Proposed`, `Accepted`, `Deprecated` or `Superseded by ADR-NNNN`.
- Never change the Decision of an accepted ADR (`adr-guard.sh` blocks it). To change course, write a new ADR and mark the old one
  `Superseded by ADR-NNNN`, with a dated line under `Updates`.
- Short, in English; link code paths instead of copying code. Add the row below in the same commit (`docs-sync-guard.sh` checks it).

## Index

| ADR | Title | Status |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
| [0002](0002-build-the-ui-from-typescript-with-button-card-as-renderer.md) | Build the UI from TypeScript with button-card as the renderer | Accepted |
| [0003](0003-keep-card-behavior-in-one-tested-bundle.md) | Keep card behavior in one tested bundle | Accepted |
| [0004](0004-show-a-tap-at-once-and-let-the-device-confirm-it.md) | Show a tap at once and let the device confirm it | Accepted |
| [0005](0005-deploy-over-the-websocket-with-a-backup-and-the-repo-as-source-of-truth.md) | Deploy over the websocket with a backup, the repo as the source of truth | Accepted |
| [0006](0006-check-rendering-in-a-throwaway-home-assistant.md) | Check rendering in a throwaway Home Assistant | Accepted |
| [0007](0007-manage-the-agent-configuration-with-apm-and-enforce-it-with-hooks.md) | Manage the agent configuration with APM and enforce the process with hooks | Accepted |
| [0008](0008-keep-a-changelog-stamped-with-the-deploy-version.md) | Keep a changelog stamped with the deploy version | Accepted |
| [0009](0009-take-the-superpowers-skills-as-apm-dependencies.md) | Take the superpowers skills as APM dependencies | Accepted |
| [0010](0010-write-automations-as-typescript-and-own-only-the-prefixed-ones.md) | Write automations as TypeScript and own only the prefixed ones | Proposed |
