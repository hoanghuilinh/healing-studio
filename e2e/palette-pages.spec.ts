import { expect, test } from '@playwright/test';
import { PALETTE_PAGES, paletteImage } from '../src/data/palette-pages';
import { isSettings } from '../src/tools/image-palette/settings';
import { toCode } from '../src/lib/tokens';
import { axe } from './axe';

/** The colours the page names, in its order. Only Chromium makes pictures smaller in exactly the way they were found in: elsewhere a colour moves a little. */
const same = (found: string[], named: string[], exactly: boolean) => {
  if (exactly) return found.join() === named.join();
  const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return found.length === named.length && named.every((n) => found.some((f) => parts(f).every((v, i) => Math.abs(v - parts(n)[i]) <= 12)));
};

test('image palette pages: settings the tool accepts, pictures, sitemap and 404', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const there = async (src: string) => expect((await request.get(src)).status(), src).toBe(200);
  for (const p of PALETTE_PAGES) {
    expect(sitemap).toContain(`/tools/image-palette/${p.slug}</loc>`);
    await there(`/og/palette-${p.slug}.jpg`);
    for (const [i, l] of p.looks.entries()) {
      expect(isSettings(l.set), `${p.slug} ${i}`).toBe(true);
      await there(l.picture);
      await there(paletteImage(p.slug, i).src);
    }
  }
  expect((await request.get('/tools/image-palette/nothing')).status()).toBe(404);
});

test('image palette pages: the tool opens on the picture and finds the colours on the page', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const p of PALETTE_PAGES) {
    await page.goto(`/tools/image-palette/${p.slug}`);
    await page.locator(`a[href*="template=${p.slug}"]`).first().click();
    await expect(page).toHaveURL(/\/tools\/image-palette$/);
    const found = page.locator('.stage-ring-label em');
    await expect(found, p.slug).toHaveCount(p.colours.length);
    const colours = await found.allTextContents();
    expect(same(colours, p.colours, browserName === 'chromium'), `${p.slug}: ${colours}, not ${p.colours}`).toBe(true);
    await expect(page.getByRole('group', { name: 'Look' }).getByRole('button', { pressed: true })).toHaveText({ main: 'Main', vivid: 'Vivid', muted: 'Muted' }[p.looks[0].set.look]);
  }
});

test('image palette: a flat logo gives its own colours, not the blends along its edges', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/image-palette?template=logo-color-extractor&look=0');
  const svg = (inside: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 30" width="900" height="300">${inside}</svg>`);
  const found = page.locator('.stage-ring-label em');
  const add = (name: string, inside: string) => page.locator('input[type=file]').setInputFiles({ name, mimeType: 'image/svg+xml', buffer: svg(inside) });
  await add('three.svg', '<circle cx="15" cy="15" r="14" fill="#111111"/><circle cx="15" cy="15" r="7" fill="#FFFFFF"/><circle cx="60" cy="15" r="14" fill="#E11D48"/>');
  await expect.poll(async () => (await found.allTextContents()).sort()).toEqual(['#111111', '#E11D48', '#FFFFFF']);
  await add('two.svg', '<rect width="90" height="30" fill="#1E3A8A"/><path d="M20 25 45 4l25 21z" fill="#FFFFFF"/>');
  await expect.poll(async () => (await found.allTextContents()).sort()).toEqual(['#1E3A8A', '#FFFFFF']);
});

test('image palette: thin outlines and palettes of single pixels keep their colours', async ({ page }) => {
  await page.goto('/tools/image-palette');
  const found = page.locator('.stage-ring-label em');
  const add = (name: string, mimeType: string, buffer: Buffer) => page.locator('input[type=file]').setInputFiles({ name, mimeType, buffer });
  for (const line of [5, 8]) {
    await add(`outline-${line}.svg`, 'image/svg+xml', Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="#fff"/><circle cx="400" cy="400" r="250" fill="#0B2A6B" stroke="#7F97C9" stroke-width="${line}"/></svg>`));
    await expect.poll(async () => (await found.allTextContents()).sort(), `${line}px`).toEqual(['#0B2A6B', '#7F97C9', '#FFFFFF']);
  }
  const row = ['#081B3A', '#17397A', '#2D62C4', '#6C9BEB', '#C6DBFA'];
  const png = await page.evaluate((colours) => {
    const c = document.createElement('canvas');
    c.width = colours.length; c.height = 1;
    colours.forEach((x, i) => { const g = c.getContext('2d')!; g.fillStyle = x; g.fillRect(i, 0, 1, 1); });
    return c.toDataURL('image/png').split(',')[1];
  }, row);
  await add('row.png', 'image/png', Buffer.from(png, 'base64'));
  await expect.poll(async () => (await found.allTextContents()).sort()).toEqual(row);
});

test('image palette: the same colours when the browser cannot start a worker', async ({ page, browserName }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'Worker', { value: class { constructor() { throw new Error('blocked'); } } }); });
  const p = PALETTE_PAGES[0];
  await page.goto(`/tools/image-palette?template=${p.slug}&look=0`);
  const found = page.locator('.stage-ring-label em');
  await expect(found).toHaveCount(p.colours.length);
  const colours = await found.allTextContents();
  expect(same(colours, p.colours, browserName === 'chromium'), `${colours}, not ${p.colours}`).toBe(true);
});

test('image palette pages: Tailwind keeps its own black and white', () => {
  const css = toCode([{ name: 'Black', hex: '#0A0A2D' }, { name: 'White', hex: '#FFFFFF' }], 'tailwind', 'hex');
  expect(css).toContain('--color-near-black: #0A0A2D;');
  expect(css).toContain('--color-white: #FFFFFF;');
});

for (const theme of ['light', 'dark']) {
  test(`image palette pages: no axe violations and nothing wider than a phone, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [slug, width] of [['tailwind-colors-from-image', 320], ['muted-color-palette', 320], ['css-variables-from-image', 1280], ['logo-color-extractor', 1280]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/image-palette/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), slug).toEqual([]);
    }
  });
}
