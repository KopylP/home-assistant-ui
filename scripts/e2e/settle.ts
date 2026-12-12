import type { Page } from 'playwright'

// Home Assistant 2026.2 and later reload a dashboard page once, a few seconds after it first opens: whatever the page
// held in memory (a pending tap, a scroll position) is lost. Before a check that depends on that memory, wait until
// the main frame has not navigated for `quietMs` (any navigation restarts the wait), up to `capMs` (best effort).
export async function waitUntilSettled(page: Page, quietMs = 8000, capMs = 60000): Promise<void> {
  let last = Date.now()
  const onNavigated = (frame: unknown) => {
    if (frame === page.mainFrame()) last = Date.now()
  }
  const started = Date.now()

  page.on('framenavigated', onNavigated)
  try {
    while (Date.now() - last < quietMs && Date.now() - started < capMs) await page.waitForTimeout(250)
    await page.waitForLoadState('load')
  } finally {
    page.off('framenavigated', onNavigated)
  }
}
