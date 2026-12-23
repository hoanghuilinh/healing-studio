import { expect, test } from '@playwright/test';
import { WALLPAPER_PAGES, wallpaperImage } from '../src/data/wallpaper-pages';
import { BACKGROUNDS } from '../src/lib/backgrounds';
import { SIZES } from '../src/tools/wallpaper/wallpaper';
import { axe } from './axe';

test('wallpaper pages: every gradient, size and picture exists', async ({ request }) => {
  for (const p of WALLPAPER_PAGES) {
    for (const id of p.sizes) expect(SIZES.find((s) => s.id === id)?.kind, `${p.slug} ${id}`).toBe(p.kind);
    expect(new Set(p.looks.map((l) => l.bg)).size).toBe(p.looks.length);
    for (const [i, l] of p.looks.entries()) {
      expect(BACKGROUNDS.some((b) => b.id === l.bg), l.bg).toBe(true);
      const pic = wallpaperImage(p, i), size = SIZES.find((s) => s.id === p.sizes[0])!;
      expect(Math.abs(pic.width / pic.height - size.w / size.h), p.slug).toBeLessThan(0.01);
      expect((await request.get(pic.src)).status(), pic.src).toBe(200);
    }
    expect((await request.get(`/og/wallpaper-${p.slug}.jpg`)).status()).toBe(200);
  }
  expect((await request.get('/tools/wallpaper/nothing')).status()).toBe(404);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const p of WALLPAPER_PAGES) expect(sitemap).toContain(`/tools/wallpaper/${p.slug}</loc>`);
});

test('wallpaper pages: a gradient opens in the tool with the sizes of that screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/wallpaper/ipad-wallpaper');
  await page.getByRole('link', { name: 'Mist', exact: true }).click();
  await expect(page).toHaveURL(/\/tools\/wallpaper$/);
  await expect(page.getByRole('img', { name: /^Mist.* on a computer/ })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /^iPad 11 inch/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^iPad 13 inch/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^iPhone Pro Max/ })).not.toBeChecked();
});

for (const [slug, theme] of [['iphone-wallpaper', 'light'], ['ultrawide-wallpaper', 'dark']] as const) {
  test(`wallpaper pages: no axe violations and nothing wider than a phone, ${slug} ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/wallpaper/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
    }
  });
}
