import { axe } from './axe';
import { expect, test } from '@playwright/test';
import { COLLECTIONS } from '../src/data/collections';
import { examplesOf } from '../src/data/examples';
import { GLASS_PAGES, SHIMMER_PAGES } from '../src/data/surface-pages';
import { isGlass, readingOf } from '../src/tools/glass/glass';
import { isShimmer, readingOf as wordsOf } from '../src/tools/shimmer/shimmer';

const URLS = [...GLASS_PAGES.map((p) => `/tools/glass/${p.slug}`), ...SHIMMER_PAGES.map((p) => `/tools/shimmer/${p.slug}`)];

test('example pages: every look is one the tool accepts, and its text reads', () => {
  for (const p of GLASS_PAGES) p.looks.forEach(({ set, dark }, i) => {
    expect(isGlass(set), `${p.slug} ${i}`).toBe(true);
    expect(readingOf(dark ? set.dark : set.light, set.fill).ratio, `${p.slug} ${i}`).toBeGreaterThanOrEqual(4.5);
  });
  for (const p of SHIMMER_PAGES) p.looks.forEach(({ set, dark }, i) => {
    expect(isShimmer(set), `${p.slug} ${i}`).toBe(true);
    expect(wordsOf(set, dark) ?? 21, `${p.slug} ${i}`).toBeGreaterThanOrEqual(4.5);
  });
});

test('example pages: in the sitemap, each with its own title, card, questions and code', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const titles = new Set<string>();
  await Promise.all(URLS.map(async (url) => {
    expect(sitemap).toContain(`${url}</loc>`);
    const res = await request.get(url), html = await res.text();
    expect(res.status()).toBe(200);
    titles.add(html.match(/<title>([^<]+)/)![1]);
    expect(html).toMatch(new RegExp(`rel="canonical" href="[^"]*${url}"`));
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain(url.includes('glass') ? 'prefers-reduced-transparency' : '@keyframes');
    expect((await request.get(`/og/${url.split('/').slice(2).join('-')}.jpg`)).status(), url).toBe(200);
  }));
  expect(titles.size).toBe(URLS.length);
  for (const tool of ['glass', 'shimmer']) expect((await request.get(`/tools/${tool}/no-such-page`)).status()).toBe(404);
});

test('example pages: phone width, axe in both themes, the box stops the light', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const theme of ['light', 'dark']) for (const url of URLS) {
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(375);
    if (url.includes('shimmer')) {
      const running = () => page.evaluate(() => document.querySelector('main')!.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
      expect(await running(), url).toBeGreaterThan(0);
      await page.getByRole('checkbox', { name: 'Pause the animations' }).check();
      await expect.poll(running, url).toBe(0);
    }
    if (browserName === 'chromium') expect((await axe(page)).violations.map((v) => `${url} ${theme}: ${v.id}`)).toEqual([]);
  }
});

test('example pages: a look opens in the tool', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/glass/dark-glass-panel');
  await page.getByRole('link', { name: 'Dark, fill 74%, blur 32 px, corners 20 px' }).click();
  await expect(page).toHaveURL(/\/tools\/glass$/);
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('blur(32px)');
  await page.goto('/tools/shimmer/button-shine');
  await page.getByRole('link', { name: 'Open it in the tool' }).click();
  await expect(page).toHaveURL(/\/tools\/shimmer$/);
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('.shimmer-button');
});

test('pages for a kind of maker: every example they link to is a page', async ({ request }) => {
  const links = new Set<string>();
  for (const c of COLLECTIONS) for (const { tool } of c.steps) for (const e of examplesOf(tool)) links.add(e.href);
  const html = await (await request.get('/for/app-makers')).text();
  expect(html).toContain('href="/tools/glass/glass-card"');
  expect(links.size).toBeGreaterThan(20);
  await Promise.all([...links].map(async (href) => expect((await request.get(href)).status(), href).toBe(200)));
});
