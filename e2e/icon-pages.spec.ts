import { expect, test } from '@playwright/test';
import { GRID_PAGES } from '../src/data/grid-pages';
import { ICON_PAGES, iconImage } from '../src/data/icon-pages';
import { BACKGROUNDS } from '../src/lib/backgrounds';
import { isIcon } from '../src/tools/app-icon/icon';
import { isGrid } from '../src/tools/logo-grid/grid';
import { axe } from './axe';

test('icon and grid pages: every look is one the tool accepts; pictures, sitemap and 404', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const there = async (src: string) => expect((await request.get(src)).status(), src).toBe(200);
  for (const p of ICON_PAGES) {
    expect(sitemap).toContain(`/tools/app-icon/${p.slug}</loc>`);
    await there(`/og/icon-${p.slug}.jpg`);
    for (const [i, l] of p.looks.entries()) {
      expect(isIcon(l.set) && BACKGROUNDS.some((b) => b.id === l.set.bg), `${p.slug} ${i}`).toBe(true);
      await there(iconImage(p.slug, i).src);
    }
  }
  for (const p of GRID_PAGES) {
    expect(sitemap).toContain(`/tools/logo-grid/${p.slug}</loc>`);
    await there(`/og/grid-${p.slug}.jpg`);
    // The tool's slider goes to 24.
    for (const [i, l] of p.looks.entries()) expect(isGrid(l.set) && l.set.divisions <= 24, `${p.slug} ${i}`).toBe(true);
  }
  for (const tool of ['app-icon', 'logo-grid']) expect((await request.get(`/tools/${tool}/nothing`)).status()).toBe(404);
});

test('example pages: the pictures of other examples are not cut off', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const path of ['app-icon/favicon-generator', 'mockup/phone-mockup', 'pattern/grid-pattern']) {
    await page.goto(`/tools/${path}`);
    const cut = await page.locator('span.aspect-video > img').evaluateAll((all) => all.filter((i) => i.getBoundingClientRect().height > i.parentElement!.getBoundingClientRect().height + 1).length);
    expect(await page.locator('span.aspect-video > img').count(), path).toBeGreaterThan(0);
    expect(cut, path).toBe(0);
  }
});

test('icon and grid pages: a look opens in the tool', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/app-icon/android-app-icon');
  await expect(page.getByText('android/mipmap-xxxhdpi/ic_launcher.png')).toBeVisible();
  await page.getByRole('link', { name: 'Rounded on Rang' }).click();
  await expect(page).toHaveURL(/\/tools\/app-icon$/);
  await expect(page.getByRole('textbox', { name: /Letters/ })).toHaveValue('R');
  await expect(page.getByRole('checkbox', { name: /^Android/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^iOS/ })).not.toBeChecked();

  await page.goto('/tools/logo-grid/app-icon-grid');
  await page.getByRole('link', { name: 'Keylines and square grid' }).click();
  await expect(page).toHaveURL(/\/tools\/logo-grid$/);
  await expect(page.getByRole('img', { name: 'Logo grid preview with square grid, icon keylines' })).toBeVisible();
});

for (const theme of ['light', 'dark']) {
  test(`icon and grid pages: no axe violations and nothing wider than a phone, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [path, width] of [['app-icon/favicon-generator', 320], ['logo-grid/golden-ratio-logo', 320], ['app-icon/macos-app-icon', 1280], ['logo-grid/square-grid-logo', 1280]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/${path}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), path).toEqual([]);
    }
  });
}
