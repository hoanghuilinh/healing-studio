import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

/** The tool itself, not the poster shown before its script runs (both have the h1). */
const toolReady = (page: Page) => page.getByRole('group', { name: 'Panels', includeHidden: true }).waitFor({ state: 'attached' });

const toasts = (page: Page) => page.locator('[data-sonner-toast]');
const download = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Download' });

/** A small PNG made in the page, standing in for a real screenshot. */
async function samplePng(page: Page, w = 640, h = 400) {
  const b64 = await page.evaluate(([ww, hh]) => {
    const c = document.createElement('canvas');
    c.width = ww; c.height = hh;
    const g = c.getContext('2d')!;
    g.fillStyle = '#2350A5'; g.fillRect(0, 0, ww, hh);
    g.fillStyle = '#F2939B'; g.fillRect(ww / 4, hh / 4, ww / 2, hh / 2);
    return c.toDataURL('image/png').split(',')[1];
  }, [w, h]);
  return Buffer.from(b64, 'base64');
}

async function savePng(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), download(page).click()]);
  const png = Buffer.concat(await (await file.createReadStream()).toArray());
  return { name: file.suggestedFilename(), w: png.readUInt32BE(16), h: png.readUInt32BE(20) };
}

test('screenshot: add a picture, export it at the chosen size, settings stay', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/screenshot');
  await expect(page.getByRole('heading', { level: 1, name: 'Screenshot studio' })).toBeVisible();

  // Nothing to export before there is a screenshot.
  await download(page).click();
  await expect(toasts(page).first()).toContainText('Add a screenshot first');

  await page.locator('input[type=file]').setInputFiles({ name: 'my app.png', mimeType: 'image/png', buffer: await samplePng(page) });
  await expect(page.getByText('my app, 640×400.')).toBeVisible();
  await page.getByRole('button', { name: 'X post' }).click();
  await page.getByRole('button', { name: 'Phone' }).click();
  expect(await savePng(page)).toEqual({ name: 'my-app-x-post.png', w: 1600, h: 900 });

  // A title above the screenshot uses the same text fields as social images.
  await page.getByRole('checkbox', { name: 'Add a title above the screenshot' }).check();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('New dashboard');
  expect(await savePng(page)).toEqual({ name: 'my-app-x-post.png', w: 1600, h: 900 });

  // Settings come back on the next visit; the picture does not (it is never stored).
  await page.reload();
  await expect(page.getByRole('button', { name: 'X post' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Phone' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('checkbox', { name: 'Add a title above the screenshot' })).toBeChecked();
  await expect(page.getByText('my app, 640×400.')).toHaveCount(0);
});

test('screenshot: a dropped file is taken from anywhere on the page', async ({ page }) => {
  await page.goto('/tools/screenshot');
  await toolReady(page);
  const b64 = (await samplePng(page, 300, 200)).toString('base64');
  await page.evaluate((data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'dropped.png', { type: 'image/png' }));
    for (const type of ['dragenter', 'dragover', 'drop']) document.body.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, b64);
  await expect(page.getByText('dropped, 300×200.')).toBeVisible();
});

test('social image: an SVG logo is cleaned before it is drawn, and exports', async ({ page }) => {
  const dialogs: string[] = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/screenshot');
  await page.getByRole('button', { name: 'Social image' }).click();
  await expect(page.getByRole('button', { name: 'Share card' })).toHaveAttribute('aria-pressed', 'true');
  // Scripts, foreign HTML and outside links would taint the canvas or worse: they must go.
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" onload="alert(1)"><script>alert(2)</script>'
    + '<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>'
    + '<image href="https://example.com/x.png" width="10" height="10"/><circle cx="50" cy="50" r="45" fill="#fff"/></svg>';
  await page.locator('input[type=file]').setInputFiles({ name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg) });
  await expect(page.getByText('logo, 1024×1024.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Launch day');
  expect(await savePng(page)).toEqual({ name: 'logo-og.png', w: 1200, h: 630 });
  expect(dialogs).toEqual([]);
});

test('screenshot: the gradient made in the gradient tool is offered as a background', async ({ page }) => {
  await page.goto('/tools/gradient?style=conic&palette=lagoon');
  await expect(page.locator('.bar-title')).toContainText('Lagoon', { timeout: 20_000 });
  await page.goto('/tools/screenshot');
  const own = page.getByRole('button', { name: 'Your gradient' });
  await own.click();
  await expect(own).toHaveAttribute('aria-pressed', 'true');
});

for (const theme of ['light', 'dark'] as const) {
  test(`screenshot studio: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/screenshot');
    await page.getByRole('button', { name: 'Social image' }).click();
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);

    // Phones: one panel at a time, each must pass on its own.
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Content', 'Layout', 'Export', 'Background']) {
      await panels.getByRole('button', { name }).click();
      await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

test('template pages open the tool with their settings; unknown ones are 404', async ({ page, request }) => {
  await page.goto('/tools/screenshot/linkedin-banner-maker');
  await expect(page.getByRole('heading', { level: 1, name: 'LinkedIn banner maker' })).toBeVisible();
  const link = page.getByRole('link', { name: 'Use this template' });
  await expect(link).toHaveAttribute('href', '/tools/screenshot?template=linkedin-banner-maker');
  await page.goto((await link.getAttribute('href'))!);
  await expect(page.getByRole('button', { name: 'LinkedIn cover' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Social image' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('We build tools for designers');
  await expect(page).toHaveURL(/\/tools\/screenshot$/);

  expect((await request.get('/tools/screenshot/no-such-template')).status()).toBe(404);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/screenshot\/open-graph-image-maker<\/loc>/);
});

test('the Product Hunt template: its size, a line above, and the next picture in the same look', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/screenshot/product-hunt-gallery-image');
  // The name is not torn apart where the heading breaks.
  const name = page.getByRole('heading', { level: 1, name: 'Product Hunt gallery image maker' }).getByText('Product Hunt', { exact: true });
  expect(await name.evaluate((e) => {
    const top = (from: number) => { const r = document.createRange(); r.setStart(e.firstChild!, from); r.setEnd(e.firstChild!, from + 1); return r.getBoundingClientRect().top; };
    return top(0) === top(e.textContent!.length - 1);
  })).toBe(true);
  await page.getByRole('link', { name: 'Use this template' }).click();
  await toolReady(page);
  await expect(page.getByRole('button', { name: 'Product Hunt' })).toHaveAttribute('aria-pressed', 'true');
  await expect(toasts(page).first()).toContainText('Product Hunt gallery image template ready');

  const title = page.getByRole('textbox', { name: 'Title', exact: true }), input = page.locator('input[type=file]');
  await title.fill('New dashboard');
  await input.setInputFiles({ name: 'my app.png', mimeType: 'image/png', buffer: await samplePng(page) });
  await expect(page.getByText('my app, 640×400.')).toBeVisible();
  expect(await savePng(page)).toEqual({ name: 'my-app-product-hunt.png', w: 1270, h: 760 });

  // One from a phone gets a phone; the rest stays.
  await input.setInputFiles({ name: 'on the go.png', mimeType: 'image/png', buffer: await samplePng(page, 390, 844) });
  await expect(page.getByRole('button', { name: 'Phone' })).toHaveAttribute('aria-pressed', 'true');
  await expect(title).toHaveValue('New dashboard');
  expect(await savePng(page)).toEqual({ name: 'on-the-go-product-hunt.png', w: 1270, h: 760 });
});

/** A picture in bands of one color each, from top to bottom. */
const bands = (page: Page, w: number, h: number, colors: string[]) => page.evaluate(([w, h, colors]) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d')!;
  colors.forEach((color, i) => { g.fillStyle = color; g.fillRect(0, (h * i) / colors.length, w, h / colors.length + 1); });
  return c.toDataURL('image/png').split(',')[1];
}, [w, h, colors] as const).then((b) => Buffer.from(b, 'base64'));

test('a whole page stands in its frame as one screen, and scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/screenshot');
  await toolReady(page);
  const RED = '255 0 0', GREEN = '0 255 0', BLUE = '0 0 255', input = page.locator('input[type=file]');
  /** What the preview shows in its middle, and to the left of it: there a thin strip leaves only the background. */
  const middle = () => page.locator('canvas[aria-label^="Preview,"]').evaluate((c: HTMLCanvasElement) => [0.5, 0.2].map((x) => c.getContext('2d')!.getImageData(c.width * x, c.height / 2, 1, 1).data.slice(0, 3).join(' ')));
  const give = async (name: string, w: number, h: number) => { await input.setInputFiles({ name: `${name}.png`, mimeType: 'image/png', buffer: await bands(page, w, h, ['#f00', '#0f0', '#00f']) }); await expect(page.getByText(`${name}, ${w}×${h}.`)).toBeVisible(); };
  const much = page.getByRole('group', { name: 'How much to show' }), down = page.getByRole('slider', { name: 'Scrolled down' });

  await give('page', 1440, 9000);
  await expect(page.getByRole('button', { name: 'Browser' })).toHaveAttribute('aria-pressed', 'true');
  await expect(much.getByRole('button', { name: 'One screen' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(middle).toEqual([RED, RED]);
  await down.focus();
  await page.keyboard.press('End');
  await expect.poll(middle).toEqual([BLUE, BLUE]);
  const wide = await savePng(page);
  expect(wide).toEqual({ name: 'page-dribbble.png', w: 1600, h: 1200 });

  await much.getByRole('button', { name: 'The whole page' }).click();
  await expect.poll(async () => { const [at, left] = await middle(); return [at, [RED, GREEN, BLUE].includes(left)]; }).toEqual([GREEN, false]);
  await expect(down).toHaveCount(0);
  await much.getByRole('button', { name: 'One screen' }).click();
  await expect.poll(middle).toEqual([BLUE, BLUE]);

  // The next one begins at its top. That of a phone gets a phone, and what fits on a screen has nothing to choose.
  await give('other', 1440, 6000);
  await expect.poll(middle).toEqual([RED, RED]);
  await give('on the go', 1170, 9000);
  await expect(page.getByRole('button', { name: 'Phone' })).toHaveAttribute('aria-pressed', 'true');
  await expect(much.getByRole('button', { name: 'One screen' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await middle())[0]).toBe(RED);
  await give('screen', 1170, 2532);
  await expect(much).toHaveCount(0);
});

for (const theme of ['light', 'dark'] as const) {
  test(`template page: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/tools/screenshot/dribbble-shot-mockup');
      const { violations } = await axe(page);
      expect(violations.map((v) => `${width} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}
