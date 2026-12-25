import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';
import { pixelsIn } from './read-qr';

/** The tool itself, not the poster shown before its script runs (both have the h1). */
const toolReady = (page: Page) => page.getByRole('group', { name: 'Panels', includeHidden: true }).waitFor({ state: 'attached' });

const download = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Download' });
const save = async (page: Page) => {
  const [file] = await Promise.all([page.waitForEvent('download'), download(page).click()]);
  return Buffer.concat(await (await file.createReadStream()).toArray());
};
const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" onload="alert(1)"><script>alert(2)</script><circle cx="100" cy="100" r="60" fill="#2F6BFF"/></svg>';

test('logo grid: guides, a cleaned SVG logo, and SVG and PNG exports', async ({ page }) => {
  const dialogs: string[] = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/logo-grid');
  await expect(page.getByRole('heading', { level: 1, name: 'Logo grid' })).toBeVisible();

  await page.getByRole('checkbox', { name: /^Square grid/ }).check();
  await page.getByRole('checkbox', { name: /^Golden circles/ }).uncheck();
  await page.locator('input[type=file]').setInputFiles({ name: 'Acme Mark.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(LOGO) });
  await expect(page.getByText('Acme Mark, 1024×1024.')).toBeVisible();

  // SVG: real vector guides, and the logo as the shapes it is made of, for Figma and Illustrator; no script and no hint text.
  const [svgFile] = await Promise.all([page.waitForEvent('download'), download(page).click()]);
  expect(svgFile.suggestedFilename()).toBe('acme-mark-grid.svg');
  const svg = Buffer.concat(await (await svgFile.createReadStream()).toArray()).toString();
  expect(svg).toContain('<line');
  expect(svg).toMatch(/<g id="grid-logo"><g [^>]*><circle cx="100" cy="100" r="60" fill="#2F6BFF"\/><\/g><\/g>/);
  expect(svg).not.toMatch(/Choose|<text|<script|onload|<image|<svg[\s\S]*<svg/);

  // PNG at the chosen size.
  await page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'PNG' }).click();
  await page.getByRole('group', { name: 'PNG size' }).getByRole('button', { name: '1024px' }).click();
  const [pngFile] = await Promise.all([page.waitForEvent('download'), download(page).click()]);
  const png = Buffer.concat(await (await pngFile.createReadStream()).toArray());
  expect([pngFile.suggestedFilename(), png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(['acme-mark-grid-1024.png', 1024, 1024]);
  expect(dialogs).toEqual([]);

  // The chosen guides come back next time.
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /^Square grid/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /^Golden circles/ })).not.toBeChecked();
});

