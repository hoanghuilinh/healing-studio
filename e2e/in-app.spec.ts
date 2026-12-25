import { expect, test } from '@playwright/test';
import { appAround } from '../src/lib/in-app';
import { axe } from './axe';
import { settled } from './settled';

// The browser inside an app, opened by a tap on a link in a post, often drops the files a page saves without a word.
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8 Build/AP4A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.34 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';

test('which app shows the page', () => {
  const inside: [string, string][] = [
    [`${ANDROID} [LinkedInApp]/4.1.1050`, 'The LinkedIn app'],
    [`${IPHONE} [LinkedInApp]/9.31.2231`, 'The LinkedIn app'],
    [`${ANDROID} [FB_IAB/FB4A;FBAV/540.0.0.50.148;]`, 'The Facebook app'],
    [`${IPHONE} [FBAN/FBIOS;FBAV/530.0.0.41.106;FBDV/iPhone16,1]`, 'The Facebook app'],
    [`${ANDROID} [FB_IAB/Orca-Android;FBAV/530.0.0.33.108;]`, 'The Messenger app'],
    [`${IPHONE} [FBAN/MessengerForiOS;FBAV/530.0.0.41.106]`, 'The Messenger app'],
    [`${IPHONE} Instagram 390.0.0.28.85 (iPhone16,1; iOS 18_6; en_US)`, 'The Instagram app'],
    [`${ANDROID} Zalo android/24120185 ZaloTheme/light ZaloLanguage/vi`, 'The Zalo app'],
    [ANDROID, 'This app'],
    [IPHONE, 'This app'],
  ];
  for (const [name, app] of inside) expect(appAround(name), name).toBe(app);
  // Browsers that people open themselves, Opera Mini with Android's mark among them.
  for (const name of [
    ANDROID.replace('; wv', '').replace('Version/4.0 ', ''),
    `${ANDROID} OPR/80.0.2254.71407`,
    IPHONE.replace('Mobile', 'Version/18.6 Mobile') + ' Safari/604.1',
    IPHONE.replace('Mobile', 'CriOS/143.0.7499.38 Mobile') + ' Safari/604.1',
    IPHONE.replace('Mobile', 'FxiOS/146.0 Mobile') + ' Safari/605.1.15',
    IPHONE.replace('Mobile', 'GSA/400.0.843134187 Mobile') + ' Safari/604.1',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15',
  ]) expect(appAround(name), name).toBe(null);
});

test.describe('opened inside an app', () => {
  test.use({ userAgent: `${ANDROID} [LinkedInApp]/4.1.1050`, viewport: { width: 375, height: 660 } });

  test('a tool that saves files says so above it', async ({ page, browserName }) => {
    const note = page.getByRole('complementary', { name: 'Your browser' });
    await page.goto('/');
    await settled(page);
    await expect(note).toHaveCount(0);
    await page.goto('/tools/wallpaper');
    await expect(note).toContainText('The LinkedIn app may not save files. Open this page in your browser first, from the app’s menu.');
    // It covers nothing, and the tool starts under it.
    const tool = page.getByRole('banner');
    await expect(tool).toBeVisible();
    const over = (await note.boundingBox())!;
    expect(over.y + over.height).toBeLessThanOrEqual((await tool.boundingBox())!.y + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    if (browserName === 'chromium') {
      expect((await axe(page)).violations).toEqual([]);
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      await note.getByRole('button', { name: 'Copy link' }).click();
      await expect(note.getByRole('button', { name: 'Copied' })).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
    }
    // What this one makes is copied, and that works there.
    await page.goto('/tools/color-converter');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(note).toHaveCount(0);

    await page.goto('/tools/loader');
    await note.getByRole('button', { name: 'Close' }).click();
    await expect(note).toHaveCount(0);
  });
});

test('a browser of its own hears nothing', async ({ page }) => {
  await page.goto('/tools/wallpaper');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Your browser' })).toHaveCount(0);
});
