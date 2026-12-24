import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { refusals } from './errors';

// Every format of every tool that saves one file: it opens, and it is what its name says.
// (ZIPs are opened in the tests of App icon, Image compressor, Wallpapers and Design kit; videos and GIFs in Showcase video.)
const TOOLS: { tool: string; group?: string; size?: [number, number]; picture?: boolean; formats: string[] }[] = [
  { tool: 'image-effects', size: [1600, 1000], formats: ['PNG', 'JPG', 'WebP'] },
  { tool: 'image-compressor', group: 'Save as', picture: true, formats: ['JPG', 'PNG', 'WebP'] },
  { tool: 'mockup', size: [2000, 1500], formats: ['PNG', 'JPG', 'WebP'] },
  { tool: 'screenshot', size: [1600, 1200], picture: true, formats: ['PNG', 'JPG', 'WebP'] },
  { tool: 'logo-grid', formats: ['SVG', 'PNG'] },
  { tool: 'image-palette', formats: ['CSS', 'Tailwind', 'Tokens', 'SVG', 'PNG'] },
  { tool: 'color-scale', formats: ['CSS', 'Tailwind', 'Tokens', 'SVG', 'AI guide'] },
  { tool: 'shadow', formats: ['CSS', 'Tailwind', 'Tokens', 'AI guide'] },
  { tool: 'shimmer', formats: ['CSS', 'Tailwind', 'AI guide'] },
  { tool: 'glass', formats: ['CSS', 'Tailwind', 'AI guide'] },
  { tool: 'loader', formats: ['SVG', 'HTML', 'React', 'GIF'] },
  { tool: 'shape', formats: ['HTML', 'CSS', 'Tailwind', 'React', 'SVG', 'PNG', 'AI guide'] },
  { tool: 'qr-code', formats: ['PNG', 'SVG'] },
  { tool: 'pattern', group: 'Download as', formats: ['SVG tile', 'PNG tile', '1920×1080', '3840×2160'] },
];
const PICTURES: Record<string, { mime: string; starts: string }> = {
  png: { mime: 'image/png', starts: '89504e47' }, jpg: { mime: 'image/jpeg', starts: 'ffd8ff' },
  webp: { mime: 'image/webp', starts: '52494646' }, gif: { mime: 'image/gif', starts: '474946383961' },
};

test('downloads: WebP is not offered where the browser cannot make it', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function (type, quality) { return real.call(this, type === 'image/webp' ? 'image/png' : type, quality); };
  });
  for (const tool of ['mockup', 'screenshot', 'image-effects']) {
    await page.goto(`/tools/${tool}`);
    await expect(page.getByRole('group', { name: 'Format', exact: true }).getByRole('button'), tool).toHaveText(['PNG', 'JPG']);
  }
  await page.goto('/tools/image-compressor');
  await expect(page.getByRole('group', { name: 'Save as', exact: true }).getByRole('button')).toHaveText(['Same', 'Best', 'JPG', 'PNG']);
});

