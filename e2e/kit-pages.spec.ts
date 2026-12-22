import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { KIT_PAGES, kitImage } from '../src/data/kit-pages';
import { COLOURS, isKit, kitCode, kitOf } from '../src/tools/design-kit/kit';
import { axe } from './axe';

test('design kit pages: kits of ready-made parts, pictures, sitemap and 404', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const there = async (src: string) => expect((await request.get(src)).status(), src).toBe(200);
  for (const p of KIT_PAGES) {
    expect(sitemap).toContain(`/tools/design-kit/${p.slug}</loc>`);
    await there(`/og/kit-${p.slug}.jpg`);
    for (const [i, l] of p.looks.entries()) {
      expect(isKit(l.set) && !Object.values(l.set).includes('own'), `${p.slug} ${i}`).toBe(true);
      await there(kitImage(p.slug, i).src);
    }
  }
  expect((await request.get('/tools/design-kit/nothing')).status()).toBe(404);
});

test('design kit pages: the tool opens on the same file as the page shows', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [slug, file, label] of [['tailwind-theme-generator', 'design-kit.tailwind.css', 'Tailwind'], ['css-design-tokens', 'design-kit.css', 'CSS'], ['shadcn-theme-generator', 'design-kit.shadcn.css', 'shadcn/ui'], ['design-md-generator', 'DESIGN.md', 'AI guide']]) {
    await page.goto(`/tools/design-kit/${slug}`);
    const shown = await page.getByRole('region', { name: file, exact: true }).textContent();
    await page.getByRole('link', { name: 'Make your own' }).first().click();
    await expect(page).toHaveURL(/\/tools\/design-kit$/);
    expect(await page.getByRole('region', { name: `${label} code` }).textContent(), slug).toBe(shown);
  }
});

test('design kit: the shadcn/ui file has every name shadcn/ui reads, and text on each colour reads', () => {
  const blocks = (css: string) => [':root', '.dark'].map((s) => Object.fromEntries([...css.split(`\n${s} {`)[1].split('\n}')[0].matchAll(/--([a-z0-9-]+): ([^;]+);/g)].map((m) => [m[1], m[2]])));
  const theirs = blocks(readFileSync('src/app/globals.css', 'utf8'));
  const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const nothing = { colour: null, shadow: null, motion: null, loader: null, sound: null, glass: null, shimmer: null, type: null };
  for (const c of COLOURS) {
    const ours = blocks(kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, colour: c.id }, nothing), 'shadcn'));
    ours.forEach((mode, i) => {
      expect(Object.keys(mode).sort()).toEqual(Object.keys(theirs[i]).sort());
      for (const [back, text] of [...Object.keys(mode).filter((n) => n.endsWith('-foreground')).map((n) => [n.replace('-foreground', ''), n]), ['background', 'foreground'], ['background', 'muted-foreground'], ['background', 'destructive']]) {
        expect(ratio(mode[back], mode[text]), `${c.id} ${i ? 'dark' : 'light'}: ${text} on ${back}`).toBeGreaterThanOrEqual(4.5);
      }
      // The destructive button: its text on a tenth of the same colour over the page.
      const tint = `#${[1, 3, 5].map((k) => Math.round(parseInt(mode.destructive.slice(k, k + 2), 16) * 0.1 + parseInt(mode.background.slice(k, k + 2), 16) * 0.9).toString(16).padStart(2, '0')).join('')}`;
      expect(ratio(tint, mode.destructive), `${c.id} ${i ? 'dark' : 'light'}: destructive button`).toBeGreaterThanOrEqual(4.5);
    });
  }
});

for (const theme of ['light', 'dark']) {
  test(`design kit pages: no axe violations and nothing wider than a phone, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [slug, width] of [['tailwind-theme-generator', 320], ['shadcn-theme-generator', 320], ['design-md-generator', 320], ['css-design-tokens', 1280]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/design-kit/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), slug).toEqual([]);
    }
  });
}
