import { expect, test } from '@playwright/test';
import { KIT_PAGES, kitImage } from '../src/data/kit-pages';
import { isKit } from '../src/tools/design-kit/kit';
import { axe } from './axe';

test('design kit pages: kits of ready-made parts, pictures, sitemap and 404', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const there = async (src: string) => expect((await request.get(src)).status(), src).toBe(200);
  for (const p of KIT_PAGES) {
    expect(sitemap).toContain(`/tools/design-kit/${p.slug}</loc>`);
    await there(`/og/kit-${p.slug}.jpg`);
    for (const [i, l] of p.looks.entries()) {
      expect(isKit(l.set) && !Object.values(l.set).includes('own'), `${p.slug} ${i}`).toBe(true);
      await there(kitImage(p.slug, i).src);
    }
  }
  expect((await request.get('/tools/design-kit/nothing')).status()).toBe(404);
});

test('design kit pages: the tool opens on the same file as the page shows', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [slug, file, label] of [['tailwind-theme-generator', 'design-kit.tailwind.css', 'Tailwind'], ['css-design-tokens', 'design-kit.css', 'CSS'], ['design-md-generator', 'DESIGN.md', 'AI guide']]) {
    await page.goto(`/tools/design-kit/${slug}`);
    const shown = await page.getByRole('region', { name: file, exact: true }).textContent();
    await page.getByRole('link', { name: 'Make your own' }).first().click();
    await expect(page).toHaveURL(/\/tools\/design-kit$/);
    expect(await page.getByRole('region', { name: `${label} code` }).textContent(), slug).toBe(shown);
  }
});

for (const theme of ['light', 'dark']) {
  test(`design kit pages: no axe violations and nothing wider than a phone, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [slug, width] of [['tailwind-theme-generator', 320], ['design-md-generator', 320], ['css-design-tokens', 1280]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/design-kit/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), slug).toEqual([]);
    }
  });
}