for (const { tool, group = 'Format', size, picture, formats } of TOOLS) {
  test(`downloads: every ${tool} file opens and is what its name says`, async ({ page }) => {
    const refused = refusals(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/tools/${tool}`);
    if (picture) await page.locator('input[type=file]').first().setInputFiles('public/tools/sample-desktop.webp');
    const button = page.getByRole('banner').getByRole('button', { name: /^Download/ });
    // Safari cannot make WebP files: they are not offered there.
    const webp = await page.evaluate(() => document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp'));
    if (formats.includes('WebP')) await expect(page.getByRole('group', { name: group, exact: true }).getByRole('button', { name: 'WebP' })).toHaveCount(webp ? 1 : 0);
    for (const format of formats.filter((f) => webp || f !== 'WebP')) {
      await page.getByRole('group', { name: group, exact: true }).getByRole('button', { name: format }).click();
      await expect(button).toBeEnabled();
      const [file] = await Promise.all([page.waitForEvent('download'), button.click()]);
      const data = Buffer.concat(await (await file.createReadStream()).toArray()), name = file.suggestedFilename(), ext = name.split('.').pop()!;
      const what = `${format}: ${name}`;
      const kind = PICTURES[ext];
      if (kind) {
        expect(data.toString('hex', 0, 8).startsWith(kind.starts), what).toBe(true);
        const [w, h] = await page.evaluate(async ([mime, b64]) => {
          const img = new Image();
          img.src = `data:${mime};base64,${b64}`;
          await img.decode();
          return [img.naturalWidth, img.naturalHeight];
        }, [kind.mime, data.toString('base64')]);
        const named = /(\d{3,})x(\d{3,})/.exec(name);
        if (size) expect([w, h], what).toEqual(size);
        else if (named) expect([w, h], what).toEqual([Number(named[1]), Number(named[2])]);
        else expect(Math.min(w, h), what).toBeGreaterThan(0);
        continue;
      }
      const text = data.toString();
      expect(text.length, what).toBeGreaterThan(40);
      expect(text, what).not.toMatch(/undefined|NaN|\[object Object\]/);
      if (ext === 'json') expect(Object.keys(JSON.parse(text)).length, what).toBeGreaterThan(0);
      if (ext === 'svg') {
        const root = await page.evaluate((t) => { const d = new DOMParser().parseFromString(t, 'image/svg+xml'); return d.querySelector('parsererror') ? 'broken' : d.documentElement.localName; }, text);
        expect(root, what).toBe('svg');
      }
      if (ext === 'css') expect(await page.evaluate((t) => { const s = new CSSStyleSheet(); s.replaceSync(t); return s.cssRules.length; }, text.replace(/@theme[^{]*/, ':root ').replace(/@utility /g, '.')), what).toBeGreaterThan(0); // @theme and @utility are Tailwind's own
    }
    expect(refused).toEqual([]);
  });
}

// WebKit on Linux gives back a picture of the graphics card from the wrong thread: one page in ten died of the third file it made, nine in ten of the ninth.
test('a picture that goes to a worker lies in ordinary memory, and many files in a row do no harm', async ({ page, browserName }) => {
  await page.addInitScript(() => {
    const real = window.createImageBitmap, seen: unknown[] = [];
    Object.assign(window, { seen, createImageBitmap: (...all: Parameters<typeof real>) => { if (all[0] instanceof HTMLCanvasElement) seen.push(all[0].getContext('2d')!.getContextAttributes().willReadFrequently); return real(...all); } });
  });
  const seen = () => page.evaluate(() => (window as unknown as { seen: boolean[] }).seen);
  await page.goto('/tools/image-effects');
  const button = page.getByRole('banner').getByRole('button', { name: /^Download/ }), formats = page.getByRole('group', { name: 'Format', exact: true }).getByRole('button'), files = browserName === 'webkit' ? 9 : 2;
  await formats.first().waitFor();
  for (let i = 0; i < files; i++) {
    await formats.nth(i % await formats.count()).click();
    await Promise.all([page.waitForEvent('download'), button.click()]);
    await expect(button).toBeEnabled();
  }
  // The picture that is shown, and one for each file.
  expect(await seen()).toEqual(Array(files + 1).fill(true));

  // A drawing is opened by the page, for the worker.
  await page.goto('/tools/image-compressor');
  await page.locator('input[type=file]').first().setInputFiles('public/tools/sample-logo.svg');
  await expect.poll(seen).toEqual([true]);
});

// Chromium makes a PNG on the page only while there is nothing else to do there: a busy one waited 6.7 seconds for it.
test('a picture does not wait for the page to be idle, and comes as well when its worker did not load', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const save = async () => {
    await page.goto('/tools/type-scale');
    await page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'Picture' }).click();
    await expect(page.getByRole('img', { name: 'The scale as a picture: every size with its name and your words' })).toBeVisible();
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
    return readFileSync(await file.path());
  };
  let lost = 0;
  await page.route(/worker/, (r) => { lost++; return r.abort(); });
  const png = await save();
  expect([png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(['PNG', 1600, 1200]);
  if (browserName !== 'chromium') return;
  expect(lost).toBeGreaterThan(0);
  await page.unrouteAll();
  await page.addInitScript(() => { HTMLCanvasElement.prototype.toBlob = () => undefined; }); // a page that is never idle
  expect((await save()).equals(png)).toBe(true);
});
