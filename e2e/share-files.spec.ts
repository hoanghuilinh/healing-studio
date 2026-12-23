import { expect, test, type Page } from '@playwright/test';
import { fileSlug } from '../src/lib/save';
import { refuse, shareSheet, shared } from './share-sheet';

const files = (page: Page) => shared(page).then((all) => all.map((s) => s.map((f) => `${f.name} ${f.type}`)));
const shareButton = (page: Page) => page.getByRole('button', { name: /^Share / }).filter({ visible: true });
const message = (page: Page) => page.locator('[data-sonner-toast]');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

test('file names keep words with accents, and other scripts', () => {
  expect(fileSlug('Ảnh màn hình 1', 'image')).toBe('anh-man-hinh-1');
  expect(fileSlug('Đồng hồ (bản cuối)', 'image')).toBe('dong-ho-ban-cuoi');
  expect(fileSlug('Übersicht_final.v2', 'image')).toBe('ubersicht-final-v2');
  expect(fileSlug('写真 3', 'image')).toBe('写真-3');
  expect(fileSlug('❤️ !!', 'image')).toBe('image');
});

test.describe('on a phone with a share sheet', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    await shareSheet(page);
  });

  test('wallpapers: the screen of the phone is ticked, and the sheet gets every ticked size', async ({ page }) => {
    await page.goto('/tools/wallpaper');
    await page.getByRole('button', { name: 'Share wallpaper' }).click();
    const dpr = await page.evaluate(() => devicePixelRatio); // 2 in the WebKit project
    await expect.poll(() => files(page)).toEqual([[expect.stringContaining(`-this-device-${375 * dpr}x${760 * dpr}.jpg image/jpeg`)]]);
    expect((await shared(page))[0][0].size).toBeGreaterThan(5000);

    await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name: 'Sizes' }).click();
    await page.getByRole('checkbox', { name: /^Full HD/ }).check();
    await page.getByRole('button', { name: 'Share 2 wallpapers' }).click();
    await expect.poll(async () => (await files(page))[1]?.length).toBe(2);

    // A page about phones opens with this phone, not with three others.
    await page.goto('/tools/wallpaper?template=iphone-wallpaper');
    await expect(page.getByRole('button', { name: 'Share wallpaper' })).toBeVisible();
  });

  test('drawing took longer than a tap counts for: the file waits in a message', async ({ page }) => {
    await page.goto('/tools/image-effects');
    await refuse(page, 'NotAllowedError');
    await shareButton(page).click();
    await expect(message(page)).toContainText('Ready to share');
    expect(await shared(page)).toEqual([]);
    await message(page).getByRole('button', { name: 'Share' }).click();
    await expect.poll(() => files(page)).toEqual([['sample-effects.png image/png']]);
  });

  test('closing the sheet says nothing, and a browser that cannot share says so', async ({ page }) => {
    await page.goto('/tools/logo-grid');
    await refuse(page, 'AbortError');
    await shareButton(page).click();
    await expect(shareButton(page)).toBeEnabled();
    await expect(message(page)).toHaveCount(0);
    await refuse(page, 'DataError');
    await shareButton(page).click();
    await expect(message(page)).toContainText('could not share this');
  });

  test('gradient: the Export dialog shares the picture that was chosen, also from the message over it', async ({ page }) => {
    await page.goto('/tools/gradient');
    await page.getByRole('button', { name: 'Export' }).filter({ visible: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('JPG', { exact: true }).click();
    await dialog.getByRole('button', { name: 'Share image' }).click();
    await expect.poll(() => files(page)).toEqual([[expect.stringMatching(/-1179x2556\.jpg image\/jpeg$/)]]);
    await refuse(page, 'NotAllowedError');
    await dialog.getByRole('button', { name: 'Share image' }).click();
    await message(page).getByRole('button', { name: 'Share' }).click();
    await expect.poll(async () => (await shared(page)).length).toBe(2);
  });

  test('the actions fit in one row, with a picture of your own', async ({ page }) => {
    const over = () => page.evaluate(() => { const bar = [...document.querySelectorAll('main > div')].find((e) => getComputedStyle(e).position === 'fixed')!; return bar.scrollWidth - bar.clientWidth; });
    for (const tool of ['screenshot', 'image-effects', 'image-palette', 'logo-grid', 'mockup', 'pattern', 'wallpaper']) {
      await page.goto(`/tools/${tool}`);
      await expect(shareButton(page)).toBeVisible();
      const input = page.locator('input[type=file]');
      if (await input.count()) {
        await input.first().setInputFiles({ name: 'Ảnh của tôi.png', mimeType: 'image/png', buffer: PNG });
        await expect(page.locator('body > [role=status]')).toContainText('added');
      }
      for (const width of [384, 375, 360, 328, 320]) {
        await page.setViewportSize({ width, height: 760 });
        expect(await over(), `${tool}, ${width}`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test('on a computer there is Download, and no share button', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/image-effects');
  await expect(page.getByRole('button', { name: 'Download' }).filter({ visible: true })).toBeVisible();
  await expect(shareButton(page)).toHaveCount(0);
});
