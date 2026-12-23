import { expect, test } from '@playwright/test';
import { LOGO_INTRO_PAGES } from '../src/data/logo-intro-pages';
import { motionOf } from '../src/data/showcase-templates';
import { BACKGROUNDS } from '../src/lib/backgrounds';
import { isMotion, totalSeconds } from '../src/lib/motion/model';
import { axe } from './axe';

test('logo intro pages: videos the tool accepts, pictures, sitemap and 404', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const there = async (src: string) => expect((await request.get(src)).status(), src).toBe(200);
  for (const t of LOGO_INTRO_PAGES) {
    const m = motionOf(t);
    expect(isMotion(m) && BACKGROUNDS.some((b) => b.id === m.bg), t.slug).toBe(true);
    expect(Math.max(t.still, ...t.frames)).toBeLessThan(totalSeconds(m));
    expect(sitemap).toContain(`/tools/logo-intro/${t.slug}</loc>`);
    await there(`/og/logo-intro-${t.slug}.jpg`);
    for (const n of ['', '-1', '-2', '-3']) await there(`/tools/logo-intro-${t.slug}${n}.webp`);
  }
  expect((await request.get('/tools/logo-intro/nothing')).status()).toBe(404);
});

test('logo intro pages: a template opens in the tool, and stays a logo intro', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/logo-intro/video-outro-maker');
  await page.getByRole('link', { name: 'Use this template' }).first().click();
  await expect(page).toHaveURL(/\/tools\/logo-intro$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Logo intro' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Motion' }).getByRole('button', { name: 'Wipe' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Your brand');
  // The two tools keep to their own templates.
  await page.goto('/tools/showcase-video?template=video-outro-maker');
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Introducing your product');
});

for (const theme of ['light', 'dark']) {
  test(`logo intro pages: no axe violations and nothing wider than a phone, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [slug, width] of [['youtube-intro-maker', 320], ['video-outro-maker', 320], ['animated-logo-gif', 1280]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/logo-intro/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), slug).toEqual([]);
    }
  });
}
