// Draws the pictures for the style pages and share cards with the real WebGL renderer.
// Run `npm run dev` first, then `npm run images`. Writes:
//   public/gradients/<slug>.webp            1600x900 main picture
//   public/gradients/<slug>-<key>.webp      640x360 examples (3 per style)
//   *.half.webp                             beside each of these and those below, half as wide, for small places
//   public/og/<slug>.jpg                     1200x630 share card with the style name
//   public/og/gradient-tool.jpg              1200x630 share card for the gradient tool
//   public/og.jpg                            1200x630 share card for the home page
//   public/tools/screenshot.webp             1600x900 picture of the screenshot studio (home page card)
//   public/og/screenshot-tool.jpg            1200x630 share card for the screenshot studio
//   public/tools/logo-grid.webp              1600x900 picture of the logo grid (home page card)
//   public/og/logo-grid-tool.jpg             1200x630 share card for the logo grid
//   public/tools/app-icon.webp               1600x900 picture of the app icon maker (home page card)
//   public/og/app-icon-tool.jpg              1200x630 share card for the app icon maker
//   public/tools/image-effects.webp          1600x900 picture of image effects (`npm run images -- image-effects`)
//   public/og/image-effects-tool.jpg         1200x630 share card for image effects
//   public/tools/image-compressor.webp       1600x900 its sample before and after (`npm run images -- image-compressor`)
//   public/og/image-compressor-tool.jpg      1200x630 share card for the image compressor
//   public/tools/transparent-background.webp 1600x900 its sample on white, on checks and on a gradient (`npm run images -- transparent-background`)
//   public/og/transparent-background-tool.jpg 1200x630 share card for transparent backgrounds
//   public/og/transparent-background-<slug>.jpg share cards for its pages
//   public/tools/image-palette.webp          1600x900 sample picture and its palette (`npm run images -- image-palette`)
//   public/og/image-palette-tool.jpg         1200x630 share card for the image palette
//   public/tools/color-scale.webp            1600x900 the starting colour scales (`npm run images -- color-scale`)
//   public/og/color-scale-tool.jpg           1200x630 share card for the colour scales
//   public/tools/color-converter.webp        1600x900 one blue in four notations (`npm run images -- color-converter`)
//   public/og/color-converter-tool.jpg       1200x630 share card for the colour converter, and one for each of its pages
//   public/tools/contrast-checker.webp       1600x900 eight pairs of colours with their contrast (`npm run images -- contrast-checker`)
//   public/og/contrast-checker-tool.jpg      1200x630 share card for the contrast checker, and one for each of its pages
//   public/tools/type-scale.webp             1600x900 one line of words in five sizes (`npm run images -- type-scale`)
//   public/og/type-scale-tool.jpg            1200x630 share card for the type scale, and one for each of its pages
//   public/tools/css-gradient.webp           1600x900 a gradient as a background, in words, as a border and over a photo (`npm run images -- css-gradient`)
//   public/og/css-gradient-tool.jpg          1200x630 share card for the CSS gradient tool, and one for each of its pages
//   public/tools/shape.webp                  1600x900 a wave between two sections, layered peaks and a photo in a blob (`npm run images -- shape`)
//   public/og/shape-tool.jpg                 1200x630 share card for the waves and blobs, and one for each of its pages
//   public/tools/qr-code.webp                1600x900 a card with a code, and four codes in different looks and colors (`npm run images -- qr-code`)
//   public/og/qr-code-tool.jpg               1200x630 share card for the QR codes, and one for each of its pages
//   public/tools/sample-codes.webp           1200x800 two codes on a wall, what the page that reads codes begins with (`npm run images -- qr-code`)
//   public/tools/sample-flyer.webp           1200x800 a flyer with a code that is hard to scan, what the page that checks codes begins with
//   public/tools/sample-shots.webp           1280x640 a code in eight bad pictures, taken by e2e/photo.ts
//   public/tools/sample-damage.webp          1280x640 a code that eight things have happened to, from the same camera
//   public/tools/sample-worn-label.webp      900x900 a torn and stained label, what the page about damaged codes begins with
//   public/tools/sample-mail-code.jpg        100x100 a code as it comes by mail: small, and saved twice as a JPG
//   public/tools/{shadow,easing,design-kit,loader,ui-sounds,glass,shimmer}.webp     1600x900 shadows and curves (`npm run images -- interface`), share cards in public/og
//   public/og/for-<page>.jpg                 1200x630 share card for each page that gathers tools (`npm run images -- for`)
//   public/tools/wallpaper.webp              1600x900 the wallpapers on three devices (`npm run images -- wallpaper`)
//   public/og/wallpaper-tool.jpg             1200x630 share card for the wallpapers
//   public/tools/wallpaper-<page>.webp       pictures of each wallpaper page, and public/og/ (`npm run images -- wallpaper-pages`)
//   public/tools/effect-<page>.webp          pictures of each effect page, and public/og/ (`npm run images -- effect-pages`)
//   public/tools/icon-<page>.webp            pictures of each platform page, public/og/icon- and grid- (`npm run images -- icon-pages`)
//   public/tools/palette-<page>.webp         cards of each image palette page, and public/og/ (`npm run images -- palette-pages`)
//   public/tools/kit-<page>.webp             the sample in each design kit page, and public/og/ (`npm run images -- kit-pages`)
//   public/tools/pattern.webp                1600x900 six patterns (`npm run images -- pattern`)
//   public/og/pattern-tool.jpg               1200x630 share card for the patterns
//   public/tools/{showcase-video,logo-intro}.webp 1600x900 a frame of each video tool's sample, share cards in public/og (`npm run images -- video`)
//   public/tools/logo-intro-<page>.webp      frames of each logo intro page, and public/og/
//   public/tools/showcase-<template>.webp    a frame of each showcase video template, and public/og/
//   public/tools/pattern-<page>.webp         1200x900 picture of each pattern page, -2 to -4 its other colours (640x480)
//   public/og/pattern-<page>.jpg             1200x630 share card of each pattern page
//   public/tools/sample-desktop.webp         samples shown in the mockup studio before pictures are added
//   public/tools/sample-phone.webp
//   public/tools/sample-{tablet,poster,card,card-back}.webp  what stands on its other devices (`npm run images -- mockup`)
//   public/tools/sample-phone-page.webp      a page on a phone, long enough to scroll: what the video tool shows in phones (`npm run images -- video`)
//   public/tools/mockup.webp                 1600x900 picture of the mockup studio (`npm run images -- mockup`)
//   public/og/mockup-tool.jpg                1200x630 share card for the mockup studio
//   public/tools/mockup-<scene page>.webp    1200x900 picture of each mockup scene page
//   public/og/mockup-<scene page>.jpg        1200x630 share card of each scene page
//   public/tools/screenshot-<template>.webp  example of each screenshot template, at its size
//   public/og/screenshot-<template>.jpg      1200x630 share card of each template
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile as write } from 'node:fs/promises';
import { chromium } from '@playwright/test';

/** What this run has written: those pictures get a new half at the end. */
const written = new Set();
const writeFile = (file, data) => { written.add(file); return write(file, data); };

const BASE = process.env.CAPTURE_URL ?? 'http://localhost:3000';

await mkdir('public/gradients', { recursive: true });
await mkdir('public/og', { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

/** What the window of this page shows, as WebP. */
const webp = async (p, file) => {
  const png = (await p.screenshot()).toString('base64');
  await writeFile(file, Buffer.from(await p.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.9).split(',')[1];
  }, png), 'base64'));
};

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

/**
 * Lays the picture of a page over the whole window. Each page has those of others in its links, mostly of the next ones: it goes back from one
 * to the one before until there is one that has it. They are drawn by their width, so that they can fill a card. `without`: parts of it to leave out.
 */
async function thumb(p, tool, slugs, slug, without) {
  for (let back = 1; !(await p.locator(`[data-thumb="${slug}"]`).count()) && back < slugs.length; back++) await p.goto(`${BASE}/tools/${tool}/${slugs.at(slugs.indexOf(slug) - back)}`);
  await p.locator(`[data-thumb="${slug}"]`).evaluate((thumb, without) => {
    document.querySelectorAll('#cover, nextjs-portal').forEach((e) => e.remove());
    const d = document.createElement('div');
    d.id = 'cover';
    d.style.cssText = 'position:fixed;inset:0;z-index:99';
    d.append(thumb.cloneNode(true));
    if (without) d.querySelectorAll(without).forEach((e) => e.remove());
    // A photo that is small in a link may have a larger one for the card.
    d.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; if (i.dataset.large) i.src = i.dataset.large; });
    document.body.append(d);
  }, without);
  await p.waitForFunction(() => [...document.querySelectorAll('#cover img')].every((i) => i.complete && i.naturalWidth));
  await p.waitForTimeout(300);
}
const slugsOf = async (p, tool) => {
  await p.goto(`${BASE}/tools/${tool}`);
  return p.locator(`a[href^="/tools/${tool}/"]`).evaluateAll((list) => list.map((a) => a.getAttribute('href').split('/').pop()));
};
/** Share cards for the pages of a tool. */
async function thumbCards(p, tool) {
  await p.setViewportSize({ width: 1200, height: 630 });
  const slugs = await slugsOf(p, tool);
  for (const slug of slugs) {
    await thumb(p, tool, slugs, slug);
    await p.screenshot({ path: `public/og/${tool}-${slug}.jpg`, type: 'jpeg', quality: 90 });
  }
}

/** Room for a status bar, as on a real phone: the camera of the frame covers the top. */
const STATUS_BAR = 'body { padding-top: 54px } body::before { content: "9:41"; position: fixed; top: 0; left: 0; right: 0; height: 54px; padding: 16px 0 0 48px; background: var(--card); font-size: 16px; font-weight: 600; z-index: 50 }';
const hideDevBadge = (p) => p.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });

/** A page to work a tool in, and what saves its picture and makes a share card of it. */
async function toolPage(deviceScaleFactor = 1) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor, acceptDownloads: true });
  const shot = await ctx.newPage();
  const save = async (format, file) => {
    await shot.getByRole('group', { name: 'Format' }).getByRole('button', { name: format }).click();
    const [dl] = await Promise.all([shot.waitForEvent('download'), shot.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
    await dl.saveAs(file);
  };
  /** The picture the tool makes, as PNG in base64. */
  const made = async () => {
    const png = 'public/tools/.made.png';
    await save('PNG', png);
    const b64 = (await readFile(png)).toString('base64');
    await rm(png);
    return b64;
  };
  // Share card from the picture, 1200x630: all over it when that cuts off next to nothing, else the whole picture on a light ground.
  const ogFrom = async (file, b64) => {
    const jpg = await shot.evaluate(async (src) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 1200; c.height = 630;
      const g = c.getContext('2d'), over = Math.abs((img.width * 630) / (img.height * 1200) - 1) < 0.08;
      const k = over ? Math.max(1200 / img.width, 630 / img.height) : Math.min(1072 / img.width, 534 / img.height), w = img.width * k, h = img.height * k, box = [(1200 - w) / 2, (630 - h) / 2, w, h];
      g.imageSmoothingQuality = 'high';
      if (!over) {
        g.fillStyle = '#F4F4F6'; g.fillRect(0, 0, 1200, 630);
        g.beginPath(); g.roundRect(...box, 20);
        g.shadowColor = 'rgba(0,0,0,0.2)'; g.shadowBlur = 48; g.shadowOffsetY = 16; g.fill();
        g.shadowColor = 'transparent'; g.clip();
      }
      g.drawImage(img, ...box);
      return c.toDataURL('image/jpeg', 0.86).split(',')[1];
    }, b64 ?? await made());
    await writeFile(file, Buffer.from(jpg, 'base64'));
  };
  // A PNG cut to another shape.
  const cut = async (b64, w, h, type, file) => writeFile(file, Buffer.from(await shot.evaluate(async ([src, ww, hh, tt]) => {
    const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode();
    const c = document.createElement('canvas'); c.width = ww; c.height = hh;
    const g = c.getContext('2d'), k = Math.max(ww / img.width, hh / img.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (ww - img.width * k) / 2, (hh - img.height * k) / 2, img.width * k, img.height * k);
    return c.toDataURL(tt, 0.86).split(',')[1];
  }, [b64, w, h, type]), 'base64'));
  return { ctx, shot, save, made, ogFrom, cut };
}

