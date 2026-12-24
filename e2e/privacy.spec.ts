import { expect, test } from '@playwright/test';
import { TOOLS } from '../src/data/tools';
import { pageAddress } from '../src/lib/site';
import { refusals } from './errors';
import { settled } from './settled';

// "Your files never leave your device": every tool says so, and the policy in next.config.ts makes the
// browser hold the site to it. (downloads.spec.ts watches the policy while files are made.)
const PAGES = ['/', '/privacy', '/whats-new', '/gradients', '/gradients/aurora-gradient', '/for/app-makers', ...TOOLS.map((t) => t.href).filter((h) => h.startsWith('/tools/'))];

test('no page asks another server for anything, or runs into its own policy', async ({ page, baseURL }) => {
  test.slow();
  const refused = refusals(page), outside: string[] = [];
  page.on('request', (r) => { if (![`${baseURL}/`, 'blob:', 'data:'].some((own) => r.url().startsWith(own))) outside.push(`${page.url()}: ${r.url()}`); });
  for (const path of PAGES) {
    await settled(page);
    expect((await page.goto(path))!.status(), path).toBe(200);
    await expect(page.locator('#poster')).toHaveCount(0);
    await expect(page.locator('main').first()).toBeVisible();
  }
  expect(outside).toEqual([]);
  expect(refused).toEqual([]);
});

test('whatever a page tries to send to another server, the browser refuses', async ({ page }) => {
  await page.goto('/tools/screenshot');
  await page.evaluate(() => {
    const seen: string[] = (window as unknown as { seen: string[] }).seen = [];
    addEventListener('securitypolicyviolation', (e) => seen.push(e.effectiveDirective));
    void fetch('https://example.com/fetch', { method: 'POST', body: 'a picture' }).catch(() => {});
    navigator.sendBeacon('https://example.com/beacon', 'a picture');
    new Image().src = 'https://example.com/image?a-picture';
    try { new WebSocket('wss://example.com/socket'); } catch { /* refused at once */ }
  });
  await expect.poll(() => page.evaluate(() => (window as unknown as { seen: string[] }).seen.toSorted())).toEqual(['connect-src', 'connect-src', 'connect-src', 'img-src']);
});

test('a visit is counted without the work that a shared link carries', () => {
  expect(pageAddress('https://healingstudio.vercel.app/tools/pattern#s=eyJhIjoxfQ')).toBe('https://healingstudio.vercel.app/tools/pattern');
  expect(pageAddress('https://healingstudio.vercel.app/tools/gradient?style=mesh#d=eyJhIjoxfQ')).toBe('https://healingstudio.vercel.app/tools/gradient?style=mesh');
  expect(pageAddress('https://healingstudio.vercel.app/')).toBe('https://healingstudio.vercel.app/');
});

test('the privacy page is one step from the home page and from every footer', async ({ page, request }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'your files never leave your device' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle('Privacy · Healing Studio');
  await page.goto('/gradients');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  expect(await (await request.get('/sitemap.xml')).text()).toContain('/privacy</loc>');
});
