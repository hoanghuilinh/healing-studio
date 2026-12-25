import { expect, test, type Page } from '@playwright/test';
import { pageErrors } from './errors';
import { give } from './paste';
import { png } from './qr-scanner';

// Of two pictures dropped one after the other the second counts, also when the first takes longer to open: a photo of an
// iPhone takes seconds, and somebody who sees nothing happen drops another one.

const picture = (name: string, side: number, rgb: number[]) => ({ name, mimeType: 'image/png', buffer: png({ width: side, height: side, data: Uint8ClampedArray.from({ length: side * side * 4 }, (_, i) => (i % 4 === 3 ? 255 : (rgb[i % 4] + ((i >> 2) * 7) % 40) % 256)) }) });
const slow = picture('slow.png', 96, [200, 30, 30]), quick = picture('quick.png', 48, [30, 60, 200]);

/** Opening the slow one takes a second and a half. What was opened is noted down, and what was let go of. */
const waits = (page: Page) => page.addInitScript((large) => {
  const all: { url: string; size: number; gone: boolean }[] = [], make = URL.createObjectURL, letGo = URL.revokeObjectURL, decode = HTMLImageElement.prototype.decode;
  Object.assign(window, { opened: all });
  URL.createObjectURL = (what) => { const url = make.call(URL, what); all.push({ url, size: (what as Blob).size, gone: false }); return url; };
  URL.revokeObjectURL = (url) => { for (const one of all) if (one.url === url) one.gone = true; letGo.call(URL, url); };
  HTMLImageElement.prototype.decode = async function () { await decode.call(this); if (all.some((one) => one.url === this.src && one.size === large)) await new Promise((next) => setTimeout(next, 1500)); };
}, slow.buffer.length);

for (const place of [
  'app-icon', 'logo-grid', 'screenshot', 'image-effects', 'image-palette', 'contrast-checker', 'transparent-background', 'css-gradient', 'glass', 'shape', 'qr-code',
  'shape/blob-image-mask', 'qr-code/qr-code-with-logo', 'qr-code/transparent-qr-code', 'qr-code/qr-code-scanner',
]) test(`${place}: the picture dropped last counts`, async ({ page }) => {
  const errors = pageErrors(page);
  await waits(page);
  await page.goto(`/tools/${place}`);
  await give(page, 'drop', [slow]);
  await give(page, 'drop', [quick]);
  // One is let go of, and the other is still in use.
  await expect.poll(() => page.evaluate((sizes) => sizes.map((size) => (window as unknown as { opened: { size: number; gone: boolean }[] }).opened.find((one) => one.size === size)?.gone), [slow.buffer.length, quick.buffer.length]), { timeout: 15_000 }).toEqual([true, false]);
  expect(errors).toEqual([]);
});

for (const place of ['image-effects', 'qr-code/qr-code-with-logo']) test(`${place}: a file that cannot be opened does not keep out the picture before it`, async ({ page }) => {
  await waits(page);
  await page.goto(`/tools/${place}`);
  await give(page, 'drop', [slow]);
  await give(page, 'drop', [{ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') }]);
  await expect(page.getByText(/could not be opened/)).toBeVisible();
  await expect.poll(() => page.evaluate((size) => (window as unknown as { opened: { size: number }[] }).opened.some((one) => one.size === size), slow.buffer.length)).toBe(true);
  // The words about the broken one go, or the name of the other is there.
  if (place === 'image-effects') await expect(page.getByText(/slow/).first()).toBeVisible(); else await expect(page.getByText(/could not be opened/)).toHaveCount(0);
});

test('mockup: it has room for two, and takes them in the order they were dropped', async ({ page }) => {
  await waits(page);
  await page.goto('/tools/mockup');
  await give(page, 'drop', [slow]);
  await give(page, 'drop', [quick]);
  // A single device shows the one dropped last.
  await expect(page.locator('li').filter({ has: page.getByRole('button', { name: /^Remove / }) })).toHaveText([/^quick, 48×48/, /^slow, 96×96/]);
});

// Both have room for several. The small one waits for the large one before it, and then they are ready in the same moment.
test('showcase: each picture gets a scene, in the order they were dropped', async ({ page }) => {
  await waits(page);
  await page.goto('/tools/showcase-video');
  for (const one of [picture('first.png', 40, [90, 90, 90]), slow, quick]) await give(page, 'drop', [one]);
  const scenes = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /^\d\. / }) });
  await expect(scenes).toHaveCount(4, { timeout: 10_000 });
  for (const [i, name] of ['first', 'slow', 'quick'].entries()) {
    await scenes.nth(i + 1).getByRole('button', { name: /^\d\. / }).click();
    await expect(page.getByRole('group', { name: 'Picture', exact: true }).getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
  }
});

test('logo intro: the logo dropped last is the one in the film', async ({ page }) => {
  await waits(page);
  await page.goto('/tools/logo-intro');
  await give(page, 'drop', [slow]);
  await give(page, 'drop', [quick]);
  const logos = page.getByRole('group', { name: 'Logo', exact: true });
  await expect(logos.getByRole('button', { name: 'slow', exact: true })).toBeVisible({ timeout: 10_000 });
  await expect(logos.getByRole('button', { name: 'quick', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