// `npm run images -- tools` redraws only these.
if (!only.length || only.includes('tools')) {
  // The screenshot studio, showing what it does with the gradient tool's own screenshot.
  await mkdir('public/tools', { recursive: true });
  const studioShot = async (viewport, scale, css) => {
    const c = await browser.newContext({ viewport, deviceScaleFactor: scale });
    const p = await c.newPage();
    await p.goto(`${BASE}/tools/gradient`);
    await p.locator('.bar-title').waitFor();
    await hideDevBadge(p);
    if (css) await p.addStyleTag({ content: css });
    await p.waitForTimeout(4000); // thumbnails and the canvas settle
    const png = await p.screenshot({ type: 'png' });
    await c.close();
    return png;
  };
  const desktop = await studioShot({ width: 1440, height: 900 }, 1);
  const phone = await studioShot({ width: 390, height: 844 }, 2, STATUS_BAR);
  // The mockup studio's samples: the same screenshots, as WebP.
  for (const [png, file] of [[desktop, 'public/tools/sample-desktop.webp'], [phone, 'public/tools/sample-phone.webp']]) {
    const webp = await page.evaluate(async (b64) => {
      const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode();
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0);
      return c.toDataURL('image/webp', 0.85).split(',')[1];
    }, png.toString('base64'));
    await writeFile(file, Buffer.from(webp, 'base64'));
  }
  const logo = await readFile('public/favicon.svg');

  const { ctx, shot, save, ogFrom } = await toolPage();

  // The tool's own pictures: the home page card and its share card.
  await shot.goto(`${BASE}/tools/screenshot`);
  await shot.locator('input[type=file]').setInputFiles({ name: 'healing-studio.png', mimeType: 'image/png', buffer: desktop });
  await shot.getByRole('button', { name: 'X post' }).click();
  await shot.getByRole('button', { name: 'Mesh, Sunset' }).click();
  await save('WebP', 'public/tools/screenshot.webp');
  await ogFrom('public/og/screenshot-tool.jpg');

  // One example per template (src/data/screenshot-templates.ts), opened the way its page opens it.
  const templates = await page.evaluate(() => window.captureTemplates);
  for (const t of templates) {
    await shot.evaluate(() => localStorage.clear());
    await shot.goto(`${BASE}/tools/screenshot?template=${t.slug}`);
    const file = t.sample === 'logo'
      ? { name: 'healing-studio.svg', mimeType: 'image/svg+xml', buffer: logo }
      : t.phone ? { name: 'healing-studio.png', mimeType: 'image/png', buffer: phone } : { name: 'healing-studio.png', mimeType: 'image/png', buffer: desktop };
    await shot.locator('input[type=file]').setInputFiles(file);
    await shot.waitForTimeout(1500); // the background is drawn
    await save('WebP', `public/tools/screenshot-${t.slug}.webp`);
    await ogFrom(`public/og/screenshot-${t.slug}.jpg`);
    process.stdout.write(`${t.slug} `);
  }

  // The logo grid: the Healing Studio logo on golden circles and the spiral, set on a card.
  await shot.evaluate(() => localStorage.clear());
  await shot.goto(`${BASE}/tools/logo-grid`);
  await shot.locator('input[type=file]').setInputFiles({ name: 'healing-studio.svg', mimeType: 'image/svg+xml', buffer: logo });
  await shot.getByRole('checkbox', { name: /^Golden spiral/ }).check();
  await shot.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'PNG' }).click();
  await shot.getByRole('group', { name: 'PNG size' }).getByRole('button', { name: '1024px' }).click();
  const gridPng = 'public/tools/.grid.png';
  const [dl] = await Promise.all([shot.waitForEvent('download'), shot.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  await dl.saveAs(gridPng);
  const grid64 = (await readFile(gridPng)).toString('base64');
  await rm(gridPng);
  for (const [w, h, type, file] of [[1600, 900, 'image/webp', 'public/tools/logo-grid.webp'], [1200, 630, 'image/jpeg', 'public/og/logo-grid-tool.jpg']]) {
    const out = await shot.evaluate(async ([src, ww, hh, tt]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = ww; c.height = hh;
      const g = c.getContext('2d');
      g.fillStyle = '#F4F4F6';
      g.fillRect(0, 0, ww, hh);
      const s = hh * 0.86;
      g.shadowColor = 'rgba(0,0,0,0.12)'; g.shadowBlur = hh * 0.05; g.shadowOffsetY = hh * 0.015;
      g.fillStyle = '#FFFFFF';
      g.beginPath(); g.roundRect((ww - s) / 2, (hh - s) / 2, s, s, s * 0.04); g.fill();
      g.shadowColor = 'transparent';
      g.save(); g.beginPath(); g.roundRect((ww - s) / 2, (hh - s) / 2, s, s, s * 0.04); g.clip();
      g.drawImage(img, (ww - s) / 2, (hh - s) / 2, s, s);
      g.restore();
      return c.toDataURL(tt, 0.86).split(',')[1];
    }, [grid64, w, h, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }

  // The app icon maker: three letter icons on three gradients and shapes.
  const icons = [];
  for (const [bg, shape, letters] of [['Aurora, Sunset', 'Squircle', 'Hs'], ['Mesh, Sunset', 'Circle', 'A'], ['Silk, Orchid', 'Rounded', 'Ok']]) {
    await shot.evaluate(() => localStorage.clear());
    await shot.goto(`${BASE}/tools/app-icon`);
    await shot.getByRole('textbox', { name: /Letters/ }).fill(letters);
    await shot.getByRole('button', { name: bg }).click();
    await shot.getByRole('group', { name: 'Shape' }).getByRole('button', { name: shape }).click();
    await shot.waitForTimeout(1500);
    const iconFile = 'public/tools/.icon.png';
    const [d] = await Promise.all([shot.waitForEvent('download'), shot.getByRole('button', { name: 'PNG 1024' }).click()]);
    await d.saveAs(iconFile);
    icons.push((await readFile(iconFile)).toString('base64'));
    await rm(iconFile);
  }
  for (const [w, h, type, file] of [[1600, 900, 'image/webp', 'public/tools/app-icon.webp'], [1200, 630, 'image/jpeg', 'public/og/app-icon-tool.jpg']]) {
    const out = await shot.evaluate(async ([srcs, ww, hh, tt]) => {
      const c = document.createElement('canvas');
      c.width = ww; c.height = hh;
      const g = c.getContext('2d');
      g.fillStyle = '#F4F4F6';
      g.fillRect(0, 0, ww, hh);
      const s = hh * 0.4, gap = s * 0.25, x0 = (ww - 3 * s - 2 * gap) / 2;
      for (let i = 0; i < srcs.length; i++) {
        const img = new Image();
        img.src = `data:image/png;base64,${srcs[i]}`;
        await img.decode();
        g.shadowColor = 'rgba(0,0,0,0.18)'; g.shadowBlur = s * 0.12; g.shadowOffsetY = s * 0.05;
        g.drawImage(img, x0 + i * (s + gap), (hh - s) / 2, s, s);
      }
      return c.toDataURL(tt, 0.86).split(',')[1];
    }, [icons, w, h, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }
  await ctx.close();
}

// Image effects: its own sample in duotone.
if (!only.length || only.includes('tools') || only.includes('image-effects')) {
  const { ctx, shot, made, cut } = await toolPage();
  await shot.goto(`${BASE}/tools/image-effects`);
  await shot.getByRole('button', { name: 'Night and pink' }).click();
  // Duotone and a light colour split only: grain and halftone dots do not compress (over 500 kB),
  // and this picture is shown on the home page and as the tool's poster.
  await shot.getByRole('slider', { name: 'Color split' }).focus();
  await shot.keyboard.press('Shift+ArrowRight');
  await shot.getByRole('slider', { name: 'Grain' }).focus();
  await shot.keyboard.press('Home');
  await shot.waitForTimeout(1500);
  const b64 = await made();
  await cut(b64, 1600, 900, 'image/webp', 'public/tools/image-effects.webp');
  await cut(b64, 1200, 630, 'image/jpeg', 'public/og/image-effects-tool.jpg');
  await ctx.close();
}

// Image compressor: its sample as it came and as it is now, the edge between them, and how large each of them is.
if (!only.length || only.includes('tools') || only.includes('image-compressor')) {
  const { ctx, shot } = await toolPage();
  await shot.goto(`${BASE}/tools/image-compressor`);
  await shot.getByRole('button', { name: 'Try it with a sample' }).click();
  await shot.getByRole('status').filter({ hasText: 'smaller' }).waitFor();
  for (const alt of ['As it came', 'As it is now']) await shot.locator(`img[alt="${alt}"]`).first().waitFor({ state: 'attached' });
  for (const [w, h, type, file] of [[1600, 900, 'image/webp', 'public/tools/image-compressor.webp'], [1200, 630, 'image/jpeg', 'public/og/image-compressor-tool.jpg']]) {
    const out = await shot.evaluate(async ([ww, hh, tt]) => {
      const pictures = await Promise.all(['As it came', 'As it is now'].map(async (alt) => { const i = new Image(); i.src = document.querySelector(`img[alt="${alt}"]`).src; await i.decode(); return i; }));
      const sizes = [...document.querySelectorAll('[aria-labelledby=canvas-name] span[aria-hidden]')].map((s) => /[\d.]+ [KM]B/.exec(s.textContent)?.[0]).filter(Boolean).slice(0, 2);
      const c = document.createElement('canvas'); c.width = ww; c.height = hh;
      const g = c.getContext('2d'), k = Math.max(ww / pictures[0].width, hh / pictures[0].height), one = ww / 1600;
      await document.fonts.ready;
      pictures.forEach((p, i) => { g.save(); g.beginPath(); g.rect(i ? ww / 2 : 0, 0, ww / 2, hh); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(p, (ww - p.width * k) / 2, (hh - p.height * k) / 2, p.width * k, p.height * k); g.restore(); });
      g.fillStyle = '#2F5BFF'; g.fillRect(ww / 2 - 4 * one, 0, 8 * one, hh);
      g.beginPath(); g.arc(ww / 2, hh / 2, 62 * one, 0, 7); g.fill();
      const swap = new Image(), symbol = document.getElementById('i-swap');
      swap.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="180" height="180" color="#fff">${symbol.innerHTML}</svg>`)}`;
      await swap.decode();
      g.drawImage(swap, ww / 2 - 34 * one, hh / 2 - 34 * one, 68 * one, 68 * one);
      g.font = `600 ${76 * one}px ${getComputedStyle(document.body).fontFamily}`; g.textBaseline = 'middle';
      sizes.forEach((words, i) => {
        const wide = g.measureText(words).width + 84 * one, high = 132 * one, x = i ? ww - wide - 56 * one : 56 * one, y = hh - high - 56 * one;
        g.fillStyle = '#17141F'; g.beginPath(); g.roundRect(x, y, wide, high, high / 2); g.fill();
        g.fillStyle = '#fff'; g.fillText(words, x + 42 * one, y + high / 2 + 4 * one);
      });
      return c.toDataURL(tt, 0.86).split(',')[1];
    }, [w, h, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }
  await thumbCards(shot, 'image-compressor');
  await ctx.close();
}

// Transparent background: one logo on the white it came with, without it, and in white on a gradient.
if (!only.length || only.includes('tools') || only.includes('transparent-background')) {
  const { ctx, shot } = await toolPage();
  await shot.goto(`${BASE}/tools/transparent-background`);
  const save = async (color) => {
    await shot.getByRole('group', { name: 'Color of the logo or the ink' }).getByRole('button', { name: color }).click();
    await shot.locator('[data-stage][aria-busy=false]').waitFor();
    const [dl] = await Promise.all([shot.waitForEvent('download'), shot.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
    return (await readFile(await dl.path())).toString('base64');
  };
  const made = [await save('As it is'), await save('White')];
  for (const [w, h, type, file] of [[1600, 900, 'image/webp', 'public/tools/transparent-background.webp'], [1200, 630, 'image/jpeg', 'public/og/transparent-background-tool.jpg']]) {
    const out = await shot.evaluate(async ([made, w, h, type]) => {
      const open = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
      const [own, white] = await Promise.all(made.map((b) => open(`data:image/png;base64,${b}`))), gradient = await open('/gradients/silk-gradient-sunset.webp');
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'), k = (w * 0.78) / own.width, x = (w - own.width * k) / 2, y = (h - own.height * k) / 2, side = w / 50;
      // Between the badge and the name, and after "Moon".
      const cuts = [0, x + own.width * 0.295 * k, x + own.width * 0.7205 * k, w];
      const cover = Math.max((cuts[3] - cuts[2]) / gradient.width, h / gradient.height);
      g.imageSmoothingQuality = 'high';
      [
        () => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); },
        () => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#DEDEDE'; for (let q = 0; q * side < h; q++) for (let p = q % 2; p * side < w; p += 2) g.fillRect(p * side, q * side, side, side); },
        () => g.drawImage(gradient, w - gradient.width * cover, 0, gradient.width * cover, gradient.height * cover),
      ].forEach((ground, i) => { g.save(); g.beginPath(); g.rect(cuts[i], 0, cuts[i + 1] - cuts[i], h); g.clip(); ground(); g.drawImage(i < 2 ? own : white, x, y, own.width * k, own.height * k); g.restore(); });
      return c.toDataURL(type, 0.9).split(',')[1];
    }, [made, w, h, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }
  await thumbCards(shot, 'transparent-background');
  await ctx.close();
}

// Mockup studio: each scene page's picture (its scene with the samples), and the tool's own card.
if (!only.length || only.includes('tools') || only.includes('mockup')) {
  const { ctx, shot, made, cut } = await toolPage();
  const mockups = await page.evaluate(() => window.captureMockups);

  // What stands on the devices before there are pictures: a screen for the tablet, a poster, and the two sides of a card.
  const tablet = await browser.newContext({ viewport: { width: 834, height: 1112 }, deviceScaleFactor: 1.2 }), screen = await tablet.newPage();
  await screen.goto(`${BASE}/tools/gradient`);
  await screen.locator('.bar-title').waitFor();
  await hideDevBadge(screen);
  await screen.addStyleTag({ content: 'body { padding-top: 26px } body::before { content: "9:41"; position: fixed; top: 0; left: 0; right: 0; height: 26px; padding: 7px 0 0 22px; background: var(--card); font-size: 13px; font-weight: 600; z-index: 50 }' });
  await screen.waitForTimeout(4000); // thumbnails and the canvas settle
  await cut((await screen.screenshot()).toString('base64'), 960, 1280, 'image/webp', 'public/tools/sample-tablet.webp');
  await tablet.close();

  const gradient = async (...args) => `url(data:image/webp;base64,${await page.evaluate((a) => window.captureImage(...a), args)}) center / cover`;
  const print = async (name, width, height, html) => {
    const sheet = await browser.newPage({ viewport: { width, height } });
    await sheet.goto(`${BASE}/capture`);
    await sheet.waitForFunction(() => document.body.dataset.ready === '1');
    await hideDevBadge(sheet);
    await sheet.addStyleTag({ content: '#print { position: fixed; inset: 0; z-index: 9; color: #17161B } #print > * { position: absolute } #print b { font-weight: 600; letter-spacing: -0.03em }' });
    await sheet.evaluate((inside) => { const el = document.createElement('div'); el.id = 'print'; el.innerHTML = inside; document.body.append(el); }, html);
    await sheet.waitForTimeout(500);
    await cut((await sheet.screenshot()).toString('base64'), width, height, 'image/webp', `public/tools/${name}.webp`);
    await sheet.close();
  };
  const row = 'left: 60px; right: 60px; display: flex; justify-content: space-between; font-size: 25px';
  await print('sample-poster', 900, 1350, `<div style="inset: 0; background: #F4EFE6"></div>
    <div style="left: 90px; top: 210px; width: 720px; height: 720px; border-radius: 50%; background: ${await gradient('silk', 'lagoon', 720, 720)}"></div>
    <div style="${row}; top: 56px"><span>Healing Studio</span><span>Color prints</span></div>
    <b style="left: 52px; bottom: 130px; font-size: 176px; line-height: 0.9; letter-spacing: -0.055em">Slow light</b>
    <div style="${row}; bottom: 56px"><span>One gradient, two words</span><span>50 × 75 cm</span></div>`);
  const mark = (fill) => `<svg width="92" height="92" viewBox="0 0 32 32"><defs><radialGradient id="a" cx="30%" cy="25%" r="90%"><stop stop-color="#EAF4FC"/><stop offset=".45" stop-color="#F09199"/><stop offset=".8" stop-color="#895B8A"/><stop offset="1" stop-color="#1E50A2"/></radialGradient></defs><rect width="32" height="32" rx="9" fill="${fill}"/></svg>`;
  await print('sample-card', 1054, 682, `<div style="inset: 0; background: #fff"></div><div style="left: 70px; top: 66px">${mark('url(#a)')}</div>
    <div style="left: 70px; bottom: 66px; font-size: 32px; line-height: 1.5"><b style="font-size: 62px; line-height: 1.1">Your name</b><br>Product designer</div>
    <div style="right: 70px; bottom: 66px; text-align: right; font-size: 29px; line-height: 1.5">you@yourbrand.com<br>yourbrand.com</div>`);
  await print('sample-card-back', 1054, 682, `<div style="inset: 0; background: ${await gradient('mesh', 'lagoon', 1054, 682)}; transform: scaleY(-1)"></div>
    <b style="left: 70px; top: 66px; display: flex; align-items: center; gap: 28px; color: #fff; font-size: 62px">${mark('#fff')}Your brand</b>`);

  const at = async (shape) => {
    await shot.getByRole('group', { name: 'Picture shape' }).getByRole('button', { name: shape }).click();
    return made();
  };
  for (const slug of mockups) {
    await shot.goto(`${BASE}/tools/mockup?template=${slug}`);
    await shot.waitForTimeout(2500);
    await cut(await at('4:3'), 1200, 900, 'image/webp', `public/tools/mockup-${slug}.webp`);
    // The share cards are wide: from the wide shape, or they would cut off the top and bottom of the device.
    const wide = await at('16:9');
    await cut(wide, 1200, 630, 'image/jpeg', `public/og/mockup-${slug}.jpg`);
    if (slug === 'laptop-and-phone-mockup') {
      await cut(wide, 1600, 900, 'image/webp', 'public/tools/mockup.webp');
      await cut(wide, 1200, 630, 'image/jpeg', 'public/og/mockup-tool.jpg');
    }
    process.stdout.write(`${slug} `);
  }
  await ctx.close();
}

// Image palette: its PNG card for the sample landscape, with the picture cropped to a wide shape.
if (!only.length || only.includes('tools') || only.includes('image-palette')) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/tools/image-palette`);
  await p.locator('.stage-ring').first().waitFor();
  await p.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'PNG' }).click();
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  const b64 = Buffer.concat(await (await dl.createReadStream()).toArray()).toString('base64');
  for (const [w, h, type, file] of [[1600, 900, 'image/webp', 'public/tools/image-palette.webp'], [1200, 630, 'image/jpeg', 'public/og/image-palette-tool.jpg']]) {
    const out = await p.evaluate(async ([src, ww, hh, tt]) => {
      const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode(); // 1600x1200, swatches from 840 down
      const c = document.createElement('canvas'); c.width = ww; c.height = hh;
      const g = c.getContext('2d'), k = ww / 1600, swatches = 300 * k, top = hh - swatches;
      const crop = top / k;
      g.drawImage(img, 0, (840 - crop) * 0.7, 1600, crop, 0, 0, ww, top);
      g.drawImage(img, 0, 900, 1600, 300, 0, top, ww, swatches);
      return c.toDataURL(tt, 0.86).split(',')[1];
    }, [b64, w, h, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }
  await ctx.close();
}

// Colour scales: the three the tool opens with, as bands.
if (!only.length || only.includes('tools') || only.includes('color-scale')) {
  await page.goto(`${BASE}/tools/color-scale`);
  await page.getByRole('group', { name: 'neutral scale' }).waitFor();
  const css = await page.getByRole('region', { name: 'CSS code' }).textContent();
  const rows = {};
  for (const [, name, step, hex] of css.matchAll(/--([a-z0-9-]+)-(\d+): (#[0-9A-F]{6});/g)) (rows[name] ??= []).push([step, hex]);
  for (const [w, h, type, file] of [[1600, 900, 'image/webp', 'public/tools/color-scale.webp'], [1200, 630, 'image/jpeg', 'public/og/color-scale-tool.jpg']]) {
    const out = await page.evaluate(async ([list, ww, hh, tt]) => {
      const c = document.createElement('canvas'); c.width = ww; c.height = hh;
      const g = c.getContext('2d'), pad = ww * 0.05, gap = pad / 2, cw = (ww - pad * 2) / 11, rh = (hh - pad * 2 - gap * (list.length - 1)) / list.length;
      await document.fonts.ready;
      const family = getComputedStyle(document.body).fontFamily;
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, ww, hh);
      list.forEach((shades, r) => {
        const y = pad + r * (rh + gap);
        g.save(); g.beginPath(); g.roundRect(pad, y, ww - pad * 2, rh, ww * 0.015); g.clip();
        shades.forEach(([step, hex], i) => {
          g.fillStyle = hex; g.fillRect(pad + i * cw, y, cw + 1, rh);
          g.fillStyle = Number(step) >= 600 ? '#FFFFFF' : '#000000';
          g.font = `600 ${ww * 0.0165}px ${family}`; g.textAlign = 'center';
          g.fillText(step, pad + (i + 0.5) * cw, y + rh - ww * 0.016);
        });
        g.restore();
      });
      return c.toDataURL(tt, 0.88).split(',')[1];
    }, [Object.values(rows), w, h, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }
}

// Colour converter: one blue in the notations people know, and a share card for each page about one conversion.
if (!only.length || only.includes('tools') || only.includes('color-converter')) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 } });
  const p = await ctx.newPage();
  /** Lays the values over their own colour, as large as they fit. Each row: a word before it (or none) and the value. */
  const lay = ({ colour, ink, rows, max = 9 }) => p.evaluate(([bg, fg, list, most]) => {
    document.querySelectorAll('#lay, nextjs-portal').forEach((e) => e.remove()); // the one before, and the dev server's own button
    const words = list.some(([word]) => word), box = document.createElement('div'), grid = document.createElement('div');
    box.id = 'lay';
    box.style.cssText = `position:fixed;inset:0;z-index:99;display:grid;align-content:center;justify-content:start;padding:0 7vw;background:${bg};color:${fg}`;
    grid.style.cssText = `display:grid;align-items:baseline;grid-template-columns:${words ? 'auto ' : ''}auto;gap:0.42em 0.6em;font-weight:600;font-size:${most}vw;letter-spacing:-0.035em;line-height:1.1;white-space:nowrap`;
    for (const [word, value] of list) {
      if (words) grid.append(Object.assign(document.createElement('span'), { textContent: word, style: 'font-size:0.42em;letter-spacing:0;opacity:0.85' }));
      grid.append(Object.assign(document.createElement('span'), { textContent: value }));
    }
    box.append(grid);
    document.body.append(box);
    grid.style.fontSize = `${Math.min(most, (most * innerWidth * 0.86) / grid.offsetWidth)}vw`;
  }, [colour, ink, rows, max]);
  const inkOn = (colour) => page.evaluate((css) => {
    const g = document.createElement('canvas').getContext('2d'); g.fillStyle = css; g.fillRect(0, 0, 1, 1);
    const [r, gr, b] = [...g.getImageData(0, 0, 1, 1).data].map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * gr + 0.0722 * b > 0.179 ? '#000000' : '#FFFFFF';
  }, colour);

  await p.goto(`${BASE}/tools/color-converter`);
  await p.getByRole('list', { name: 'This color in every format' }).waitFor();
  const formats = await p.getByRole('list', { name: 'This color in every format' }).getByRole('button').evaluateAll((all) => all.map((b) => [...b.children].slice(0, 2).map((s) => s.textContent.replace(/^Copy /, ''))));
  const rows = ['HEX', 'RGB', 'HSL', 'OKLCH'].map((word) => formats.find(([name]) => name === word));
  await lay({ colour: rows[0][1], ink: await inkOn(rows[0][1]), rows });
  await p.screenshot({ path: 'public/og/color-converter-tool.jpg', type: 'jpeg', quality: 90 });
  await p.setViewportSize({ width: 1600, height: 900 });
  await webp(p, 'public/tools/color-converter.webp');

  await p.setViewportSize({ width: 1200, height: 630 });
  await p.goto(`${BASE}/tools/color-converter`);
  const slugs = await p.locator('a[href^="/tools/color-converter/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href').split('/').pop()));
  for (const slug of slugs) {
    await p.goto(`${BASE}/tools/color-converter/${slug}`);
    if (await p.locator('[data-swatch]').count()) { // a colour in one notation and in the other
      const colour = await p.locator('[data-swatch]').evaluate((s) => s.style.background);
      const values = [await p.getByRole('main').getByRole('textbox').inputValue(), await p.getByRole('main').locator('output').textContent()];
      await lay({ colour, ink: await inkOn(colour), rows: values.map((v) => ['', v]) });
    } else if (await p.locator('[data-stage]').count()) { // all the colours there are
      await p.locator('[data-stage]').evaluate((s) => { document.querySelectorAll('nextjs-portal').forEach((e) => e.remove()); s.style.cssText = 'position:fixed;inset:0;z-index:99;width:100vw;height:100vh;aspect-ratio:auto;border-radius:0'; });
    } else { // the lines of a file, as they were and as they are
      const [before, after] = await p.getByRole('main').locator('pre').evaluateAll((all) => all.map((e) => e.textContent.match(/--primary: ([^;]+);/)[1]));
      await lay({ colour: '#18181B', ink: '#FFFFFF', rows: [['Before', `--primary: ${before}`], ['After', `--primary: ${after}`]] });
    }
    await p.screenshot({ path: `public/og/color-converter-${slug}.jpg`, type: 'jpeg', quality: 90 });
  }
  await ctx.close();
}

// Contrast checker: pairs in their own colours with the contrast the tool finds, and a share card for each page about one question.
if (!only.length || only.includes('tools') || only.includes('contrast-checker')) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage();
  const cover = (html) => p.evaluate((inner) => {
    document.querySelectorAll('#cover, nextjs-portal').forEach((e) => e.remove());
    const d = document.createElement('div');
    d.id = 'cover';
    d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;font-weight:600;letter-spacing:-0.03em;line-height:1.1';
    d.innerHTML = inner;
    document.body.append(d);
  }, html);
  const icon = (name, size) => `<svg style="display:block;width:${size};height:${size}"><use href="#i-${name}"/></svg>`;
  /** Two letters in a pair of colours, and the contrast under them. */
  const tile = ({ text, on, ratio, ok }, size) => `<div style="display:grid;place-content:center;justify-items:center;background:${on};color:${text}"><span style="font-size:${size}vw">Aa</span><span style="display:flex;align-items:center;gap:0.3em;margin-top:0.5em;font-size:${size * 0.26}vw;letter-spacing:0">${icon(ok ? 'check' : 'xmark', '0.9em')}${ratio}</span></div>`;

  const PAIRS = [['#FFFFFF', '#3B5BFF'], ['#0F172A', '#FFC83D'], ['#FFFFFF', '#F7A1A1'], ['#3B5BFF', '#EEF2FF'], ['#FFC83D', '#FFFFFF'], ['#F07C7C', '#0F172A'], ['#14532D', '#86EFAC'], ['#8B5CF6', '#5B21B6']];
  const tiles = [];
  for (const [text, on] of PAIRS) {
    await p.goto('about:blank');
    await p.goto(`${BASE}/tools/contrast-checker#text=${text.slice(1)}&on=${on.slice(1)}`);
    const ratio = await p.getByRole('status').first().locator('strong').textContent();
    tiles.push({ text, on, ratio, ok: parseFloat(ratio) >= 4.5 });
  }
  const all = `<div style="display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr">${tiles.map((t) => tile(t, 8)).join('')}</div>`;
  await cover(all);
  await webp(p, 'public/tools/contrast-checker.webp');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.screenshot({ path: 'public/og/contrast-checker-tool.jpg', type: 'jpeg', quality: 90 });

  await p.goto('about:blank');
  await p.goto(`${BASE}/tools/contrast-checker`);
  const slugs = await p.locator('a[href^="/tools/contrast-checker/"]').evaluateAll((links) => links.map((a) => a.getAttribute('href').split('/').pop()));
  for (const slug of slugs) {
    await p.goto(`${BASE}/tools/contrast-checker/${slug}`);
    const main = p.getByRole('main'), fields = await main.getByRole('textbox').evaluateAll((list) => list.map((f) => f.value));
    if (await p.locator('[data-stage]').count()) { // a palette, or words on a picture: as they are on the page
      await p.locator('[data-stage]').evaluate((s) => {
        document.querySelectorAll('nextjs-portal').forEach((e) => e.remove());
        const d = document.createElement('div'), table = s.tagName === 'TABLE';
        d.style.cssText = `position:fixed;inset:0;z-index:99;display:grid;background:#fff;color:#18181b;padding:${table ? '2vw' : 0}`;
        if (table) s.style.cssText = 'font-size:2.1vw;height:100%';
        else { s.style.cssText = 'gap:0'; for (const row of s.children) { row.style.cssText += ';aspect-ratio:auto;border-radius:0;height:50vh;padding:0 6vw;background-position:0 35%'; row.firstChild.style.fontSize = '5vw'; } }
        d.append(s);
        document.body.append(d);
      });
    } else if (fields.length === 1) { // black and white on one colour
      const rows = await main.locator('li:has(svg)').evaluateAll((list) => list.map((l) => { const said = [...l.querySelectorAll('span')].map((s) => s.textContent); return [/^(Black|White)$/, /^\d+\.\d+:1$/, /^(Pass|Fail)$/].map((r) => said.find((t) => r.test(t))); }));
      await cover(`<div style="display:grid;grid-template-columns:1fr 1fr">${rows.map(([ink, ratio, ok]) => tile({ text: ink, on: fields[0], ratio, ok: ok === 'Pass' }, 17)).join('')}</div>`);
    } else if (await main.getByText('Protanopia', { exact: true }).first().isVisible() && slug.includes('blind')) { // two colours as five kinds of eyes see them
      const seen = await main.locator('table').first().locator('tbody tr').first().locator('td').evaluateAll((cells) => cells.map((c) => [...c.querySelectorAll('span > span > span')].map((s) => s.style.background)));
      const names = await main.locator('table').first().locator('thead th').allTextContents();
      await cover(`<div style="display:grid;grid-template-columns:repeat(${seen.length},1fr)">${seen.map(([a, b], i) => `<div style="display:grid;grid-template-rows:1fr 1fr;position:relative"><span style="background:${a}"></span><span style="background:${b}"></span><span style="position:absolute;left:0;right:0;bottom:4vh;text-align:center;color:#fff;font-size:2.1vw;letter-spacing:0">${i ? names[i + 1] : 'Most people'}</span></div>`).join('')}</div>`);
    } else {
      const [value, words] = await main.getByRole('status').first().evaluate((s) => [...s.children].map((c) => c.textContent));
      await cover(`<div style="display:grid;align-content:center;padding:0 8vw;background:${fields[1]};color:${fields[0]}"><span style="font-size:17vw;letter-spacing:-0.05em">${value}</span><span style="margin-top:0.9em;font-size:3.2vw;letter-spacing:-0.01em">${words}</span></div>`);
    }
    await p.screenshot({ path: `public/og/contrast-${slug}.jpg`, type: 'jpeg', quality: 90 });
  }
  await ctx.close();
}

// Type scale: words in five sizes of the scale the tool opens with, and a share card for each page about type.
if (!only.length || only.includes('tools') || only.includes('type-scale')) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage();
  const cover = (html) => p.evaluate((inner) => {
    document.querySelectorAll('#cover, nextjs-portal').forEach((e) => e.remove());
    const d = document.createElement('div');
    d.id = 'cover';
    d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;overflow:hidden;white-space:nowrap;background:#FFC83D;color:#18181b';
    d.innerHTML = inner;
    document.body.append(d);
  }, html);

  await p.goto(`${BASE}/tools/type-scale`);
  await p.getByRole('list', { name: 'Every size' }).waitFor();
  const rows = await p.getByRole('list', { name: 'Every size' }).getByRole('listitem').evaluateAll((list) => list.map((l) => { const s = getComputedStyle(l.querySelector('p')); return { size: parseFloat(s.fontSize), spacing: parseFloat(s.letterSpacing) || 0, weight: s.fontWeight }; }));
  const five = rows.filter((r, i) => i % 2 === 0).slice(0, 5), top = five[0].size;
  const words = `<div style="display:flex;flex-direction:column;justify-content:center;gap:0.4vw;padding:0 5vw">${five.map((r) => `<div style="display:flex;align-items:baseline;gap:3vw"><span style="width:7vw;text-align:right;font-size:1.9vw;font-weight:500">${Math.round(r.size)}</span><span style="font-size:${(r.size / top) * 17}vw;line-height:1.12;font-weight:600;letter-spacing:${r.spacing / r.size - 0.01}em">Good type</span></div>`).join('')}</div>`;
  await cover(words);
  await webp(p, 'public/tools/type-scale.webp');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.screenshot({ path: 'public/og/type-scale-tool.jpg', type: 'jpeg', quality: 90 });

  // What each page says of itself in two words stands beside the links to it.
  const said = {}, links = () => p.getByRole('main').locator('a[href^="/tools/type-scale/"]').evaluateAll((list) => list.map((a) => [a.getAttribute('href').split('/').pop(), [...a.querySelectorAll('span > span > span')].map((s) => s.textContent)]));
  await p.goto(`${BASE}/tools/type-scale`);
  const slugs = (await p.locator('a[href^="/tools/type-scale/"]').evaluateAll((list) => list.map((a) => a.getAttribute('href').split('/').pop())));
  for (const from of [slugs[0], slugs[8]]) { await p.goto(`${BASE}/tools/type-scale/${from}`); Object.assign(said, Object.fromEntries(await links())); }
  for (const slug of slugs) {
    await p.goto(`${BASE}/tools/type-scale/${slug}`);
    await cover(`<div style="display:grid;align-content:center;padding:0 7vw"><span style="font-size:19vw;line-height:1.1;font-weight:600;letter-spacing:-0.05em">${said[slug][0]}</span><span style="margin-top:0.5em;font-size:4.8vw;font-weight:500;letter-spacing:-0.01em">${said[slug][1]}</span></div>`);
    await p.screenshot({ path: `public/og/type-scale-${slug}.jpg`, type: 'jpeg', quality: 90 });
  }
  await ctx.close();
}

// CSS gradient: one picture for each use, with gradients that the tool starts with.
if (!only.length || only.includes('tools') || only.includes('css-gradient')) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/tools/css-gradient`);
  const ready = async (use, ...names) => {
    await p.getByRole('group', { name: 'Use it for' }).getByRole('button', { name: use }).click();
    return Promise.all(names.map((name) => p.getByRole('button', { name, exact: true }).locator('span').first().evaluate((s) => s.style.background)));
  };
  const [ember, signal, lagoon] = await ready('Background', 'Ember', 'Signal', 'Lagoon'), [grape] = await ready('Overlay', 'Grape');
  await p.evaluate(({ ember, signal, lagoon, grape }) => {
    document.querySelectorAll('nextjs-portal').forEach((e) => e.remove());
    const d = document.createElement('div'), words = 'font-weight:600;letter-spacing:-0.05em;line-height:1.1';
    d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;grid-template:1fr 1fr/1fr 1fr;overflow:hidden;white-space:nowrap;color:#fff';
    d.innerHTML = `<div style="background:${ember}"></div>
      <div style="display:grid;place-items:center;background:#fff"><span style="padding:0 0.06em;font-size:15vw;${words};background:${signal};-webkit-background-clip:text;background-clip:text;color:transparent">Glow</span></div>
      <div style="display:grid;place-items:center;background:#18181B"><span style="padding:1.6vw 4vw;border:0.55vw solid transparent;border-radius:9vw;font-size:4.4vw;${words};background:linear-gradient(#18181B,#18181B) padding-box, ${lagoon} border-box">Sign up</span></div>
      <div style="position:relative;display:grid;align-content:end;padding:2.4vw 3vw;background:url(/tools/sample-landscape.svg) center/cover"><i style="position:absolute;inset:0;background:${grape.replace(/, *(?:rgb\([^)]*\)|#\w+)$/, '')}"></i><span style="position:relative;font-size:5vw;${words}">Over a photo</span></div>`;
    document.body.append(d);
  }, { ember, signal, lagoon, grape });
  await p.waitForTimeout(500);
  await webp(p, 'public/tools/css-gradient.webp');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.screenshot({ path: 'public/og/css-gradient-tool.jpg', type: 'jpeg', quality: 90 });

  await thumbCards(p, 'css-gradient');
  await ctx.close();
}

// Waves and blobs: one of each kind, as the SVG that the tool gives.
if (!only.length || only.includes('tools') || only.includes('shape')) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage(), press = (name, group = 'Make a') => p.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true }).click();
  await p.goto(`${BASE}/tools/shape`);
  const svg = async (kind, name, ready) => {
    await press(kind);
    await p.getByRole('complementary', { name: 'Shapes' }).getByRole('button', { name, exact: true }).click();
    if (ready) await press(ready, kind === 'Blob' ? 'Fill' : 'Ready colors');
    await press('SVG', 'Format');
    return p.getByRole('region', { name: 'SVG code' }).innerText();
  };
  const wave = await svg('Section divider', 'Swell'), peaks = await svg('Background', 'Mountains', 'Sunset'), blob = await svg('Blob', 'Cushion', 'One color'), line = await svg('Blob', 'Cushion', 'Outline');
  await p.evaluate(({ wave, peaks, blob, line }) => {
    document.querySelectorAll('nextjs-portal').forEach((e) => e.remove());
    const d = document.createElement('div'), url = (code) => `url("data:image/svg+xml,${encodeURIComponent(code)}")`, mask = `${url(blob)} center / contain no-repeat`;
    d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;grid-template:1fr 1fr / 58fr 42fr;gap:0.9vw;overflow:hidden;background:#fff';
    d.innerHTML = `<div style="grid-row:1/3;display:grid;grid-template-rows:1fr 14vw 0.9fr"><i style="background:#fff"></i><i style="background:${url(wave).replace(/"/g, "'")} center / 100% 100%;margin:-1px 0"></i><i style="background:#3B5BFF"></i></div>
      <div style="background:${url(peaks).replace(/"/g, "'")} bottom / cover"></div>
      <div style="position:relative;display:grid;place-items:center;background:#FFF1E6"><i style="grid-area:1/1;width:20.5vw;height:20.5vw;background:url(/tools/sample-landscape.svg) center / cover;-webkit-mask:${mask.replace(/"/g, "'")};mask:${mask.replace(/"/g, "'")}"></i>
      <i style="grid-area:1/1;width:20.5vw;height:20.5vw;transform:rotate(9deg) scale(1.07);background:${url(line).replace(/"/g, "'")} center / contain no-repeat"></i></div>`;
    document.body.append(d);
  }, { wave, peaks, blob, line });
  await p.waitForTimeout(500);
  await webp(p, 'public/tools/shape.webp');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.screenshot({ path: 'public/og/shape-tool.jpg', type: 'jpeg', quality: 90 });
  await thumbCards(p, 'shape');
  await ctx.close();
}

