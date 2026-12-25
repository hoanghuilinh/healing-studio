import { expect, test } from '@playwright/test';
import { STYLES } from '../src/data/styles';

test('every style draws a non-blank picture and opens without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/tools/gradient');

  // All thumbnails are drawn by the same renderer as the canvas.
  await expect(page.locator('.style-card img')).toHaveCount(STYLES.length, { timeout: 30_000 });

  // Each thumbnail must have real variation in colour, not a flat or black frame.
  const flat = await page.evaluate(async () => {
    const out: string[] = [];
    for (const card of document.querySelectorAll<HTMLElement>('.style-card')) {
      const img = card.querySelector('img')!;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 48; c.height = 32;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0, 48, 32);
      const d = g.getImageData(0, 0, 48, 32).data;
      let min = 255, max = 0;
      for (let i = 0; i < d.length; i += 4) {
        const l = (d[i] + d[i + 1] + d[i + 2]) / 3;
        min = Math.min(min, l); max = Math.max(max, l);
      }
      if (max - min < 12) out.push(card.querySelector('.style-name')!.textContent!);
    }
    return out;
  });
  expect(flat, 'styles that drew a flat picture').toEqual([]);

  // Selecting each style on the main canvas must not throw (shader compile, uniforms).
  for (const s of STYLES) {
    await page.locator('.style-card', { has: page.locator('.style-name', { hasText: new RegExp(`^${s.name}$`) }) }).click();
    await expect(page.locator('.bar-title')).toContainText(s.name);
  }
  expect(errors).toEqual([]);
});

// Safari before version 17 cannot draw WebGL off-screen, so the page draws the thumbnails itself.
test('without a worker, the thumbnails come a few at a time', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'OffscreenCanvas');
    const seen: number[] = [];
    (window as unknown as { seen: number[] }).seen = seen;
    new MutationObserver(() => {
      const n = document.querySelectorAll('.style-card img').length;
      if (n && n !== seen.at(-1)) seen.push(n);
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/tools/gradient');
  const cards = page.locator('.style-card img');
  await expect(cards).toHaveCount(STYLES.length, { timeout: 30_000 });
  expect((await page.evaluate(() => (window as unknown as { seen: number[] }).seen)).length).toBeGreaterThan(3);
  // Two changes in a row: the cards end up in the colours of the last one.
  const first = () => cards.first().getAttribute('src');
  const before = await first();
  await page.getByRole('button', { name: 'Shuffle', exact: true }).first().click();
  await page.waitForTimeout(150);
  await page.getByRole('button', { name: 'Undo', exact: true }).first().click();
  await expect.poll(first).toBe(before);
  await expect(cards).toHaveCount(STYLES.length);
});

const exportDialog = async (page: import('@playwright/test').Page) => {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Export' });
  await expect(dialog).toBeVisible();
  return dialog;
};
const toasts = (page: import('@playwright/test').Page) => page.locator('[data-sonner-toast]');

test('image export downloads PNG and JPG at the chosen size', async ({ page }) => {
  await page.goto('/tools/gradient');
  const dialog = await exportDialog(page);
  await dialog.getByRole('radio', { name: /Desktop/ }).check();
  const [png] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Download PNG' }).click(),
  ]);
  expect(png.suggestedFilename()).toMatch(/-1920x1080\.png$/);

  await dialog.getByRole('radio', { name: /Square/ }).check();
  await dialog.getByText('JPG', { exact: true }).click();
  const [jpg] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Download JPG' }).click(),
  ]);
  expect(jpg.suggestedFilename()).toMatch(/-2048x2048\.jpg$/);
});

test('copy image puts a PNG on the clipboard, by button and by shortcut', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Reading the clipboard is for Chromium only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/tools/gradient');
  // null while the clipboard holds no image yet, so expect.poll keeps trying. Reading while the
  // copy is still being written throws "Clipboard data has changed": that also means "not yet".
  const clip = () => page.evaluate(async () => {
    try {
      const [item] = await navigator.clipboard.read();
      if (!item?.types.includes('image/png')) return null;
      const bmp = await createImageBitmap(await item.getType('image/png'));
      return [bmp.width, bmp.height];
    } catch {
      return null;
    }
  });

  const dialog = await exportDialog(page);
  await dialog.getByRole('button', { name: 'Copy image' }).click();
  await expect(toasts(page).first()).toContainText('Image copied');
  await expect.poll(clip).toEqual([1920, 1080]);

  // The size copied last is the one the shortcut copies.
  await dialog.getByRole('radio', { name: /Square/ }).check();
  await dialog.getByRole('button', { name: 'Copy image' }).click();
  await expect.poll(clip, { timeout: 30_000 }).toEqual([2048, 2048]); // 2048² on software WebGL is slow
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.evaluate(() => navigator.clipboard.writeText('x'));
  await page.locator('body').press('Control+c');
  await expect.poll(clip, { timeout: 30_000 }).toEqual([2048, 2048]); // 2048² on software WebGL is slow
});

