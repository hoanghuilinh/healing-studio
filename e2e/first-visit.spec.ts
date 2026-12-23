import { expect, test, type Page } from '@playwright/test';

// What somebody meets who opens a tool for the first time: a preview that says what to do, and does it.

/** Bands of 3% at the left (red) and the right (green) of a plain picture: what a frame cuts off shows. */
const banded = async (page: Page, w: number, h: number) => ({
  name: 'home screen.png', mimeType: 'image/png',
  buffer: Buffer.from(await page.evaluate(([ww, hh]) => {
    const c = document.createElement('canvas'); c.width = ww; c.height = hh;
    const g = c.getContext('2d')!, band = Math.round(ww * 0.03);
    g.fillStyle = '#2350A5'; g.fillRect(0, 0, ww, hh);
    g.fillStyle = '#FF0000'; g.fillRect(0, 0, band, hh);
    g.fillStyle = '#00FF00'; g.fillRect(ww - band, 0, band, hh);
    return c.toDataURL('image/png').split(',')[1];
  }, [w, h]), 'base64'),
});
const chooser = (page: Page) => page.waitForEvent('filechooser', { timeout: 15_000 });

for (const [path, what, preview] of [['/tools/screenshot', 'a screenshot', 'canvas[aria-label^="Preview"]'], ['/tools/logo-grid', 'your logo', 'svg[aria-label^="Logo grid"]']] as const) {
  test(`${path}: a press anywhere on the empty preview opens the file picker`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(path);
    const ask = page.getByRole('button', { name: `Choose, drop or paste ${what}` });
    await expect(ask).toBeVisible();
    // The corner of the picture; the button may be wider than it.
    const picture = (await page.locator(preview).boundingBox())!, button = (await ask.boundingBox())!;
    const [file] = await Promise.all([chooser(page), ask.click({ position: { x: picture.x - button.x + 12, y: picture.y - button.y + 12 } })]);
    await file.setFiles(await banded(page, 640, 400));
    await expect(page.getByText('home screen, 640×400.')).toBeVisible();
    await expect(ask).toHaveCount(0);
  });
}

test('screenshot: Download without a picture offers to choose one', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/screenshot');
  await page.getByRole('banner').getByRole('button', { name: 'Download' }).click();
  const toast = page.locator('[data-sonner-toast]').filter({ hasText: 'Add a screenshot first' });
  const [file] = await Promise.all([chooser(page), toast.getByRole('button', { name: 'Choose' }).click()]);
  await file.setFiles(await banded(page, 640, 400));
  await expect(page.getByText('home screen, 640×400.')).toBeVisible();
});

test.describe('with a finger', () => {
  // Before the page is made: Playwright's Firefox refuses to be a phone.
  test.skip(({ browserName }) => browserName !== 'chromium', 'WebKit on Linux says that there is no finger');
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 760 } });

  test('the empty preview does not speak of dropping and pasting', async ({ page }) => {
    for (const [path, name] of [['/tools/screenshot', 'Choose a screenshot'], ['/tools/logo-grid', 'Choose your logo']]) {
      await page.goto(path);
      const [file] = await Promise.all([chooser(page), page.getByRole('button', { name, exact: true }).click()]);
      expect(file.isMultiple()).toBe(false);
    }
  });
});

test('light and dark samples: swiped on a phone with the edge of the next in view, both at once elsewhere', async ({ page }) => {
  test.slow();
  const row = page.getByRole('region', { name: 'Preview' });
  /** Both samples from the left of the preview, and whether they are at least as tall as it. */
  const samples = () => row.evaluate((r) => {
    const a = r.getBoundingClientRect();
    return { width: a.width, all: [...r.children].map((x) => { const b = x.getBoundingClientRect(); return { left: Math.round(b.left - a.left), right: Math.round(b.right - a.left), full: b.height >= a.height - 1 }; }) };
  });
  for (const [width, height] of [[375, 760], [844, 390], [820, 1100], [1100, 800], [1280, 800]]) for (const tool of ['shimmer', 'glass', 'design-kit']) {
    const at = `${tool}, ${width}`, swiped = width === 375 || height === 390;
    await page.setViewportSize({ width, height });
    await page.goto(`/tools/${tool}`);
    await expect(row).toBeVisible();
    const { width: w, all: [light, dark] } = await samples();
    expect(light.left, at).toBe(0);
    expect(light.right, at).toBeLessThanOrEqual(w + 1);
    if (swiped) {
      expect(light.full && dark.full, `${at}: as tall as the preview`).toBe(true);
      expect(w - dark.left, `${at}: the edge of the dark one`).toBeGreaterThanOrEqual(16);
      expect(dark.right, at).toBeGreaterThan(w);
      await row.evaluate((r) => { r.scrollLeft = r.scrollWidth; });
      await expect.poll(async () => { const d = (await samples()).all[1]; return d.left >= 0 && d.right <= w + 1; }, at).toBe(true);
    } else expect(dark.right, `${at}: no swiping`).toBeLessThanOrEqual(w + 1);
  }
});

test('colour scales: a colour goes in as a code in any notation, and as one typed where the name is', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/color-scale#c=3A5BFF');
  const list = page.getByRole('list', { name: 'Your colours' });
  const code = list.getByRole('textbox', { name: 'Code of colour 1, in any format' }), name = list.getByRole('textbox', { name: 'Name of colour 1' });
  await expect(code).toHaveValue('#3A5BFF');
  await code.fill('hsl(20 100% 50%)');
  await expect(list.getByRole('button', { name: 'Change orange, #FF5500' })).toBeVisible();
  await expect(code).toHaveValue('hsl(20 100% 50%)');
  // A code in the field for the name is the colour; a word is its name, also one that CSS knows as a colour.
  await name.fill('#0A7D3C');
  await expect(list.getByRole('button', { name: 'Change green, #0A7D3C' })).toBeVisible();
  await expect(name).toHaveValue('');
  await expect(code).toHaveValue(/^hsl\(146/); // in the notation used last
  await name.fill('tomato');
  await expect(list.getByRole('button', { name: 'Change tomato, #0A7D3C' })).toBeVisible();
  // The picker of every tool reads any notation too.
  await list.getByRole('button', { name: /^Change tomato/ }).click();
  const hex = page.getByRole('textbox', { name: 'Hex code of tomato' });
  await hex.fill('rgb(35 80 165)');
  await hex.press('Enter');
  await expect(hex).toHaveValue('#2350A5');
  await expect(code).toHaveValue(/^hsl\(219/);
});

test('mockup studio: a phone shows the whole width of a phone screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/mockup');
  await page.locator('input[type=file]').setInputFiles(await banded(page, 390, 844));
  await expect(page.getByText('1. home screen, 390×844')).toBeVisible();
  const scenes = page.getByRole('complementary', { name: 'Scene' }).getByRole('button');
  for (const scene of [/^Phone$/, /^Phone, tilted/, /^Two phones/]) {
    await scenes.filter({ hasText: scene }).first().click();
    // Bright red and bright green are in the picture only as the bands at its edges.
    await expect.poll(() => page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>('canvas[aria-label="Mockup preview"]')!, d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let red = 0, green = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) red++; if (d[i] < 60 && d[i + 1] > 200 && d[i + 2] < 60) green++; }
      return Math.min(red, green) > 300;
    }), String(scene)).toBe(true);
  }
});
