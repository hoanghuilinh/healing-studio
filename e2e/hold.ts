import type { Page } from '@playwright/test';

/** Keeps the scripts of a page back, as a slow connection does, until the function it returns is called. */
export async function holdScripts(page: Page): Promise<() => void> {
  let go = () => {};
  const gate = new Promise<void>((resolve) => { go = resolve; });
  await page.route(/\/_next\/static\/.*\.js/, async (route) => { await gate; await route.continue(); });
  return () => go();
}
