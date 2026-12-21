import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * Runs axe once the page has settled: popovers, dialogs and list highlights fade in, and a
 * colour-contrast check made mid-fade sees half-transparent text (this made CI flaky).
 * Endless animations (spinners, the moving canvas) are not waited for.
 */
export async function axe(page: Page) {
  // Two frames first: WebKit starts an opening animation a frame late, and would look settled.
  await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))));
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity),
  );
  return new AxeBuilder({ page }).analyze();
}
