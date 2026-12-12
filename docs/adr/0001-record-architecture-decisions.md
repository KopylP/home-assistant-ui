# Record architecture decisions

- Status: Accepted
- Date: 2026-12-12
- Deciders: owner

## Context

The first design (`docs/superpowers/specs/2026-11-21-ha-theme-library-design.md`) made several hard-to-reverse choices, but they lived
only in a spec and in chat. A later change, by the owner or an agent, could undo one without knowing why it was made.

## Decision

We record each significant decision as an ADR in `docs/adr/`, following the rules in `docs/adr/README.md` and the `write-adr` skill.
The decisions of the first design are recorded as ADR-0002 to ADR-0006, dated when they were made.

## Options considered

- **ADRs in the repo**: versioned with the code, read by people and agents; a little writing per decision.
- **Specs only**: already there, but a spec mixes plans, options and leftovers, and is not updated when a decision changes.

## Consequences

A reader finds why the UI is built the way it is. Specs and plans stay as working documents; an ADR outlives them.

## Updates
