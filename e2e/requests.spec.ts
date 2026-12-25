import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/**
 * What a visit costs. The site lives on a free plan that counts every request and every picture made for it, and
 * stops when they are used up (docs/HANDOFF.md). So its pictures are files of its own, in two sizes, and another
 * page is fetched once somebody is about to open it.
 */

/** The width of a WebP, from its first bytes. */
function widthOf(file: string): number {
  const d = readFileSync(`public${file}`), kind = d.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return d.readUInt16LE(26) & 0x3fff;
  if (kind === 'VP8L') return (d.readUInt32LE(21) & 0x3fff) + 1;
  return d.readUIntLE(24, 3) + 1;
}

test('the pictures of every page are files of the site, as wide as the page says', async ({ request, browserName }) => {
  test.skip(browserName !== 'chromium', 'The pages are the same for every browser');
  const paths = [...(await (await request.get('/sitemap.xml')).text()).matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || '/');
  const said = new Map<string, number>(), wrong: string[] = [];
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    if (html.includes('/_next/image')) wrong.push(`${path} asks the image service`);
    for (const [, set] of html.matchAll(/\ssrcset="([^"]+)"/gi)) {
      for (const one of set.split(', ')) { const [file, width] = one.split(' '); if (/^\/.*\.webp$/.test(file)) said.set(file, parseInt(width)); }
    }
  }
  expect(said.size).toBeGreaterThan(600); // the pictures were found
  for (const [file, width] of said) if (widthOf(file) !== width) wrong.push(`${file} is ${widthOf(file)} pixels wide, not ${width}`);
  // One that a new picture did not get shows nothing on small places: `npm run images` makes it.
  for (const dir of ['/gradients', '/tools']) {
    const files = readdirSync(`public${dir}`);
    for (const f of files) if (f.endsWith('.webp') && !f.endsWith('.half.webp') && !f.startsWith('sample-') && !files.includes(f.replace('.webp', '.half.webp'))) wrong.push(`${dir}/${f} has no half`);
  }
  expect(wrong).toEqual([]);
});

test('no pictures are made on request, and a browser keeps those it has', async ({ request }) => {
  expect((await request.get('/_next/image?url=%2Fgradients%2Faurora-gradient.webp&w=640&q=75')).status()).toBe(404);
  for (const file of ['/gradients/aurora-gradient.webp', '/gradients/aurora-gradient.half.webp', '/tools/pattern.webp', '/tools/sample-logo.svg']) {
    const res = await request.get(file);
    expect(res.status(), file).toBe(200);
    expect(res.headers()['cache-control'], file).toContain('max-age=86400');
  }
});

// The names of pages are checked by a function (src/proxy.ts), and each time it runs counts too.
test('a picture runs no function, the address of a page does', () => {
  const built = '.next/server/functions-config-manifest.json';
  test.skip(!existsSync(built), 'Only where the site was built');
  const { functions } = JSON.parse(readFileSync(built, 'utf8')) as { functions: Record<string, { matchers?: { regexp: string }[] }> };
  const ways = Object.values(functions).flatMap((f) => f.matchers ?? []).map((m) => new RegExp(m.regexp)), runs = (path: string) => ways.some((w) => w.test(path));
  for (const page of ['/gradients/aurora-gradient', '/tools/pattern/dot-pattern', '/for/app-makers']) expect(runs(page), page).toBe(true);
  for (const file of ['/', '/gradients', '/gradients/aurora-gradient.webp', '/gradients/aurora-gradient-lagoon.half.webp', '/tools/pattern.webp', '/_next/static/x.js']) expect(runs(file), file).toBe(false);
});

test('another page is fetched once somebody is about to open it', async ({ page }) => {
  const pages: string[] = [];
  let all = 0;
  page.on('request', (r) => { all += 1; if (r.headers().rsc) pages.push(new URL(r.url()).pathname); });
  await page.goto('/', { waitUntil: 'networkidle' });
  // Everything has been in view.
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(pages).toEqual([]);
  expect(all).toBeLessThan(50);
  const way = page.getByRole('main').getByRole('link', { name: 'Free tools for social media images' });
  await way.hover();
  await expect.poll(() => pages).toContain('/for/social-media');
  await way.click();
  await expect(page.getByRole('heading', { level: 1, name: 'Free tools for social media images' })).toBeVisible();
});
