import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { STYLES } from '../src/data/styles';

test('every style has a page with its own title, picture, share card and FAQ data', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>[^<]*?(\/gradients\/[a-z0-9-]+)<\/loc>/g)].map((m) => m[1]);
  expect(urls).toHaveLength(STYLES.length);

  for (const path of urls) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    expect(html, path).toMatch(/<h1[^>]*>[^<]+ gradient generator<\/h1>/);
    expect(html, path).toContain('"@type":"FAQPage"');
    const slug = path.split('/').pop();
    expect(html, path).toContain(`/og/${slug}.jpg`);
    expect(html, path).toContain(`rel="canonical" href="`);
    expect((await request.get(`/gradients/${slug}.webp`)).status(), slug).toBe(200);
    expect((await request.get(`/og/${slug}.jpg`)).status(), slug).toBe(200);
  }
  expect((await request.get('/gradients/not-a-style')).status(), 'unknown style').toBe(404);
  expect((await request.get('/capture')).status(), 'capture is dev only').toBe(404);
  expect(await (await request.get('/robots.txt')).text()).toContain('sitemap.xml');
});

test('a style page opens that style and palette in the Studio', async ({ page }) => {
  await page.goto('/gradients/conic-gradient');
  const link = page.getByRole('link', { name: 'Conic in Lagoon' });
  await expect(link).toHaveAttribute('href', '/?style=conic&palette=lagoon');
  // Open the address the way a visitor would land on it: a full page load.
  await page.goto((await link.getAttribute('href'))!);
  // A cold load of the Studio (WebGL, 34 thumbnails) can take a while on CI.
  await expect(page.locator('.bar-title')).toContainText('Conic', { timeout: 20_000 });
  await expect(page.locator('.bar-title')).toContainText('Lagoon');
  await expect(page).toHaveURL(/\/$/);
});

for (const theme of ['light', 'dark'] as const) {
  for (const width of [1280, 375]) {
    test(`style pages: no axe violations, ${theme}, ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
      for (const path of ['/gradients', '/gradients/aurora-gradient']) {
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
      }
    });
  }
}
