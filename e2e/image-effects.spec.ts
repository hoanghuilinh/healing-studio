import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

/** The tool itself, not the poster shown before its script runs (both have the h1). */
const toolReady = (page: Page) => page.getByRole('group', { name: 'Panels', includeHidden: true }).waitFor({ state: 'attached' });

const download = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Download' });

/** A small PNG made in the page, standing in for a photo. */
async function samplePng(page: Page, w: number, h: number) {
  const b64 = await page.evaluate(([ww, hh]) => {
    const c = document.createElement('canvas');
    c.width = ww; c.height = hh;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, ww, 0);
    grad.addColorStop(0, '#000'); grad.addColorStop(1, '#fff');
    g.fillStyle = grad; g.fillRect(0, 0, ww, hh);
    return c.toDataURL('image/png').split(',')[1];
  }, [w, h]);
  return Buffer.from(b64, 'base64');
}

test('image effects: a picture, a duotone, halftone; export keeps the size, or scales it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/image-effects');
  await expect(page.getByRole('heading', { level: 1, name: 'Image effects' })).toBeVisible();
  await expect(page.getByText('Showing a sample.')).toBeVisible();

  await page.locator('input[type=file]').setInputFiles({ name: 'Beach Day.png', mimeType: 'image/png', buffer: await samplePng(page, 1200, 800) });
  await expect(page.getByText('Beach Day, 1200×800.')).toBeVisible();
  await page.getByRole('button', { name: 'Ink and lime' }).click();
  await page.getByRole('slider', { name: 'Halftone' }).focus();
  await page.keyboard.press('Shift+ArrowRight');

  const [file] = await Promise.all([page.waitForEvent('download'), download(page).click()]);
  const png = Buffer.concat(await (await file.createReadStream()).toArray());
  expect([file.suggestedFilename(), png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(['beach-day-effects.png', 1200, 800]);

  // The duotone's dark colour is in the picture: read one pixel back from the preview, which a worker may still be drawing.
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('canvas[aria-label="Preview with effects"]') as HTMLCanvasElement;
    const [red, green] = c.getContext('2d')!.getImageData(2, Math.floor(c.height / 2), 1, 1).data;
    return green - red;
  })).toBeGreaterThan(0); // ink and lime: green leads red in the shadows too

  await page.getByRole('group', { name: 'Longest side' }).getByRole('button', { name: '1080px' }).click();
  const [small] = await Promise.all([page.waitForEvent('download'), download(page).click()]);
  const s = Buffer.concat(await (await small.createReadStream()).toArray());
  expect([s.readUInt32BE(16), s.readUInt32BE(20)]).toEqual([1080, 720]);

  // The effect settings come back; the picture does not (it is never stored).
  await page.reload();
  await expect(page.getByRole('button', { name: 'Ink and lime' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Showing a sample.')).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
  test(`image effects: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/image-effects');
    await toolReady(page);
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Picture', 'Texture', 'Export', 'Colour']) {
      await panels.getByRole('button', { name }).click();
      await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

test('image effects: Send to Screenshot studio opens the picture there', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/image-effects');
  await page.locator('input[type=file]').setInputFiles({ name: 'Beach Day.png', mimeType: 'image/png', buffer: await samplePng(page, 600, 400) });
  await expect(page.getByText('Beach Day, 600×400.')).toBeVisible();
  await page.getByRole('button', { name: 'Send to Screenshot studio' }).click();
  await expect(page).toHaveURL(/\/tools\/screenshot$/);
  await expect(page.getByText('beach-day-effects, 600×400.')).toBeVisible();
});

test('image effects: your own colours, in a duotone and in a gradient map', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // A gradient made in the gradient tool, to take colours from.
  await page.addInitScript(() => localStorage.setItem('gs-draft-v1', JSON.stringify({ colours: [{ hex: '#00FF00' }, { hex: '#002200' }, { hex: 5 }] })));
  await page.goto('/tools/image-effects');
  await toolReady(page);
  await page.locator('input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: await samplePng(page, 600, 300) });
  await expect(page.getByText('a, 600×300.')).toBeVisible();
  const grain = page.getByRole('slider', { name: 'Grain' });
  await grain.focus();
  await page.keyboard.press('Home');
  const at = (x: number) => page.evaluate((k) => {
    const c = document.querySelector('canvas[aria-label="Preview with effects"]') as HTMLCanvasElement;
    return Array.from(c.getContext('2d')!.getImageData(Math.floor(k * (c.width - 1)), 5, 1, 1).data.slice(0, 3));
  }, x);

  // It starts from the pair that was on, and takes any colour from there.
  await page.getByRole('button', { name: 'Your own' }).click();
  await expect(page.getByRole('button', { name: 'Shadows colour #1B1446' })).toBeVisible();
  await page.getByRole('button', { name: /^Shadows colour/ }).click();
  const field = page.getByRole('textbox', { name: /hex/i });
  await field.fill('#FF0000');
  await field.press('Enter');
  await page.keyboard.press('Escape');
  await expect.poll(() => at(0)).toEqual([255, 0, 0]);

  await page.getByRole('button', { name: 'Gradient map' }).click();
  await page.getByRole('button', { name: 'Your gradient' }).click();
  // Sorted by lightness: the dark one goes to the shadows, though it was second.
  await expect.poll(() => at(0)).toEqual([0, 34, 0]);
  await expect.poll(() => at(1)).toEqual([0, 255, 0]);
  await expect(page.getByRole('button', { name: 'Remove colour 1' })).toBeDisabled();
  await page.getByRole('button', { name: 'Add a colour' }).click();
  await expect.poll(() => at(1)).toEqual([255, 255, 255]);

  // The button that goes away hands on the focus.
  await page.getByRole('button', { name: 'Remove colour 1' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Add a colour' })).toBeFocused();
  await page.getByRole('button', { name: 'Add a colour' }).press('Enter');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Your own' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Remove colour 3' })).toBeVisible();
  expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
});

test('image effects: drawn in a worker so that the page goes on answering, and the same without one', async ({ page, browserName }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 900 });
  const picture = { name: 'a.png', mimeType: 'image/png', buffer: await samplePng(page, 600, 300) };
  /** The preview and the downloaded file: the average colour of every 10 by 10 pixels. */
  const make = async () => {
    await page.goto('/tools/image-effects');
    await toolReady(page);
    await page.locator('input[type=file]').setInputFiles(picture);
    await expect(page.getByText('a, 600×300.')).toBeVisible();
    for (const name of ['Blur', 'Colour split', 'Halftone']) { await page.getByRole('slider', { name }).focus(); for (const key of ['Home', 'Shift+ArrowRight', 'Shift+ArrowRight']) await page.keyboard.press(key); }
    const [file] = await Promise.all([page.waitForEvent('download'), download(page).click()]);
    // The preview of the last step: it stays the same.
    let last = '';
    await expect.poll(async () => { const before = last; last = await page.evaluate(() => document.querySelector<HTMLCanvasElement>('canvas[aria-label="Preview with effects"]')!.toDataURL()); return last === before; }, { intervals: [400] }).toBe(true);
    const b64 = Buffer.concat(await (await file.createReadStream()).toArray()).toString('base64');
    return page.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      return [document.querySelector<HTMLCanvasElement>('canvas[aria-label="Preview with effects"]')!, img].map((from) => {
        const c = document.createElement('canvas');
        c.width = 600; c.height = 300;
        const g = c.getContext('2d')!, out = new Array<number>(60 * 30 * 4).fill(0);
        g.drawImage(from, 0, 0);
        g.getImageData(0, 0, 600, 300).data.forEach((v, i) => { const at = i >> 2; out[(Math.floor(at / 6000) * 60 + Math.floor((at % 600) / 10)) * 4 + (i & 3)] += v / 100; });
        return out;
      });
    }, b64);
  };
  const apart = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
  const [preview, file] = await make();
  expect(page.workers()).toHaveLength(1);
  expect(apart(preview, file)).toBeLessThan(1);
  expect(Math.max(...file.filter((_, i) => i % 4 === 0)) - Math.min(...file.filter((_, i) => i % 4 === 0)), 'a picture, not one colour').toBeGreaterThan(100);

  const same = async (what: string) => {
    const [p2, f2] = await make();
    expect(page.workers(), what).toHaveLength(0);
    expect(apart(preview, p2), `${what}: preview`).toBeLessThan(1);
    expect(apart(file, f2), `${what}: file`).toBeLessThan(1);
  };
  if (browserName === 'chromium') {
    // The script of the worker is lost on the way.
    await page.route(/worker/, (r) => r.abort());
    await same('without its script');
    await page.unrouteAll();
  }
  await page.addInitScript(() => { window.Worker = class { constructor() { throw new Error('none here'); } } as unknown as typeof Worker; });
  await same('without workers');
});
