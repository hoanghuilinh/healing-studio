import { expect, test } from '@playwright/test';
import { EFFECT_PAGES, effectImage } from '../src/data/effect-pages';
import { isEffects } from '../src/tools/image-effects/effects';
import { axe } from './axe';

test('effect pages: every look is one the tool accepts, with its pictures; in the sitemap', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const p of EFFECT_PAGES) {
    expect(sitemap).toContain(`/tools/image-effects/${p.slug}</loc>`);
    for (const [i, l] of p.looks.entries()) {
      expect(isEffects(l.set), `${p.slug} ${i}`).toBe(true);
      for (const src of [l.picture, effectImage(p.slug, i).src]) expect((await request.get(src)).status(), src).toBe(200);
    }
    expect((await request.get(`/og/effect-${p.slug}.jpg`)).status()).toBe(200);
  }
  expect((await request.get('/tools/image-effects/nothing')).status()).toBe(404);
});

test('effect pages: a look opens in the tool on its picture', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/image-effects/duotone-image');
  await page.getByRole('link', { name: 'Blue and yellow' }).click();
  await expect(page).toHaveURL(/\/tools\/image-effects$/);
  await expect(page.getByRole('button', { name: 'Blue and yellow' })).toHaveAttribute('aria-pressed', 'true');
  // The page's picture is 16:9 at 1600, unlike the empty canvas before it.
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  expect(file.suggestedFilename()).toBe('sample-effects.png');
  await expect(page.getByText('Downloaded 1600×900 PNG')).toBeVisible();
});

for (const theme of ['light', 'dark']) {
  test(`effect pages: no axe violations and nothing wider than a phone, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [slug, width] of [['halftone-image', 320], ['film-grain', 1280]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/image-effects/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
    }
  });
}