// QR codes: five looks, each as the tool draws it. They work: all of them open this site.
if (!only.length || only.includes('tools') || only.includes('qr-code')) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage(), press = (role, part, name) => p.getByRole(role, { name: part, exact: true }).getByRole('button', { name, exact: true }).click();
  await p.goto(`${BASE}/tools/qr-code`);
  const codes = [];
  const take = async (look, colour, sign, behind) => {
    await press('list', 'Looks', look);
    await press('list', 'Ready colors', colour);
    await press('group', 'In the middle', sign);
    codes.push({ behind, svg: (await p.getByRole('main').getByRole('img', { name: /QR code/ }).locator('svg').evaluate((e) => e.outerHTML)).replaceAll('page-', `code${codes.length}-`) });
  };
  // A card first, then codes by themselves.
  await press('group', 'Kind of content', 'Wi-Fi');
  await p.getByLabel('Name of the network').fill('Cafe guests');
  await p.getByLabel('Password', { exact: true }).fill('oat-milk-2027');
  await p.getByRole('checkbox', { name: 'Put it on a card' }).check();
  await press('group', 'Colors of the card', 'Gradient');
  await p.getByRole('main').locator('svg text').first().waitFor();
  await take('Liquid', 'Aurora', 'Wi-Fi', '#ECE8FF');
  await p.getByRole('checkbox', { name: 'Put it on a card' }).uncheck();
  await press('group', 'Kind of content', 'Link');
  for (const one of [['Dots', 'Sunset', 'Nothing', '#FFE3CC'], ['Leaf', 'Forest', 'Nothing', '#DDEFD8'], ['Tiles', 'Cobalt', 'Speech bubble', '#DCE6FF'], ['Rows', 'Grape', 'Nothing', '#F6DDF1']]) await take(...one);
  await p.evaluate((codes) => {
    document.querySelectorAll('nextjs-portal').forEach((e) => e.remove());
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;grid-template:1fr 1fr / 48fr 26fr 26fr;gap:0.9vw;overflow:hidden;background:#fff';
    d.innerHTML = codes.map(({ behind, svg }, i) => `<div style="${i ? '' : 'grid-row:1/3;'}display:grid;place-items:center;background:${behind}"><div style="width:${i ? 19 : 31.5}vw;border-radius:${i ? 1.4 : 1}vw;overflow:hidden;box-shadow:0 1.2vw 3vw rgb(20 16 60 / ${i ? 0.12 : 0.22})">${svg.replace('<svg', '<svg style="display:block;width:100%"')}</div></div>`).join('');
    document.body.append(d);
  }, codes);
  await p.waitForTimeout(300);
  await webp(p, 'public/tools/qr-code.webp');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.screenshot({ path: 'public/og/qr-code-tool.jpg', type: 'jpeg', quality: 90 });
  // What the page that reads codes begins with. When it changes, so do the numbers in src/data/qr-sample.ts, which the share card has frames from.
  await p.setViewportSize({ width: 1200, height: 800 });
  await thumb(p, 'qr-code', await slugsOf(p, 'qr-code'), 'qr-code-scanner', '[data-frames]');
  await webp(p, 'public/tools/sample-codes.webp');
  // And the one that checks them. With it change FLYER_CODE and FLYER_FACTS in the same file.
  await thumb(p, 'qr-code', await slugsOf(p, 'qr-code'), 'qr-code-checker', '[data-frames]');
  await webp(p, 'public/tools/sample-flyer.webp');
  // And how bad a picture may be: one of each kind, taken by the camera of the tests. These two are TypeScript, which Node reads from 22.18 on.
  const { DAMAGE, SHOTS, chance, photo } = await import('../e2e/photo.ts'), { encode } = await import('../src/tools/qr-code/encode.ts');
  const code = encode('https://example.com/menu', 'M'), side = 320, around = 0.15;
  const eight = async (file, kinds, seeds) => {
    const shots = kinds.map(({ shot }, i) => photo(code, { ...shot(chance(seeds[i]), code.size), px: side / ((code.size + 8) * (1 + around * 2)), around }, i + 1));
    await writeFile(file, Buffer.from(await p.evaluate(({ shots, side }) => {
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = side * 4; c.height = side * 2;
      shots.forEach((b64, i) => g.putImageData(new ImageData(Uint8ClampedArray.from(atob(b64), (x) => x.charCodeAt(0)), side, side), (i % 4) * side, Math.floor(i / 4) * side));
      return c.toDataURL('image/webp', 0.75).split(',')[1];
    }, { shots: shots.map((t) => Buffer.from(t.data).toString('base64')), side }), 'base64'));
  };
  await eight('public/tools/sample-shots.webp', SHOTS, [66, 40, 27, 53, 66, 27, 40, 14]);
  await eight('public/tools/sample-damage.webp', DAMAGE, [1, 2, 3, 4, 5, 6, 7, 9]);
  // The label that the page about damaged codes begins with. With it change WORN_CODE in src/data/qr-sample.ts.
  const { wornLabel } = await import('./worn-label.mjs');
  await writeFile('public/tools/sample-worn-label.webp', Buffer.from(await p.evaluate(async ({ svg, side }) => {
    const c = document.createElement('canvas'), picture = new Image(); c.width = c.height = side; picture.src = `data:image/svg+xml,${encodeURIComponent(svg)}`; await picture.decode();
    c.getContext('2d').drawImage(picture, 0, 0, side, side);
    return c.toDataURL('image/webp', 0.8).split(',')[1];
  }, { svg: wornLabel(encode('https://parts.example/0412-B', 'Q'), 900), side: 900 }), 'base64'));
  // What the page that draws codes anew begins with: a code made as small as mail programs make it, and saved twice. With it change MAIL_CODE, and sample-mail-traced.svg (mkbitmap, then Potrace).
  const mail = encode('https://example.com/spring-fair', 'M');
  await writeFile('public/tools/sample-mail-code.jpg', Buffer.from(await p.evaluate(async ({ size, dark }) => {
    const sheet = (side, draw) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = side; g.imageSmoothingQuality = 'high'; draw(g, side); return c; }, smaller = (from, side) => sheet(side, (g) => g.drawImage(from, 0, 0, side, side));
    let from = sheet((size + 8) * 16, (g, side) => { g.fillStyle = '#fff'; g.fillRect(0, 0, side, side); g.fillStyle = '#000'; dark.forEach((on, i) => on && g.fillRect(((i % size) + 4) * 16, (Math.floor(i / size) + 4) * 16, 16, 16)); }), url = '';
    while (from.width > 200) from = smaller(from, Math.round(from.width / 2));
    for (let i = 0; i < 2; i++) { url = smaller(from, 100).toDataURL('image/jpeg', 0.35); from = new Image(); from.src = url; await from.decode(); }
    return url.split(',')[1];
  }, { size: mail.size, dark: [...mail.dark] }), 'base64'));
  await thumbCards(p, 'qr-code');
  await ctx.close();
}

