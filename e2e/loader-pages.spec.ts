import { axe } from './axe';
import { expect, test } from '@playwright/test';
import { LOADER_PAGES } from '../src/data/loader-pages';
import { isLook } from '../src/tools/loader/loaders';

test('loader pages: every look is one the tool accepts and keeps', () => {
  for (const p of LOADER_PAGES) p.looks.forEach((l, i) => expect(isLook(l.look), `${p.slug} ${i}`).toBe(true));
});

test('loaders: with less motion nothing turns, only the whole fades', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const slug of ['orbiting-dots-loader', 'circular-progress-spinner', 'ring-spinner']) {
    await page.goto(`/tools/loader/${slug}`);
    const names = await page.evaluate(() => document.querySelector('main')!.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName));
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((n) => !n.endsWith('-fade'))).toEqual([]);
  }
});

test('loader pages: all 12 are in the sitemap with their own title, share card, data and code', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>[^<]*?(\/tools\/loader\/[a-z-]+)<\/loc>/g)].map((m) => m[1]);
  expect(urls).toHaveLength(12);
  const titles = new Set<string>();
  await Promise.all(urls.map(async (url) => {
    const res = await request.get(url), html = await res.text(), slug = url.split('/').pop();
    expect(res.status()).toBe(200);
    titles.add(html.match(/<title>([^<]+)/)![1]);
    expect(html).toMatch(new RegExp(`rel="canonical" href="[^"]*${url}"`));
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain('@keyframes');
    expect((await request.get(`/og/loader-${slug}.jpg`)).status(), slug).toBe(200);
  }));
  expect(titles.size).toBe(12);
  expect((await request.get('/tools/loader/no-such-loader')).status()).toBe(404);
});

test('loader pages: they move, the box stops them, a look opens in the tool; phone width and axe', async ({ page }) => {
  const running = () => page.evaluate(() => document.querySelector('main')!.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const slug of ['ring-spinner', 'grid-loader']) {
    await page.goto(`/tools/loader/${slug}`);
    expect(await running()).toBeGreaterThan(4);
    await page.getByRole('checkbox', { name: 'Pause the animations' }).check();
    await expect.poll(running).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/loader/bar-loader');
  await page.getByRole('link', { name: '#7CF5C4 on #0B2E26' }).click();
  await expect(page.getByRole('button', { name: 'Bars', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('region', { name: 'SVG code' })).toContainText('#7CF5C4');
  await expect(page).toHaveURL(/\/tools\/loader$/);
});

for (const [name, slug] of [['Screenshot', 'screenshot'], ['Wallpapers', 'wallpaper'], ['App icon', 'app-icon']] as const) {
  test(`patterns: "Use it behind" opens ${slug} with the pattern`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/pattern');
    await page.getByRole('button', { name: 'Honeycomb' }).click();
    await page.getByRole('main').getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/tools/${slug}$`));
    await expect(page.getByRole('button', { name: 'Your pattern' })).toHaveAttribute('aria-pressed', 'true');
  });
}