for (const theme of ['light', 'dark'] as const) {
  test(`logo grid: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/logo-grid');
    await toolReady(page);
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Logo', 'Lines', 'Export', 'Guides']) {
      await panels.getByRole('button', { name }).click();
      await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

test('logo grid: the letters and the font of a logo stay as they are', async ({ page }) => {
  await page.goto('/tools/logo-grid');
  const logo = `<?xml version="1.0" encoding="iso-8859-1"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd" [<!ENTITY ns_ai "http://ns.adobe.com/AdobeIllustrator/10.0/">]>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:i="&ns_ai;" width="600" height="600" viewBox="0 0 60 60"><style>@import url(https://fonts.googleapis.com/css?family=Lato); @font-face{font-family:Mark;src:url(data:font/woff2;base64,d09GMgABAAAAAA==)} .a{fill:#e30613}</style><text class="a" x="4" y="36" style="font-family:Mark;cursor:url(https://example.com/a.cur)">Caf\u00e9</text></svg>`;
  await page.locator('input[type=file]').setInputFiles({ name: 'Cafe.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(logo, 'latin1') });
  await expect(page.getByText('Cafe, 600×600.')).toBeVisible();
  const svg = (await save(page)).toString();
  expect(svg).toContain('Caf\u00e9</text>');
  expect(svg).toMatch(/src: ?url\("?data:font\/woff2;base64,d09GMgABAAAAAA==/);
  expect(svg).toMatch(/fill: ?(#e30613|rgb\(227, 6, 19\))/);
  expect(svg).not.toMatch(/googleapis|example\.com|iso-8859/);
});

// In the PNG the browser draws the file itself. In the SVG its parts are a part of a larger drawing, where all they say about themselves would come out otherwise.
test('logo grid: a logo is the same in the SVG as in the PNG, a photo too', async ({ page, browserName }) => {
  await page.goto('/tools/logo-grid');
  for (const name of [/^Golden circles/, /^Diagonals/]) await page.getByRole('checkbox', { name }).uncheck();
  await page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'PNG' }).click();
  await page.getByRole('group', { name: 'PNG size' }).getByRole('button', { name: '1024px' }).click();
  const svg = (more: string, inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ${more}>${inside}</svg>`, format = page.getByRole('group', { name: 'Format' });
  for (const [name, logo] of [
    ['percent', svg('viewBox="-4 -4 48 48"', '<rect x="10%" y="20%" width="50%" height="25%" fill="#e30613"/><circle cx="50%" cy="50%" r="20%" fill="none" stroke="#06f" stroke-width="2%"/>')],
    ['symbols', svg('viewBox="0 0 48 48"', '<symbol id="logo" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#e30613"/><rect width="50%" height="20%" fill="#06f"/></symbol><use xlink:href="#logo"/><use href="#logo" x="24" width="12"/>')],
    ['over the edge', svg('viewBox="0 0 24 24" width="600" height="400" preserveAspectRatio="xMidYMax slice"', '<circle cx="24" cy="12" r="10" fill="#e30613"/><path d="M-10 14H40" stroke="#06f" stroke-width="3"/>')],
    ['a favicon', svg('viewBox="0 0 32 32" style="background:#123456"', '<style>*{stroke:#ffcc00}path{fill:#e30613}@media (prefers-color-scheme:dark){path{fill:#fff}}</style><path d="M4 4h24v12H4z"/>')],
    ['turned', svg('viewBox="0 0 24 24" width="800px" height="800px" transform="rotate(90)matrix(-1, 0, 0, 1, 0, 0)"', '<path d="M4 4h10v4H8v12H4z" fill="#e30613"/>')],
    ['Inkscape', svg('xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" inkscape:version="1.2" viewBox="0 0 50 50"', '<metadata>notes</metadata><g inkscape:label="Layer 1" style="fill:#e30613;stroke:#0066ff;stroke-width:10%"><path d="M10 10h30v30H10z"/></g>')],
  ]) {
    await page.locator('input[type=file]').setInputFiles({ name: `${name}.svg`, mimeType: 'image/svg+xml', buffer: Buffer.from(logo) });
    await expect(page.getByText(new RegExp(`^${name}, \\d+×\\d+\\.`))).toBeVisible();
    await format.getByRole('button', { name: 'PNG' }).click();
    const png = (await save(page)).toString('base64');
    await format.getByRole('button', { name: 'SVG' }).click();
    // Both as large as the PNG is, and then the mean of every 4×4 pixels: browsers place an edge up to a pixel apart.
    const { ink, off } = await page.evaluate(async (files) => {
      const [a, b] = await Promise.all(files.map(async (src) => {
        const img = new Image(), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, mean = new Float32Array(256 * 256 * 3);
        img.src = src; await img.decode();
        c.width = c.height = 1024; g.drawImage(img, 0, 0, 1024, 1024);
        const { data } = g.getImageData(0, 0, 1024, 1024);
        for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) for (let k = 0; k < 3; k++) mean[((y >> 2) * 256 + (x >> 2)) * 3 + k] += data[(y * 1024 + x) * 4 + k] / 16;
        return mean;
      }));
      let off = 0, ink = 0;
      for (let i = 0; i < a.length; i += 3) { if (a[i] + a[i + 1] + a[i + 2] < 740) ink++; if ([0, 1, 2].some((k) => Math.abs(a[i + k] - b[i + k]) > 80)) off++; }
      return { ink, off };
    }, [`data:image/png;base64,${png}`, `data:image/svg+xml;base64,${(await save(page)).toString('base64')}`]);
    expect(ink, `${name}: is drawn`).toBeGreaterThan(1500);
    expect(off / ink, `${name}: how much of it is another in the SVG`).toBeLessThan(0.002);
  }
  // A photo is one in both. Programs other than browsers know no WebP there, and nothing at all under the newer name.
  await page.locator('input[type=file]').setInputFiles('public/tools/sample-desktop.webp');
  await expect(page.getByText(/^sample-desktop, \d+×\d+\./)).toBeVisible();
  await format.getByRole('button', { name: 'SVG' }).click();
  expect((await save(page)).toString()).toMatch(/<image [^>]*xlink:href="data:image\/png;base64,/);
  await format.getByRole('button', { name: 'PNG' }).click();
  const { data } = await pixelsIn(page, await save(page), 'image/png', 64), middle = (32 * 64 + 32) * 4;
  expect(data[middle] + data[middle + 1] + data[middle + 2], `${browserName}: it is there`).toBeLessThan(740);
});

test('logo grid: Send to Screenshot studio opens the picture there, once', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/logo-grid');
  await page.locator('input[type=file]').setInputFiles({ name: 'Acme Mark.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(LOGO) });
  await expect(page.getByText('Acme Mark, 1024×1024.')).toBeVisible();
  await page.getByRole('button', { name: 'Send to Screenshot studio' }).click();
  await expect(page).toHaveURL(/\/tools\/screenshot$/);
  await expect(page.getByText('acme-mark-grid, 2048×2048.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'None' })).toHaveAttribute('aria-pressed', 'true');
  // Taken out of storage as soon as it is read.
  expect(await page.evaluate(() => sessionStorage.getItem('gs-handoff-v1'))).toBeNull();
});
