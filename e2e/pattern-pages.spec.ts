import { axe } from './axe';
import { expect, test } from '@playwright/test';

test('pattern pages: all 18 are in the sitemap with their own title, pictures and data', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>[^<]*?(\/tools\/pattern\/[a-z-]+)<\/loc>/g)].map((m) => m[1]);
  expect(urls).toHaveLength(18);
  const titles = new Set<string>();
  await Promise.all(urls.map(async (url) => {
    const res = await request.get(url), html = await res.text(), slug = url.split('/').pop();
    expect(res.status()).toBe(200);
    titles.add(html.match(/<title>([^<]+)/)![1]);
    expect(html).toMatch(new RegExp(`rel="canonical" href="[^"]*${url}"`));
    expect(html).toContain('"@type":"FAQPage"');
    for (const pic of [`/og/pattern-${slug}.jpg`, `/tools/pattern-${slug}.webp`, ...[2, 3, 4].map((n) => `/tools/pattern-${slug}-${n}.webp`)]) expect((await request.get(pic)).status(), pic).toBe(200);
  }));
  expect(titles.size).toBe(18);
  expect((await request.get('/tools/pattern/no-such-pattern')).status()).toBe(404);
});

test('pattern pages: a colour pair opens the tool with it; the page fits a phone and passes axe', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const slug of ['honeycomb-pattern', 'grain-texture']) {
    await page.goto(`/tools/pattern/${slug}`);
    await expect(page.getByRole('region', { name: 'CSS code' })).toHaveCount(slug === 'grain-texture' ? 0 : 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/pattern/honeycomb-pattern');
  await page.getByRole('link', { name: '#4DABF7 on #102A43' }).click();
  await expect(page.getByRole('img', { name: 'Honeycomb pattern' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('%23102A43');
  await expect(page).toHaveURL(/\/tools\/pattern$/);
});
