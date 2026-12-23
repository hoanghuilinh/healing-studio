import type { Page } from '@playwright/test';

/**
 * For a test that goes through many pages, before it leaves one. Next loads the pages behind the links in
 * sight, and when those loads are cut off, the network process of WebKit on Linux now and then dies (about
 * once in a hundred pages: "WebKit encountered an internal error", or a press on a link that does nothing).
 * Safari has another one.
 */
export async function settled(page: Page) {
  if (page.context().browser()?.browserType().name() === 'webkit' && page.url() !== 'about:blank') await page.waitForLoadState('networkidle');
}