// The pages that gather tools: what they are for, beside pictures of their first six.
if (!only.length || only.includes('tools') || only.includes('for')) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 } });
  const p = await ctx.newPage();
  const slugs = [...(await (await fetch(`${BASE}/sitemap.xml`)).text()).matchAll(/\/for\/([a-z-]+)<\/loc>/g)].map((m) => m[1]);
  for (const slug of slugs) {
    await p.goto(`${BASE}/for/${slug}`);
    await p.evaluate(async () => {
      const cards = [...document.querySelectorAll('section[aria-labelledby="tools"] img')], d = document.createElement('div');
      const srcs = cards.slice(0, 6).map((i) => new URL(i.src).searchParams.get('url') ?? new URL(i.src).pathname);
      const column = (from, up) => `<div style="display:grid;flex:none;gap:18px;margin-top:${up}px">${srcs.filter((_, i) => i % 2 === from).map((src) => `<img src="${src}" style="width:344px;max-width:none;height:193.5px;border-radius:16px;object-fit:cover">`).join('')}</div>`;
      d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;grid-template:630px / 560px 1fr;overflow:hidden;background:#131316;color:#fff';
      d.innerHTML = `<div style="display:flex;flex-direction:column;justify-content:space-between;padding:60px 0 56px 64px">
        <div style="display:flex;align-items:center;gap:14px;font-size:26px;font-weight:600;letter-spacing:-0.02em"><img src="/favicon.svg" style="width:40px;height:40px;border-radius:9px">Healing Studio</div>
        <div><p style="font-size:64px;font-weight:600;line-height:1.06;letter-spacing:-0.035em;text-wrap:balance">${document.querySelector('h1').textContent}</p>
        <p style="margin-top:24px;font-size:26px;color:#B4B4BD">In your browser, no sign-up</p></div>
      </div><div style="display:flex;gap:18px;padding-left:32px;align-items:flex-start">${column(0, -40)}${column(1, 40)}</div>`;
      document.querySelectorAll('nextjs-portal').forEach((e) => e.remove());
      document.body.append(d);
      await Promise.all([...d.querySelectorAll('img')].map((i) => i.decode()));
    });
    await p.screenshot({ path: `public/og/for-${slug}.jpg`, type: 'jpeg', quality: 90 });
  }
  await ctx.close();
}

