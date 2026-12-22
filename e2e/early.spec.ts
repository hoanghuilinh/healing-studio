import { expect, test, type Page } from '@playwright/test';

/** Keeps the scripts of a page back, as a slow connection does, until the function it returns is called. */
async function holdScripts(page: Page): Promise<() => void> {
  let go = () => {};
  const gate = new Promise<void>((resolve) => { go = resolve; });
  await page.route(/\/_next\/static\/.*\.js/, async (route) => { await gate; await route.continue(); });
  return () => go();
}

test('what is typed before the script of the page is there counts', async ({ page }) => {
  const go = await holdScripts(page);
  await page.goto('/', { waitUntil: 'commit' });
  const search = page.getByRole('searchbox', { name: 'Find a tool' });
  await search.fill('favicon');
  await expect(page.getByRole('heading', { name: 'Tools found' })).toHaveCount(0);
  go();
  await expect(page.getByRole('heading', { name: 'Tools found' })).toBeVisible();
  await expect(search).toHaveValue('favicon');
});

test('a colour typed into a conversion page before its script is there is converted', async ({ page }) => {
  const go = await holdScripts(page);
  await page.goto('/tools/color-converter/hex-to-rgb', { waitUntil: 'commit' });
  const main = page.getByRole('main'), field = main.getByRole('textbox');
  await field.fill('#C2185B');
  await expect(main.locator('output')).toHaveText('rgb(244 63 94)');
  go();
  await expect(main.locator('output')).toHaveText('rgb(194 24 91)');
  await expect(field).toHaveValue('#C2185B');
});