test('Code tab: CSS to copy, and HTML, React, JSON and SVG files', async ({ page }) => {
  await page.goto('/tools/gradient');
  const dialog = await exportDialog(page);
  await dialog.getByRole('tab', { name: 'Code' }).click();
  await expect(dialog.getByLabel('CSS code')).toContainText('gradient');

  const grab = async (format: string, button: string) => {
    await dialog.getByText(format, { exact: true }).click();
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), dialog.getByRole('button', { name: button }).click()]);
    return { name: file.suggestedFilename(), text: Buffer.concat(await (await file.createReadStream()).toArray()).toString() };
  };
  const json = await grab('JSON', 'Download JSON');
  expect(json.name).toMatch(/\.json$/);
  const data = JSON.parse(json.text);
  expect(data.colours[0].hex).toMatch(/^#[0-9A-F]{6}$/);
  expect(data.colours[0].oklch).toHaveLength(3);
  expect(data.link).toContain('#d=');

  const html = await grab('HTML', 'Download HTML');
  expect(html.name).toMatch(/\.html$/);
  expect(html.text).toMatch(/^<!doctype html>/);
  expect(html.text).toContain('url("data:image/');

  const react = await grab('React', 'Download React');
  expect(react.name).toMatch(/\.tsx$/);
  expect(react.text).toMatch(/export function \w+Gradient\(/);

  await dialog.getByRole('tab', { name: 'Image' }).click();
  const svg = await grab('SVG', 'Download SVG');
  expect(svg.name).toMatch(/\.svg$/);
  expect(svg.text).toContain('<image xlink:href="data:image/png;base64,');
});

test('share link round-trips the design', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Reading the clipboard is for Chromium only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/tools/gradient');
  await page.locator('.style-card', { hasText: 'Mist' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain('#d=');
  const other = await context.newPage();
  await other.goto(link);
  await expect(other.locator('.bar-title')).toContainText('Mist');
});

test('16-bit PNG for Rang, Melt and Kasane; Soften falls back to 8-bit', async ({ page }) => {
  const { inflateSync } = await import('node:zlib');
  for (const style of ['rang', 'kasane', 'melt']) {
    await page.goto(`/tools/gradient?style=${style}`);
    const dialog = await exportDialog(page);
    await dialog.getByRole('radio', { name: /Desktop/ }).check();
    await expect(dialog.getByText('16-bit', { exact: true })).toBeVisible();
    await expect(dialog.getByText('can be up to about 12 MB')).toBeVisible(); // 1920 x 1080 x 6 bytes
    const [file] = await Promise.all([
      page.waitForEvent('download', { timeout: 60_000 }),
      dialog.getByRole('button', { name: 'Download 16-bit PNG' }).click(),
    ]);
    const png = Buffer.concat(await (await file.createReadStream()).toArray());
    // IHDR: 1920 × 1080, 16 bits per channel, RGB.
    expect([png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]], style).toEqual([1920, 1080, 16, 2]);
    const idat: Buffer[] = [];
    for (let at = 8; at < png.length;) {
      const len = png.readUInt32BE(at);
      if (png.toString('latin1', at + 4, at + 8) === 'IDAT') idat.push(png.subarray(at + 8, at + 8 + len));
      at += 12 + len;
    }
    expect(inflateSync(Buffer.concat(idat)).length, style).toBe(1080 * (1920 * 6 + 1));
    await expect(toasts(page).first()).toContainText('16-bit PNG downloaded');
  }

  // Soften is an 8-bit step, so the dialog says so and offers no depth choice.
  await page.keyboard.press('Escape');
  const soften = page.getByRole('complementary', { name: 'Inspector' }).getByRole('slider', { name: /^Soften,/ });
  await soften.focus();
  await page.keyboard.press('ArrowRight');
  const dialog = await exportDialog(page);
  await expect(dialog.getByText('Soften is an 8-bit finish')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Download PNG' })).toBeVisible();
});

test('style page link with &soften= opens the softened example', async ({ page }) => {
  await page.goto('/gradients/melt-gradient');
  const link = page.getByRole('link', { name: /softened/ });
  await expect(link).toHaveAttribute('href', '/tools/gradient?style=melt&palette=d-melt&soften=24');
  await link.click();
  await expect(page.getByRole('complementary', { name: 'Inspector' }).getByRole('slider', { name: /^Soften,/ })).toHaveAttribute('aria-valuetext', '24px');
});
