# Show a tap at once and let the device confirm it

- Status: Accepted
- Date: 2026-11-21
- Deciders: owner

## Context

Smart plugs and bulbs confirm a command a second or more later. Without feedback a tap looks ignored; the live cards faked it with an
`_optimistic` flag set on tap and cleared as a side effect of rendering, with a 6 s fallback timer per card.
Recorded on 2026-12-12 from the 2026-11-21 spec and `behaviors/confirmed-toggle.ts`.

## Decision

A tap shows the target state at once (pending). The pending state ends when the real state equals the target or after
`CONFIRM_TIMEOUT_MS` (6000 ms); after a timeout the card shows the real state and «Немає відповіді». An unavailable entity ignores taps.
The state machine is pure (`behaviors/confirmed-toggle.ts`); one store per page (`behaviors/toggle-store.ts`) is shared by every card
that shows the same entity. Rendering never changes toggle state: only a tap and the scheduled refresh do.

## Options considered

- **Show only the real state**: always true, but a tap looks dead for a second or more.
- **Optimistic per card**: instant, but cards disagree and a rendering side effect clears state at random times.
- **Shared optimistic store with confirm and timeout**: instant and consistent. Chosen.

## Consequences

Every card that controls an entity goes through the store; `docs/design/sync-pitfalls.md` lists the cases the tests cover
(double tap, external flip, unavailable while pending, a device that never answers). Revisit the 6 s if a slow device needs more.

## Updates
