# Lessons

**Audience:** whoever runs the `sdlc` skill. Orient reads this page; the **Improve** phase writes to it.

Each change leaves the next one easier: a mistake made once is turned into the cheapest durable thing that stops it happening again.

## The Improve phase

1. **Collect the signals of this change:** the owner corrected you, a review finding was fixed, a hook blocked a command, a test, the gate
   or the e2e run failed, a screenshot showed what the tests missed, something took long to rediscover.
2. **Apply the bar.** Would someone working from the current tree repeat it without a record? If not, record nothing and say so.
3. **Take the first form that holds:**
   1. a hook in `.apm/hooks/` with cases in `.apm/tests/guards.test.sh` (a command that breaks a written rule);
   2. a test (unit, `dashboards/sync.test.ts`, `bundle/smoke.test.ts`, an e2e scenario or expected text);
   3. a rule in `docs/design/design-system.md`, a row in `docs/design/sync-pitfalls.md` or a line in a folder rule (`.apm/instructions/`);
   4. a step in a skill in `.apm/skills/`;
   5. a lesson below, for reasoning none of the above can carry.
4. **Edit small:** add or change one entry; never rewrite a page whole.
5. **Keep it lean:** at most 20 lessons. A lesson that repeats failed as a note: promote it and delete it here.

## Lessons

- **2026-12, disco header (three fixes in a row).** Each fix passed the unit tests and the e2e run, and each was still wrong on the phone:
  zero height, then a clipped first glyph, then a clipped subtitle. Trying values until it looked right cost three commits. Measure the
  element and its clipping ancestors first (clip probe), one measured hypothesis per change, and judge by the phone screenshot zoomed 3x.
  Promoted to: the rendering traps in `design-system.md` and the visual-bug steps of `sdlc` and `ha-e2e`.
- **2026-12, `npm ci` fails on Linux with the committed lock file** (`@emnapi/*` missing; the lock was written on macOS). Use
  `npm install` without committing the lock change, and say so in the report.
