import type { Page } from '@playwright/test';

/**
 * For a test that goes through many pages, before it leaves one.
 * WebKit: Next loads the pages behind the links in sight, and when those loads are cut off, the network process of WebKit on Linux now and
 * then dies (about once in a hundred pages: "WebKit encountered an internal error", or a press on a link that does nothing). Safari has another one.
 * Firefox: when the gradient tool is left while its worker is still starting, Playwright's own code in that worker now and then takes the page
 * down ("Page crashed", 5 times in 1,200; Firefox by itself never in 2,700). The first small picture in the list of styles comes from the worker.
 */
export async function settled(page: Page) {
  const name = page.context().browser()?.browserType().name();
  if (page.url() === 'about:blank') return;
  if (name === 'webkit') await page.waitForLoadState('networkidle');
  if (name === 'firefox' && new URL(page.url()).pathname === '/tools/gradient') await page.locator('aside img').first().waitFor({ state: 'attached', timeout: 10_000 }).catch(() => {});
}
