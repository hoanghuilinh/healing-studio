import { axe } from './axe';
import { expect, test } from '@playwright/test';
import { STYLES, styleSlug } from '../src/data/styles';
import { maxColours } from '../src/state/design';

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

test('How to make it: four steps true to each style, and every example picture exists', async ({ page, request }) => {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const pro = ['rang', 'melt', 'kasane'];
  for (const s of STYLES) {
    const slug = styleSlug(s);
    await page.goto(`/gradients/${slug}`);
    const steps = await page.getByRole('heading', { name: 'How to make it' }).locator('xpath=following-sibling::ol[1]/li').allTextContents();
    expect(steps, slug).toHaveLength(4);
    for (const step of steps) {
      // No gaps left by an empty list (the old "Fine-tune  and grain").
      expect(step, slug).not.toMatch(/ {2}|Fine-tune (and|on)\b| and [a-z]+ and /);
    }
    expect(steps[1], slug).toContain(`up to ${words[maxColours({ style: s.id })]} colours`);
    if (pro.includes(s.id)) {
      expect(steps[2], slug).toContain('Finish: Soften');
      expect(steps[3], slug).toContain('16-bit');
    }
    // Example pictures go through next/image; ask for each original file.
    const files = await page.locator('main img').evaluateAll((imgs) => imgs.map((i) => decodeURIComponent((i as HTMLImageElement).currentSrc || (i as HTMLImageElement).src)));
    const examples = [...new Set(files.flatMap((u) => u.match(new RegExp(`/gradients/${slug}[a-z0-9-]*\\.webp`)) ?? []))];
    expect(examples.length, slug).toBe(4);
    for (const e of examples) expect((await request.get(e)).status(), e).toBe(200);
  }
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
        const { violations } = await axe(page);
        expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
      }
    });
  }
}
