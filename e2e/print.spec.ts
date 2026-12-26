import { expect, test } from '@playwright/test';

// Printed, or saved as a PDF. Browsers leave backgrounds out unless told otherwise, so the dark look came out as pale gray letters on white.
test('a page on paper: dark letters on white, also on a dark device, with its colors, every answer and all of the code', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/tools/css-gradient/gradient-text');
  const title = page.locator('h1'), answer = page.locator('details p').first(), code = page.locator('main pre').first();
  /** How light a color is, 0 to 255. */
  const light = (el: typeof title, what: 'color' | 'backgroundColor') => el.evaluate((node, name) => {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!; c.width = c.height = 1;
    g.fillStyle = getComputedStyle(node)[name]; g.fillRect(0, 0, 1, 1);
    const [r, gr, b] = g.getImageData(0, 0, 1, 1).data; return (r + gr + b) / 3;
  }, what);
  expect(await light(title, 'color')).toBeGreaterThan(230);
  await expect(answer).toBeHidden();

  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await expect.poll(() => light(title, 'color')).toBeLessThan(30);
  expect(await light(page.locator('body'), 'backgroundColor')).toBe(255);
  expect(await page.evaluate(() => getComputedStyle(document.body).printColorAdjust || getComputedStyle(document.body).getPropertyValue('-webkit-print-color-adjust'))).toBe('exact');
  await expect.poll(async () => (await answer.boundingBox())?.height ?? 0).toBeGreaterThan(10);
  expect(await code.evaluate((el) => [el.scrollHeight <= el.clientHeight + 1, el.scrollWidth <= el.clientWidth + 1])).toEqual([true, true]);
});

test('a tool on paper: light, and without the bar of buttons, which would stand on every sheet', async ({ page }) => {
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/tools/color-scale');
  const save = page.getByRole('button', { name: /^Download/ }).last();
  await expect(save).toBeVisible();
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await expect(save).toBeHidden();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toContain('light');
});
