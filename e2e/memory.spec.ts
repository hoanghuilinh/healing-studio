import { expect, test, type Page } from '@playwright/test';

// People stay in a tool for hours, with one large picture after another. What took the place of another lets it go.
// Only Chromium throws away what nobody needs any more whenever it is asked to.
test.skip(({ browserName }) => browserName !== 'chromium');

const FILES = ['public/og.jpg', 'public/tools/sample-desktop.webp', 'public/tools/sample-tablet.webp', 'public/tools/sample-poster.webp'];
const count = (page: Page) => page.evaluate(() => (window as unknown as { opened: unknown[] }).opened.length);

/** Opens as many pictures, one after another. */
async function choose(page: Page, times: number) {
  for (let i = 0; i < times; i++) {
    const before = await count(page);
    await page.locator('input[type=file]').first().setInputFiles(FILES[before % FILES.length]);
    await expect.poll(() => count(page)).toBeGreaterThan(before);
    await page.waitForTimeout(150);
  }
}

/** How many of them something still holds: the one that shows, and one or two that an undo or a part not drawn anew since knows. */
const held = async (page: Page) => {
  await page.requestGC();
  return page.evaluate(() => (window as unknown as { opened: WeakRef<object>[] }).opened.filter((r) => r.deref()).length);
};

test.beforeEach(({ page }) => page.addInitScript(() => {
  const opened: WeakRef<object>[] = [], real = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = function () { if (this.src.startsWith('blob:')) opened.push(new WeakRef(this)); return real.call(this); };
  Object.assign(window, { opened });
}));

for (const tool of ['screenshot', 'app-icon', 'logo-grid', 'image-effects', 'image-palette', 'contrast-checker', 'transparent-background', 'glass', 'css-gradient', 'shape', 'qr-code']) {
  test(`${tool}: a picture is let go when another takes its place`, async ({ page }) => {
    await page.goto(`/tools/${tool}`);
    await choose(page, 8);
    await expect.poll(() => held(page)).toBeLessThan(4);
  });
}

test('a message that is gone lets go of what its button held', async ({ page }) => {
  await page.goto('/tools/screenshot');
  await page.getByRole('button', { name: 'Save and share' }).click();
  const menu = page.getByRole('dialog', { name: 'Save and share' });
  for (let i = 0; i < 5; i++) {
    await choose(page, 1);
    await menu.getByRole('button', { name: 'Save', exact: true }).click();
    await menu.getByRole('button', { name: 'Delete Version 1' }).click();
  }
  await expect(page.getByText('Version 1 deleted').first()).toBeVisible();
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
  await choose(page, 2);
  await expect.poll(() => held(page)).toBeLessThan(4);
});