// Wallpapers: the tool's own preview of the three devices.
if (!only.length || only.includes('tools') || only.includes('wallpaper')) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/tools/wallpaper`);
  await p.getByRole('button', { name: /^Melt/ }).click();
  await p.getByRole('img', { name: /^Melt.* on a computer/ }).waitFor();
  await p.waitForTimeout(4000);
  for (const [w, h, type, file] of [[1600, 900, 'image/webp', 'public/tools/wallpaper.webp'], [1200, 630, 'image/jpeg', 'public/og/wallpaper-tool.jpg']]) {
    const out = await p.evaluate(([ww, hh, tt]) => {
      const c = document.createElement('canvas'); c.width = ww; c.height = hh;
      const g = c.getContext('2d'), k = (hh * 0.92) / 1000;
      g.fillStyle = '#F4F4F5'; g.fillRect(0, 0, ww, hh);
      g.imageSmoothingQuality = 'high';
      g.drawImage(document.querySelector('canvas[role=img]'), (ww - 1600 * k) / 2, (hh - 1000 * k) / 2, 1600 * k, 1000 * k);
      return c.toDataURL(tt, 0.86).split(',')[1];
    }, [w, h, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }
  await ctx.close();
}

// Each wallpaper page: its four gradients, downloaded from the tool at full size and made smaller.
if (!only.length || only.includes('tools') || only.includes('wallpaper-pages')) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const list = await ctx.newPage();
  await list.goto(`${BASE}/capture`);
  await list.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
  const queue = await list.evaluate(() => window.captureWallpapers);
  await list.close();
  await Promise.all(Array.from({ length: 3 }, async () => {
    const p = await ctx.newPage();
    for (let w = queue.shift(); w; w = queue.shift()) {
      const pics = [];
      for (let look = 0; look < w.images.length; look++) {
        await p.goto(`${BASE}/tools/wallpaper?template=${w.slug}&look=${look}`);
        const button = p.getByRole('button', { name: `Download ${w.label}`, exact: true });
        const [file] = await Promise.all([p.waitForEvent('download'), button.click()]);
        pics.push((await readFile(await file.path())).toString('base64'));
      }
      const { small, og } = await p.evaluate(async ([jpgs, images, wide]) => {
        const all = await Promise.all(jpgs.map(async (b) => { const i = new Image(); i.src = `data:image/jpeg;base64,${b}`; await i.decode(); return i; }));
        const canvas = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return [c, g]; };
        const out = all.map((img, i) => { const [c, g] = canvas(images[i].width, images[i].height); g.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.86).split(',')[1]; });
        // Share card: a wide picture fills it, upright ones stand side by side.
        const [c, g] = canvas(1200, 630);
        g.fillStyle = '#F4F4F5'; g.fillRect(0, 0, 1200, 630);
        if (wide) { const k = Math.max(1200 / all[0].width, 630 / all[0].height), dw = all[0].width * k, dh = all[0].height * k; g.drawImage(all[0], (1200 - dw) / 2, (630 - dh) / 2, dw, dh); }
        else {
          const h = all[0].width / all[0].height > 0.6 ? 500 : 550, y = (630 - h) / 2, ww = (h * all[0].width) / all[0].height, fits = Math.floor(1160 / (ww + 32));
          all.slice(0, fits).forEach((img, i, shown) => { const x = (1200 - ww * shown.length - 32 * (shown.length - 1)) / 2 + i * (ww + 32); g.save(); g.beginPath(); g.roundRect(x, y, ww, h, 30); g.clip(); g.drawImage(img, x, y, ww, h); g.restore(); });
        }
        return { small: out, og: c.toDataURL('image/jpeg', 0.86).split(',')[1] };
      }, [pics, w.images, w.kind === 'desktop']);
      for (const [i, b] of small.entries()) await writeFile(`public${w.images[i].src}`, Buffer.from(b, 'base64'));
      await writeFile(`public/og/wallpaper-${w.slug}.jpg`, Buffer.from(og, 'base64'));
    }
  }));
  await ctx.close();
}

// Each page of a picture effect: its four looks, downloaded from the tool and made smaller.
if (!only.length || only.includes('tools') || only.includes('effect-pages')) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/capture`);
  await p.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
  for (const { slug, looks } of await p.evaluate(() => window.captureEffects)) {
    for (let at = 0; at < looks; at++) {
      await p.goto(`${BASE}/tools/image-effects?template=${slug}&look=${at}`);
      await p.getByRole('button', { name: 'Original' }).waitFor();
      await p.waitForFunction(() => document.querySelector('canvas')?.height * 16 === document.querySelector('canvas')?.width * 9);
      const [file] = await Promise.all([p.waitForEvent('download'), p.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
      const png = (await readFile(await file.path())).toString('base64');
      const files = at ? [[640, 360, 'webp', `public/tools/effect-${slug}-${at + 1}.webp`]] : [[1200, 675, 'webp', `public/tools/effect-${slug}.webp`], [1200, 630, 'jpeg', `public/og/effect-${slug}.jpg`]];
      for (const [w, h, type, to] of files) {
        const out = await p.evaluate(async ([b64, ww, hh, tt]) => {
          const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
          const c = document.createElement('canvas'); c.width = ww; c.height = hh;
          const g = c.getContext('2d'), dh = (ww * img.height) / img.width;
          g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, (hh - dh) / 2, ww, dh);
          return c.toDataURL(`image/${tt}`, 0.82).split(',')[1];
        }, [png, w, h, type]);
        await writeFile(to, Buffer.from(out, 'base64'));
      }
    }
  }
  await ctx.close();
}

