---
name: ha-e2e
description: Use before a deploy, after changing a card, the bundle or the layout, or when a card looks wrong in HA, to render the dashboards in a real Home Assistant in Docker with simulated device states and look at screenshots.
---

# End-to-end check in a test Home Assistant

`docker/` holds a throwaway Home Assistant (official image) with every entity the dashboards use, driven by `input_boolean`s, and a runner image (Playwright and Chromium). The runner deploys `dist/` into that HA through the same websocket code as the real deploy (`scripts/ha-ws.ts`), then opens the dashboard at phone, tablet and desktop widths in several device scenarios and checks the page.

## Steps

1. `scripts/run.sh` builds, starts a test HA, runs the runner and prints the summary; screenshots land in `preview/out/e2e/<scenario>-<phone|tablet|desktop>.png` (git-ignored). Read the PNGs to judge the layout. It uses Docker when Docker is running; otherwise, or with `E2E_NATIVE=1` (a cloud session that cannot pull the HA image), `scripts/native.sh` runs Home Assistant from PyPI on `127.0.0.1:18123` with the same config and files, and the project's Playwright with the system Chromium (`PW_CHROMIUM`, found at `/opt/pw-browsers/chromium` in cloud sessions). The summary says which (`mode:`); the native HA may be another version than Docker's `stable`, so say so in the report. `native.sh --stop` stops it.
2. Scenarios live in `scripts/e2e/scenarios.ts` (`all-off`, `all-on`, `stuck` for a switch that never confirms, `unavailable`). Add a scenario there and its expected texts in `EXPECT_TEXT`.
3. Home Assistant 2026.2 and later reload a dashboard page once, a few seconds after it opens, which wipes a pending tap: checks that depend on page memory wait for `waitUntilSettled` (`scripts/e2e/settle.ts`) first.
4. Failures are listed in `preview/out/e2e/problems.txt` and make the run exit 1: missing texts (a broken or missing bundle shows up as missing labels), browser console errors, the unconfirmed-tap check (pending target at once, "Немає відповіді" after 6 s), `[icons]` (an mdi name that HA does not know) and `[automations]` (HA refused, did not load or did not run an automation, or one calls a service the test HA lacks; `scripts/e2e/automations.ts`).
5. `scripts/clean.sh` removes the containers and the test HA storage (`docker compose down -v`).

The test user and password in `scripts/e2e/ha-auth.ts` exist only inside the throwaway container. Never put real tokens, `.env` contents or data from the live HA into `docker/`, the scenarios or the screenshots. HA is published on `127.0.0.1:18123` only.

The fast, Docker-free renderer (`npm run preview`) uses fake HA stubs and misses nested HA cards; prefer this skill.

## Judging what the screenshots show

The full checklist is part 2 of `ha-design-review`. A run that exits 0 is recorded by `verification-recorder.sh`; a deploy needs one on the same tree.

- The run checks texts and console errors only. It cannot see a letter cut off, a title pushed out of a card or a missing button. You must look.
- Look at the phone screenshot, not only desktop, and zoom into the card you changed (crop and enlarge 3-5x with Pillow). Both the desktop view at 1x and a quick glance at the whole page hid the clipped subtitle once.
- `scripts/probe.sh "<exact text>" [width]` (after `run.sh`) opens the bedroom dashboard at 3x, finds every element with that text through shadow roots and reports each ancestor that clips its glyphs (a `Range` over the text, not the element box), by its box or by a rounded corner (the radius clamped as CSS renders it). The geometry is tested in `scripts/e2e/clip-geometry.test.ts`. It exits 1 on a clip and saves a crop to `preview/out/e2e/probe.png`. Use it as the failing reproduction for a visual bug and as proof after the fix; then still look at the crop.
- The live HA is not covered by any of this. After a deploy say plainly that only the test HA was seen, and ask for a screenshot of the live card if it matters.

## Theme tour

For theme work, `docker compose -f docker/docker-compose.yml run --rm runner npx tsx scripts/e2e/tour.ts desktop|phone [name-filter] [--audit]` (HA must be up with the e2e run's state) screenshots about 30 Home Assistant screens (energy, history, settings, developer tools, profile, ...) in the theme into `preview/out/tour/<device>/`. `--audit` lists stock-blue and stray light elements per page with the CSS variables holding that color. Tile the PNGs into contact sheets (Pillow) to review them quickly. Findings are fixed in `theme/build-theme.ts`, test first.
