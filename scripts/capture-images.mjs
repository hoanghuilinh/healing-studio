// Draws the pictures for the style pages and share cards with the real WebGL renderer.
// Run `npm run dev` first, then `npm run images`. Writes:
//   public/gradients/<slug>.webp            1600x900 main picture
//   public/gradients/<slug>-<key>.webp      640x360 examples (3 per style)
//   public/og/<slug>.jpg                     1200x630 share card with the style name
//   public/og/gradient-tool.jpg              1200x630 share card for the gradient tool
//   public/og.jpg                            1200x630 share card for the home page
//   public/tools/screenshot.webp             1600x900 picture of the screenshot studio (home page card)
//   public/og/screenshot-tool.jpg            1200x630 share card for the screenshot studio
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
// Only some styles: `npm run images -- rang melt` redraws just those (`tools`: the tool pictures).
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

// `npm run images -- tools` redraws only these.
if (!only.length || only.includes('tools')) {
  // The screenshot studio, showing what it does: the gradient tool's own screenshot in a browser frame.
  await mkdir('public/tools', { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
  const shot = await ctx.newPage();
  await shot.goto(`${BASE}/tools/gradient`);
  await shot.locator('.bar-title').waitFor();
  await shot.addStyleTag({ content: 'nextjs-portal { display: none !important; }' }); // the dev server's badge
  await shot.waitForTimeout(4000); // thumbnails and the canvas settle
  const studio = await shot.screenshot({ type: 'png' });
  await shot.goto(`${BASE}/tools/screenshot`);
  await shot.locator('input[type=file]').setInputFiles({ name: 'healing-studio.png', mimeType: 'image/png', buffer: studio });
  await shot.getByRole('button', { name: 'X post' }).click();
  await shot.getByRole('button', { name: 'Mesh, Sunset' }).click();
  const save = async (format, file) => {
    await shot.getByRole('group', { name: 'Format' }).getByRole('button', { name: format }).click();
    const [dl] = await Promise.all([shot.waitForEvent('download'), shot.getByRole('button', { name: 'Download' }).first().click()]);
    await dl.saveAs(file);
  };
  await save('WebP', 'public/tools/screenshot.webp');
  // Share card: the same picture, cropped to 1200x630.
  const png = 'public/tools/.screenshot.png';
  await save('PNG', png);
  const { readFile, rm } = await import('node:fs/promises');
  const b64 = (await readFile(png)).toString('base64');
  await rm(png);
  const jpg = await shot.evaluate(async (src) => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 1200; c.height = 630;
    const k = Math.max(1200 / img.width, 630 / img.height);
    c.getContext('2d').drawImage(img, (1200 - img.width * k) / 2, (630 - img.height * k) / 2, img.width * k, img.height * k);
    return c.toDataURL('image/jpeg', 0.86).split(',')[1];
  }, b64);
  await writeFile('public/og/screenshot-tool.jpg', Buffer.from(jpg, 'base64'));
  await ctx.close();
}

await browser.close();
console.log(`\nDone: ${todo.length} styles.`);
