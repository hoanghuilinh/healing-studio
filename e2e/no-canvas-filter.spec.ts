import { expect, test, type Page } from '@playwright/test';

// Safari has no canvas filters (`ctx.filter`): what is blurred must be blurred without them.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    for (const kind of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) if (kind) Reflect.deleteProperty(kind.prototype, 'filter');
  });
  await page.setViewportSize({ width: 1280, height: 900 });
});

/** The red, green and blue of a canvas on the page, 320 px wide. */
const read = (page: Page, label: string) => page.evaluate((name) => {
  const from = document.querySelector(`canvas[aria-label="${name}"]`) as HTMLCanvasElement;
  const c = document.createElement('canvas');
  c.width = 320; c.height = Math.round((320 * from.height) / from.width);
  const g = c.getContext('2d')!;
  g.drawImage(from, 0, 0, c.width, c.height);
  return Array.from(g.getImageData(0, 0, c.width, c.height).data);
}, label);

test('without canvas filters: Image effects still blurs, up to the edges', async ({ page }) => {
  await page.goto('/tools/image-effects');
  await page.locator('input[type=file]').setInputFiles({ name: 'halves.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"><rect width="800" height="400" fill="#fff"/><rect width="400" height="400"/></svg>') });
  await expect(page.getByText('halves, 800×400.')).toBeVisible();
  await page.getByRole('button', { name: 'Original', exact: true }).first().click();
  await page.getByRole('slider', { name: 'Grain' }).focus();
  await page.keyboard.press('Home');
  /** Pixels on the way from black to white in the middle row, and how solid the corner is. */
  const look = async () => { const d = await read(page, 'Preview with effects'), row = 80 * 320 * 4; let grey = 0; for (let x = 0; x < 320; x++) if (d[row + x * 4] > 40 && d[row + x * 4] < 215) grey++; return [grey, d[3]]; };
  await expect.poll(async () => (await look())[0]).toBeLessThan(3);
  await page.getByRole('slider', { name: 'Blur' }).focus();
  await page.keyboard.press('End');
  await expect.poll(async () => (await look())[0]).toBeGreaterThan(8);
  expect((await look())[1]).toBe(255);
});

test('without canvas filters: a mockup has a soft shadow, not a second device', async ({ page }) => {
  await page.goto('/tools/mockup');
  const shadow = page.getByRole('slider', { name: 'Shadow' });
  await shadow.focus();
  await page.keyboard.press('Home');
  await page.waitForTimeout(1500); // the renderer and the sample pictures
  const without = await read(page, 'Mockup preview');
  await page.keyboard.press('End');
  await page.waitForTimeout(800);
  const withIt = await read(page, 'Mockup preview');
  let darker = 0, lighter = 0;
  for (let i = 0; i < without.length; i++) { if (withIt[i] < without[i] - 20) darker++; if (withIt[i] > without[i] + 8) lighter++; }
  expect(darker).toBeGreaterThan(500);
  expect(lighter).toBe(0);
});

test('without canvas filters: Soften smooths the gradient tool\'s original styles', async ({ page }) => {
  /** How much neighbouring pixels of the picture differ. */
  const rough = async (soften: number) => {
    await page.goto(`/tools/gradient?style=kasane&palette=lagoon&soften=${soften}`);
    await page.waitForTimeout(2500); // the original drawing code loads when needed
    const box = (await page.locator('main canvas').first().boundingBox())!;
    const b64 = (await page.screenshot({ clip: { x: box.x + 60, y: box.y + 60, width: 300, height: 200 } })).toString('base64');
    return page.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let sum = 0;
      for (let i = 4; i < d.length; i++) sum += Math.abs(d[i] - d[i - 4]);
      return sum / d.length;
    }, b64);
  };
  const [plain, soft] = [await rough(0), await rough(60)];
  expect(soft).toBeLessThan(plain * 0.1);
});
