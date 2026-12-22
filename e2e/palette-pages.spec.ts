import { expect, test } from '@playwright/test';
import { PALETTE_PAGES, paletteImage } from '../src/data/palette-pages';
import { isSettings } from '../src/tools/image-palette/settings';
import { axe } from './axe';

test('image palette pages: settings the tool accepts, pictures, sitemap and 404', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const there = async (src: string) => expect((await request.get(src)).status(), src).toBe(200);
  for (const p of PALETTE_PAGES) {
    expect(sitemap).toContain(`/tools/image-palette/${p.slug}</loc>`);
    await there(`/og/palette-${p.slug}.jpg`);
    for (const [i, l] of p.looks.entries()) {
      expect(isSettings(l.set), `${p.slug} ${i}`).toBe(true);
      await there(l.picture);
      await there(paletteImage(p.slug, i).src);
    }
  }
  expect((await request.get('/tools/image-palette/nothing')).status()).toBe(404);
});

test('image palette pages: the tool opens on the picture and finds the colours on the page', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const p of PALETTE_PAGES) {
    await page.goto(`/tools/image-palette/${p.slug}`);
    await page.locator(`a[href*="template=${p.slug}"]`).first().click();
    await expect(page).toHaveURL(/\/tools\/image-palette$/);
    const found = page.locator('.stage-ring-label em');
    await expect(found, p.slug).toHaveCount(p.colours.length);
    // Safari makes pictures smaller in its own way, which moves a colour a little.
    if (browserName !== 'webkit') expect(await found.allTextContents(), p.slug).toEqual(p.colours);
    await expect(page.getByRole('group', { name: 'Look' }).getByRole('button', { pressed: true })).toHaveText({ main: 'Main', vivid: 'Vivid', muted: 'Muted' }[p.looks[0].set.look]);
  }
});

for (const theme of ['light', 'dark']) {
  test(`image palette pages: no axe violations and nothing wider than a phone, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [slug, width] of [['tailwind-colors-from-image', 320], ['muted-color-palette', 320], ['css-variables-from-image', 1280], ['logo-color-extractor', 1280]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/image-palette/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), slug).toEqual([]);
    }
  });
}