// Pages of single platforms and guides: icons from the tool's preview on a light card, grids from their own page.
if (!only.length || only.includes('tools') || only.includes('icon-pages')) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/capture`);
  await p.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
  const { icons, grids } = await p.evaluate(() => window.captureIcons);
  const card = async (urls, w, h, type, to) => writeFile(to, Buffer.from(await p.evaluate(async ([srcs, ww, hh, tt]) => {
    const c = document.createElement('canvas'); c.width = ww; c.height = hh;
    const g = c.getContext('2d'), s = Math.min(hh * 0.62, (ww * 0.86) / (srcs.length + (srcs.length - 1) * 0.2)), gap = s * 0.2;
    g.imageSmoothingQuality = 'high'; g.fillStyle = '#F4F4F6'; g.fillRect(0, 0, ww, hh);
    g.shadowColor = 'rgba(0,0,0,0.18)'; g.shadowBlur = s * 0.12; g.shadowOffsetY = s * 0.05;
    for (const [i, src] of srcs.entries()) { const img = new Image(); img.src = src; await img.decode(); g.drawImage(img, (ww - s * srcs.length - gap * (srcs.length - 1)) / 2 + i * (s + gap), (hh - s) / 2, s, s); }
    return c.toDataURL(`image/${tt}`, 0.86).split(',')[1];
  }, [urls, w, h, type]), 'base64'));
  for (const slug of icons) {
    const pics = [];
    for (let at = 0; at < 4; at++) {
      await p.goto(`${BASE}/tools/app-icon?template=${slug}&look=${at}`);
      await p.getByRole('img', { name: 'Icon preview' }).waitFor();
      await p.waitForTimeout(1500); // the background is drawn a moment after the page
      pics.push(await p.getByRole('img', { name: 'Icon preview' }).evaluate((c) => c.toDataURL()));
      await card([pics[at]], at ? 640 : 960, at ? 480 : 720, 'webp', `public/tools/icon-${slug}${at ? `-${at + 1}` : ''}.webp`);
    }
    await card(pics.slice(0, 3), 1200, 630, 'jpeg', `public/og/icon-${slug}.jpg`);
  }
  for (const slug of grids) {
    await p.goto(`${BASE}/tools/logo-grid/${slug}`);
    await p.waitForLoadState('networkidle');
    const png = (await p.locator('[data-picture]').screenshot()).toString('base64');
    await card([`data:image/png;base64,${png}`], 1200, 630, 'jpeg', `public/og/grid-${slug}.jpg`);
  }
  await ctx.close();
}

// Pages of the image palette: the PNG card of each look, downloaded from the tool.
if (!only.length || only.includes('tools') || only.includes('palette-pages')) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/capture`);
  await p.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
  const { palettes } = await p.evaluate(() => window.captureIcons);
  for (const slug of palettes) for (let at = 0; at < 4; at++) {
    await p.goto(`${BASE}/tools/image-palette?template=${slug}&look=${at}`);
    await p.getByRole('list', { name: 'Colors' }).getByRole('button').first().waitFor();
    // The page's own code lists these: copy them there when they change.
    if (!at) console.log(slug, (await p.locator('.stage-ring-label em').allTextContents()).map((h) => `'${h}'`).join(', '));
    await p.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'PNG' }).click();
    const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
    const src = `data:image/png;base64,${(await readFile(await d.path())).toString('base64')}`;
    const files = at ? [[640, 480, 'webp', `public/tools/palette-${slug}-${at + 1}.webp`]] : [[1200, 900, 'webp', `public/tools/palette-${slug}.webp`], [1200, 630, 'jpeg', `public/og/palette-${slug}.jpg`]];
    for (const [w, h, type, to] of files) await writeFile(to, Buffer.from(await p.evaluate(async ([s, ww, hh, tt]) => {
      const img = new Image(); img.src = s; await img.decode();
      const c = document.createElement('canvas'); c.width = ww; c.height = hh;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#F4F4F6'; g.fillRect(0, 0, ww, hh);
      const k = Math.min(ww / img.width, hh / img.height);
      g.drawImage(img, (ww - img.width * k) / 2, (hh - img.height * k) / 2, img.width * k, img.height * k);
      return c.toDataURL(`image/${tt}`, 0.86).split(',')[1];
    }, [src, w, h, type]), 'base64'));
  }
  await ctx.close();
}

