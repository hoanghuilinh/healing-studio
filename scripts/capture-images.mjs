// Draws the pictures for the style pages and share cards with the real WebGL renderer.
// Run `npm run dev` first, then `npm run images`. Writes:
//   public/gradients/<slug>.webp            1600x900 main picture
//   public/gradients/<slug>-<key>.webp      640x360 examples (3 per style)
//   public/og/<slug>.jpg                     1200x630 share card with the style name
//   public/og/gradient-tool.jpg              1200x630 share card for the gradient tool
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
// Only some styles: `npm run images -- rang melt` redraws just those.
const only = process.argv.slice(2);
const todo = only.length ? pages.filter((p) => only.includes(p.style)) : pages;
const image = async (file, style, palette, w, h, soften) => {
  const b64 = await page.evaluate(([s, p, ww, hh, so]) => window.captureImage(s, p, ww, hh, so), [style, palette, w, h, soften]);
  await writeFile(file, Buffer.from(b64, 'base64'));
};

for (const p of todo) {
  await image(`public/gradients/${p.slug}.webp`, p.style, p.heroPalette, 1600, 900);
  for (const v of p.variants) await image(`public/gradients/${p.slug}-${v.key}.webp`, p.style, v.palette, 640, 360, v.soften);
  process.stdout.write(`${p.slug} `);
}

for (const p of todo) {
  // Rang, Melt and Kasane export true 16-bit PNG, which few gradient tools do: say so on the card.
  const pro = ['rang', 'melt', 'kasane'].includes(p.style);
  const line = pro ? 'Free gradient generator by Healing Studio. True 16-bit PNG.' : 'Free gradient generator by Healing Studio';
  await card(`public/og/${p.slug}.jpg`, { style: p.style, palette: p.heroPalette, title: p.title, line });
}
if (!only.length) {
  await card('public/og/gradient-tool.jpg', { style: 'aurora', palette: 'electric', title: 'Healing Studio', line: 'Free gradient generator. 34 styles. PNG, CSS and video.' });
  await card('public/og.jpg', { style: 'melt', palette: 'd-melt', title: 'Healing Studio', line: 'Free design tools in your browser. No sign-up.' });
}

await browser.close();
console.log(`\nDone: ${todo.length} styles.`);
