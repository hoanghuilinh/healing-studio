import { expect, test, type Page } from '@playwright/test';

// `drawImage` leaves most of a picture out where it makes it much smaller, in Firefox always: a favicon saved there had
// holes, and small letters lost their lines. See src/lib/draw-picture.ts.

/** Lines of one pixel, black and white: made smaller, they can only be an even grey. */
const lines = async (page: Page, w: number, h: number) => ({
  name: 'lines.png', mimeType: 'image/png',
  buffer: Buffer.from(await page.evaluate(([w, h]) => {
    const c = document.createElement('canvas'), g = c.getContext('2d')!;
    c.width = w;
    c.height = h;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#000000';
    for (let x = 0; x < w; x += 2) g.fillRect(x, 0, 1, h);
    return c.toDataURL('image/png').split(',')[1];
  }, [w, h]), 'base64'),
});

/** The darkest and the lightest pixel in the middle of each canvas, `part` of its width and height. */
const greys = (page: Page, canvases: string, part: number) => page.locator(canvases).evaluateAll((all, part) => (all as HTMLCanvasElement[]).map((c) => {
  const w = Math.ceil(c.width * part), h = Math.ceil(c.height * part), { data } = c.getContext('2d')!.getImageData(Math.floor((c.width - w) / 2), Math.floor((c.height - h) / 2), w, h);
  const all = [...data].filter((_, i) => i % 4 === 0);
  return [Math.min(...all), Math.max(...all)];
}), part);

for (const [tool, w, h, canvases, part] of [
  ['app-icon', 2048, 2048, '[aria-label="Icon at small sizes"] canvas, canvas[aria-label^="Icon cut"]', 0.25],
  ['screenshot', 3000, 1800, 'canvas[aria-label^="Preview,"]', 0.25],
  ['mockup', 1600, 3200, 'canvas[aria-label="Mockup preview"]', 0.1],
  ['image-palette', 3000, 1800, 'canvas[aria-label="Your picture"]', 0.25],
] as const) {
  test(`a large picture made small keeps all of it: ${tool}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`/tools/${tool}`);
    await page.locator('input[type=file]').first().setInputFiles(await lines(page, w, h));
    await expect.poll(async () => { const all = await greys(page, canvases, part); return all.length > 0 && all.every(([dark, light]) => dark > 95 && light < 165) || JSON.stringify(all); }).toBe(true);
  });
}