// The two video tools and their pages: frames of each video, opened the way its page opens it. On a dense screen the preview has enough pixels for all of them.
if (!only.length || only.includes('tools') || only.includes('video')) {
  const { ctx, shot, ogFrom, cut } = await toolPage(2);
  await shot.goto(`${BASE}/capture`);
  await shot.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
  const { showcases, intros } = await shot.evaluate(() => window.captureVideos);

  // The page of all styles on a phone, three screens of it.
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.6 }), page = await phone.newPage(), high = 844 * 3;
  await page.goto(`${BASE}/gradients`);
  await hideDevBadge(page);
  await page.addStyleTag({ content: STATUS_BAR });
  for (let y = 0; y < high; y += 400) { await page.evaluate((to) => scrollTo(0, to), y); await page.waitForTimeout(150); } // pictures load as they come into view
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(500);
  const tall = (await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: 390, height: high } })).toString('base64');
  await cut(tall, 624, Math.round(high * 1.6), 'image/webp', 'public/tools/sample-phone-page.webp');
  await phone.close();

  const open = async (path) => {
    await shot.evaluate(() => localStorage.clear());
    await shot.goto(`${BASE}/tools/${path}`);
    await shot.getByRole('button', { name: 'Play' }).waitFor(); // the tools open paused
  };
  /** What the preview shows at that second, as PNG in base64. */
  const frame = async (at) => {
    await shot.getByRole('slider', { name: 'Time' }).fill(String(at));
    await shot.waitForTimeout(1500);
    return shot.evaluate(() => document.querySelector('canvas[aria-label="Video preview"]').toDataURL('image/png').split(',')[1]);
  };
  const cards = async (tool, at) => {
    const b64 = await frame(at);
    await cut(b64, 1600, 900, 'image/webp', `public/tools/${tool}.webp`);
    await cut(b64, 1200, 630, 'image/jpeg', `public/og/${tool}-tool.jpg`);
  };
  // The second scene of its sample, the picture risen into place. Then the sample logo with a name under it.
  await open('showcase-video');
  await cards('showcase-video', 4.6);
  await open('logo-intro');
  await shot.getByRole('textbox', { name: 'Title', exact: true }).fill('Healing Studio');
  await shot.getByRole('textbox', { name: 'Line under the title' }).fill('Free design tools in your browser');
  await cards('logo-intro', 2.4);

  for (const t of showcases) {
    await open(`showcase-video?template=${t.slug}`);
    await shot.waitForTimeout(1500); // its samples come after it
    const b64 = await frame(t.still);
    await cut(b64, t.image.width, t.image.height, 'image/webp', `public${t.image.src}`);
    await ogFrom(`public/og/showcase-${t.slug}.jpg`, b64);
  }
  for (const t of intros) {
    await open(`logo-intro?template=${t.slug}`);
    await shot.waitForTimeout(3500); // the lines of the logo are found a moment after the page opens
    for (const [i, { src, width, height }] of t.images.entries()) {
      const b64 = await frame(i ? t.frames[i - 1] : t.still);
      await cut(b64, width, height, 'image/webp', `public${src}`);
      if (!i) await ogFrom(`public/og/logo-intro-${t.slug}.jpg`, b64);
    }
  }
  await ctx.close();
}

/** The two samples of the design kit side by side over the whole picture, as large as they fit. */
async function fillWithSample(p) {
  const on = async (group) => (await p.getByRole('group', { name: group, exact: true }).getByRole('button', { name: 'None', pressed: false }).count()) > 0;
  const type = await on('Type'), glass = await on('Glass');
  // An open menu shows the deep shadow. With type there is a title where it would lie.
  if (!type) for (const b of await p.getByRole('button', { name: 'Options' }).all()) await b.click();
  const [large, small] = type ? (glass ? [1.32, 0.94] : [1.56, 1.08]) : glass ? [1.4, 1] : [1.7, 1.25];
  await p.addStyleTag({ content: `nextjs-portal{display:none}[aria-label="Preview"]{position:fixed!important;inset:0;z-index:99;gap:0!important;border-radius:0!important;grid-template-columns:1fr 1fr!important;outline:0!important}
    [aria-label="Preview"]>section{border-radius:0!important;padding:0 calc(80px / ${small})!important;display:grid;align-content:center;zoom:${small}}[aria-label="Preview"]>section>div{margin-bottom:-44px}
    @media(min-width:1500px){[aria-label="Preview"]>section{zoom:${large};padding:0 calc(${glass ? 180 : 124}px / ${large})!important}}` });
}

// Design kit pages: the tool's sample, light beside dark, for each look.
if (!only.length || only.includes('tools') || only.includes('kit-pages')) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/capture`);
  await p.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
  const { kits } = await p.evaluate(() => window.captureIcons);
  for (const slug of kits) for (let at = 0; at < 4; at++) {
    await p.setViewportSize({ width: 1600, height: 900 });
    await p.goto(`${BASE}/tools/design-kit?template=${slug}&look=${at}`);
    await p.getByRole('region', { name: 'Sample, dark' }).waitFor();
    await fillWithSample(p);
    const files = at ? [[1600, 900, 640, 'webp', `public/tools/kit-${slug}-${at + 1}.webp`]] : [[1600, 900, 1200, 'webp', `public/tools/kit-${slug}.webp`], [1200, 630, 1200, 'jpeg', `public/og/kit-${slug}.jpg`]];
    for (const [w, h, to, type, file] of files) {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(900);
      const png = (await p.screenshot()).toString('base64');
      await writeFile(file, Buffer.from(await p.evaluate(async ([b64, ww, tt]) => {
        const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
        const c = document.createElement('canvas'); c.width = ww; c.height = Math.round(img.height * ww / img.width);
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL(`image/${tt}`, 0.88).split(',')[1];
      }, [png, to, type]), 'base64'));
    }
  }
  await ctx.close();
}

// Patterns: six of them side by side, each set up in the tool.
if (!only.length || only.includes('tools') || only.includes('pattern')) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await ctx.newPage();
  const cells = [];
  for (const [id, ink, ground, size, weight] of [
    ['waves', '#3A5BFF', '#EEF1FF', 72, 0.2], ['cubes', '#8C3B7A', '#FBE3F1', 90, 0.7], ['polka', '#FFF4DC', '#E4572E', 84, 0.4],
    ['honeycomb', '#0F6B5C', '#D9F2EA', 72, 0.12], ['confetti', '#FFC76B', '#2A1B4D', 260, 0.4], ['scales', '#F9D5DC', '#B02A50', 80, 0.14],
  ]) {
    await p.goto(`${BASE}/tools/pattern`);
    await p.evaluate((v) => localStorage.setItem('gs-pattern-draft-v1', v), JSON.stringify({ id, ink, ground, clear: false, size, weight, seed: 4 }));
    await p.reload();
    cells.push(await p.getByRole('img', { name: / pattern$/ }).getAttribute('style'));
  }
  for (const [w, h, type, file] of [[1600, 900, 'webp', 'public/tools/pattern.webp'], [1200, 630, 'jpeg', 'public/og/pattern-tool.jpg']]) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);height:100vh"></body>`);
    await p.evaluate((styles) => styles.forEach((s) => { const d = document.createElement('div'); d.setAttribute('style', s); document.body.append(d); }), cells);
    const png = (await p.screenshot()).toString('base64');
    const out = await p.evaluate(async ([b64, tt]) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL(`image/${tt}`, 0.86).split(',')[1];
    }, [png, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }
  // Each pattern page: its four colour pairs, six pages at a time.
  await p.goto(`${BASE}/capture`);
  await p.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 60_000 });
  const queue = await p.evaluate(() => window.capturePatterns);
  await Promise.all(Array.from({ length: 6 }, async () => {
    const q = await ctx.newPage();
    for (let slug = queue.shift(); slug; slug = queue.shift()) {
      for (const look of [0, 1, 2, 3]) {
        await q.goto(`${BASE}/tools/pattern?template=${slug}&look=${look}`);
        const style = await q.getByRole('img', { name: / (pattern|texture)$/ }).getAttribute('style');
        const sizes = look ? [[640, 480, 'webp', `public/tools/pattern-${slug}-${look + 1}.webp`]] : [[1200, 900, 'webp', `public/tools/pattern-${slug}.webp`], [1200, 630, 'jpeg', `public/og/pattern-${slug}.jpg`]];
        for (const [w, h, type, file] of sizes) {
          await q.setViewportSize({ width: w, height: h });
          await q.setContent('<body style="margin:0"><div style="height:100vh"></div></body>');
          await q.evaluate((s) => { document.querySelector('div').style.cssText = `${s};height:100vh`; }, style);
          const png = (await q.screenshot()).toString('base64');
          const out = await q.evaluate(async ([b64, tt]) => {
            const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
            return c.toDataURL(`image/${tt}`, 0.82).split(',')[1];
          }, [png, type]);
          await writeFile(file, Buffer.from(out, 'base64'));
        }
      }
    }
  }));
  await ctx.close();
}

