// Draws the pictures for the style pages and share cards with the real WebGL renderer.
// Run `npm run dev` first, then `npm run images`. Writes:
//   public/gradients/<slug>.webp            1600x900 main picture
//   public/gradients/<slug>-<palette>.webp  640x360 examples (3 per style)
//   public/og/<slug>.jpg                     1200x630 share card with the style name
//   public/og.jpg                            1200x630 share card for the home page
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const BASE = process.env.CAPTURE_URL ?? 'http://localhost:3000';

await mkdir('public/gradients', { recursive: true });
await mkdir('public/og', { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

const card = async (file, q) => {
  await page.goto(`${BASE}/capture?${new URLSearchParams(q)}`);
  await page.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
  await page.screenshot({ path: file, type: 'jpeg', quality: 86 });
};

await page.goto(`${BASE}/capture`);
await page.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
// The style list comes from the app itself (src/data/style-pages.ts).
const pages = await page.evaluate(() => window.capturePages);
const image = async (file, style, palette, w, h) => {
  const b64 = await page.evaluate(([s, p, ww, hh]) => window.captureImage(s, p, ww, hh), [style, palette, w, h]);
  await writeFile(file, Buffer.from(b64, 'base64'));
};

for (const p of pages) {
  await image(`public/gradients/${p.slug}.webp`, p.style, p.heroPalette, 1600, 900);
  for (const v of p.variantPalettes) await image(`public/gradients/${p.slug}-${v}.webp`, p.style, v, 640, 360);
  process.stdout.write(`${p.slug} `);
}

for (const p of pages) {
  await card(`public/og/${p.slug}.jpg`, { style: p.style, palette: p.heroPalette, title: p.title, line: 'Free gradient generator by Healing Studio' });
}
await card('public/og.jpg', { style: 'aurora', palette: 'electric', title: 'Healing Studio', line: 'Free gradient generator. 34 styles. PNG, CSS and video.' });

await browser.close();
console.log(`\nDone: ${pages.length} styles.`);