// Shadows: the five levels, light over dark. Easing: the three curves of the Springy preset.
if (!only.length || only.includes('tools') || only.includes('interface')) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/tools/shadow`);
  await p.getByRole('button', { name: 'Deep' }).click();
  const shadows = [];
  for (const mode of ['light', 'dark']) shadows.push(await p.getByRole('button', { name: new RegExp(`Copy the ${mode} shadow`) }).evaluateAll((all) => all.map((b) => b.style.boxShadow)));
  await p.goto(`${BASE}/tools/easing`);
  await p.getByRole('button', { name: 'Playful' }).click();
  const curves = [];
  for (const role of ['Enter', 'Exit', 'Move']) {
    await p.getByRole('button', { name: role, exact: true }).click();
    curves.push([role, await p.getByRole('img', { name: `${role} curve` }).locator('path').nth(1).getAttribute('d')]);
  }
  const family = await p.evaluate(() => getComputedStyle(document.body).fontFamily);
  const band = (list, page, card) => `<div style="background:${page};display:flex;gap:4vw;align-items:center;justify-content:center">${list.map((s) => `<i style="border-radius:1.6vw;background:${card};box-shadow:${s};zoom:1.6;width:7.5vw;height:7.5vw"></i>`).join('')}</div>`;
  const pages = {
    shadow: `<body style="margin:0;height:100vh;display:grid;grid-template-rows:1fr 1fr">${band(shadows[0], '#F6F6F7', '#fff')}${band(shadows[1], '#18181B', '#27272A')}`,
    easing: `<body style="margin:0;height:100vh;display:grid;grid-template-columns:repeat(3,1fr);gap:2vw;padding:3vw;box-sizing:border-box;background:#F6F6F7;font:600 1.6vw ${family.replace(/"/g, "'")}">${curves.map(([name, d], i) => `<div style="background:${['#3A5BFF', '#18181B', '#F0F0F2'][i]};color:${i === 2 ? '#18181B' : '#fff'};border-radius:1.6vw;padding:2vw;display:flex;flex-direction:column;min-width:0;min-height:0">${name}<svg viewBox="0 0 232 220" style="flex:1;min-height:0;width:100%"><path d="M12 65.5H220M12 154.5H220" stroke="currentColor" opacity=".3" stroke-dasharray="3 3"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`).join('')}`,
  };
  for (const [slug, html] of Object.entries(pages)) {
    for (const [w, h, type, file] of [[1600, 900, 'webp', `public/tools/${slug}.webp`], [1200, 630, 'jpeg', `public/og/${slug}-tool.jpg`]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.setContent(html);
      const png = (await p.screenshot()).toString('base64');
      const out = await p.evaluate(async ([b64, tt]) => {
        const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
        return c.toDataURL(`image/${tt}`, 0.88).split(',')[1];
      }, [png, type]);
      await writeFile(file, Buffer.from(out, 'base64'));
    }
  }
  // Design kit: its own sample, light beside dark.
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.goto(`${BASE}/tools/design-kit`);
  await p.getByRole('region', { name: 'Sample, dark' }).waitFor();
  await p.getByRole('button', { name: 'Violet' }).click();
  await fillWithSample(p);
  for (const [w, h, type, file] of [[1600, 900, 'webp', 'public/tools/design-kit.webp'], [1200, 630, 'jpeg', 'public/og/design-kit-tool.jpg']]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(900);
    const png = (await p.screenshot()).toString('base64');
    const out = await p.evaluate(async ([b64, tt]) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL(`image/${tt}`, 0.88).split(',')[1];
    }, [png, type]);
    await writeFile(file, Buffer.from(out, 'base64'));
  }
  // Loaders: all twelve, paused part way. UI sounds: the outlines of six sounds.
  await p.goto(`${BASE}/tools/loader`);
  await p.getByRole('button', { name: 'Track' }).waitFor();
  const loaders = await p.getByRole('group', { name: 'Loader', exact: true }).getByRole('button').evaluateAll((all) => all.map((b) => b.querySelector('svg').outerHTML));
  await p.goto(`${BASE}/tools/ui-sounds`);
  await p.getByRole('button', { name: 'Glass' }).click();
  const outlines = await p.locator('[aria-labelledby="canvas-name"] button svg[viewBox="0 0 112 40"]').evaluateAll((all) => all.map((x) => x.querySelector('path').getAttribute('d')));
  const more = {
    loader: `<body style="margin:0;height:100vh;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr);background:#F6F6F7;color:#3A5BFF"><style>svg{width:9vw;height:9vw}</style>${loaders.map((x) => `<div style="display:grid;place-items:center">${x}</div>`).join('')}`,
    'ui-sounds': `<body style="margin:0;height:100vh;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);gap:2vw;padding:3vw;box-sizing:border-box;background:#F6F6F7">${[1, 3, 5, 7, 9, 10].map((n, i) => `<div style="background:${['#3A5BFF', '#fff', '#18181B', '#fff', '#18181B', '#F07C7C'][i]};color:${['#fff', '#18181B', '#fff', '#3A5BFF', '#89A8FF', '#18181B'][i]};border-radius:1.6vw;padding:2.4vw;display:grid;align-items:center;min-width:0;min-height:0"><svg viewBox="0 0 112 40" style="width:100%"><path d="${outlines[n]}" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg></div>`).join('')}`,
  };
  // Frosted glass: the bar and the player of the light mode sample. Shimmer: all three kinds, with the light half way.
  await p.goto(`${BASE}/tools/glass`);
  await p.locator('[data-glass=light]').waitFor();
  const glass = await p.locator('[data-glass=light] > div').evaluateAll((all) => all.map((x) => x.style.cssText));
  const bar = (w) => `<i style="display:block;height:1vw;width:${w};border-radius:1vw;background:#17141F"></i>`;
  more.glass = `<body style="margin:0;height:100vh;box-sizing:border-box;padding:4vw 9vw;display:flex;flex-direction:column;justify-content:space-between;background:center/cover url(${BASE}/gradients/mesh-gradient-sunset.webp)"><div style="${glass[0]};border-radius:2vw;padding:2.4vw 3vw;display:flex;justify-content:space-between">${bar('16vw')}<span style="display:flex;gap:2.4vw">${bar('6vw')}${bar('6vw')}</span></div><div style="${glass[1]};border-radius:2.6vw;padding:3.4vw;width:48vw;align-self:center;box-sizing:border-box;display:flex;flex-direction:column;gap:3vw"><div style="display:flex;gap:2.4vw;align-items:center"><i style="width:9vw;height:9vw;border-radius:1.6vw;background:center/cover url(${BASE}/gradients/aurora-gradient-orchid.webp)"></i><span style="display:grid;gap:1.4vw">${bar('20vw')}${bar('12vw')}</span></div>${bar('100%')}</div>`;
  await p.goto(`${BASE}/tools/shimmer`);
  const lights = {};
  for (const [kind, at] of [['Skeleton', '[data-mode=light] span.block'], ['Text', '[data-mode=dark] span.text-3xl'], ['Button', '[data-mode=light] span[role=img]']]) {
    await p.getByRole('group', { name: 'On', exact: true }).getByRole('button', { name: kind }).click();
    lights[kind] = await p.locator(at).first().evaluate((x) => x.style.backgroundImage);
  }
  const lit = (kind) => `background:${lights[kind].replace(/"/g, "'")} 50% 0/400% 100% no-repeat`;
  const sk = (css) => `<i style="display:block;${css};${lit('Skeleton')}"></i>`;
  more.shimmer = `<body style="margin:0;height:100vh;display:grid;grid-template-columns:1.1fr 1fr;grid-template-rows:1fr 1fr;font-family:${family.replace(/"/g, "'")};font-weight:600"><div style="grid-row:span 2;background:#fff;display:flex;flex-direction:column;justify-content:center;gap:2.4vw;padding:5vw"><div style="display:flex;gap:2vw;align-items:center">${sk('width:7vw;height:7vw;border-radius:9vw')}<span style="display:grid;gap:1.4vw">${sk('width:18vw;height:2vw;border-radius:1vw')}${sk('width:11vw;height:1.6vw;border-radius:1vw')}</span></div>${sk('width:100%;height:16vw;border-radius:2vw')}${sk('width:100%;height:1.8vw;border-radius:1vw')}${sk('width:60%;height:1.8vw;border-radius:1vw')}</div><div style="background:#18181B;display:grid;place-items:center;font-size:6vw;letter-spacing:-.03em"><span style="${lit('Text')};-webkit-background-clip:text;color:transparent">Thinking</span></div><div style="background:#EDEDF0;display:grid;place-items:center;font-size:2.4vw"><span style="${lit('Button')};color:#fff;border-radius:9vw;padding:2vw 3.6vw">Start free trial</span></div>`;
  for (const [slug, html] of Object.entries(more)) {
    for (const [w, h, type, file] of [[1600, 900, 'webp', `public/tools/${slug}.webp`], [1200, 630, 'jpeg', `public/og/${slug}-tool.jpg`]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.setContent(html, { waitUntil: 'load' });
      await p.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 340; }));
      const png = (await p.screenshot()).toString('base64');
      const out = await p.evaluate(async ([b64, tt]) => {
        const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
        return c.toDataURL(`image/${tt}`, 0.88).split(',')[1];
      }, [png, type]);
      await writeFile(file, Buffer.from(out, 'base64'));
    }
  }
  await ctx.close();
}

// Each loader page: its share card, public/og/loader-<page>.jpg, part way through the loop.
if (!only.length || only.includes('tools') || only.includes('loaders')) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 } });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/tools/loader`);
  const slugs = await p.locator('a[href^="/tools/loader/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href').split('/').pop()));
  for (const slug of slugs) {
    await p.goto(`${BASE}/tools/loader/${slug}`);
    const html = await p.locator('main span.aspect-video').first().evaluate((s) => `<div style="height:100vh;display:grid;place-items:center;background:${s.style.background};color:${s.style.color}">${s.innerHTML}</div>`);
    await p.setContent(`<body style="margin:0"><style>svg{width:300px;height:300px}</style>${html}`);
    await p.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 340; }));
    await p.screenshot({ path: `public/og/loader-${slug}.jpg`, type: 'jpeg', quality: 88 });
  }
  await ctx.close();
}

// Each example page of Frosted glass, Shimmer, Shadows, Easing, Colour scales and UI sounds: its share card, public/og/<tool>-<page>.jpg.
if (!only.length || only.includes('tools') || only.includes('surfaces')) {
  const ctx = await browser.newContext({ viewport: { width: 600, height: 315 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  for (const tool of ['glass', 'shimmer', 'shadow', 'easing', 'color-scale', 'ui-sounds']) {
    await p.goto(`${BASE}/tools/${tool}`);
    const slugs = await p.locator(`a[href^="/tools/${tool}/"]`).evaluateAll((all) => all.map((a) => a.getAttribute('href').split('/').pop()));
    for (const slug of slugs) {
      await p.goto(`${BASE}/tools/${tool}/${slug}`);
      await p.evaluate(() => {
        const s = document.querySelector('[data-stage]');
        document.querySelectorAll('nextjs-portal').forEach((e) => e.remove()); // the dev server's own button
        s.style.cssText = 'position:fixed;inset:0;z-index:99;width:100vw;height:100vh;aspect-ratio:auto;border-radius:0';
        // A third of the way, with the light over the shapes.
        s.getAnimations({ subtree: true }).forEach((a) => { const { duration } = a.effect.getComputedTiming(); a.pause(); a.currentTime = duration * a.effect.getKeyframes().at(-2).computedOffset * 0.5; });
      });
      await p.screenshot({ path: `public/og/${tool}-${slug}.jpg`, type: 'jpeg', quality: 88 });
    }
  }
  await ctx.close();
}

// Beside each picture that pages show lies one half as wide (src/components/picture.tsx). Samples are for the tools.
const halves = await browser.newPage();
for (const dir of ['public/gradients', 'public/tools']) {
  for (const name of await readdir(dir)) {
    const file = `${dir}/${name}`, half = file.replace('.webp', '.half.webp');
    if (!name.endsWith('.webp') || name.endsWith('.half.webp') || name.startsWith('sample-') || (existsSync(half) && !written.has(file))) continue;
    await write(half, Buffer.from(await halves.evaluate(async (b64) => {
      const img = new Image(); img.src = `data:image/webp;base64,${b64}`; await img.decode();
      const c = document.createElement('canvas'); c.width = Math.round(img.width / 2); c.height = Math.round(img.height / 2);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.8).split(',')[1];
    }, (await readFile(file)).toString('base64')), 'base64'));
  }
}

await browser.close();
console.log(`\nDone: ${todo.length} styles.`);
