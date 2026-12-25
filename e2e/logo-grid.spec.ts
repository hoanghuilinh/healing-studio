import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

/** The tool itself, not the poster shown before its script runs (both have the h1). */
const toolReady = (page: Page) => page.getByRole('group', { name: 'Panels', includeHidden: true }).waitFor({ state: 'attached' });

const download = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Download' });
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

  // SVG: real vector guides, the logo inside as data, no script and no hint text.
  const [svgFile] = await Promise.all([page.waitForEvent('download'), download(page).click()]);
  expect(svgFile.suggestedFilename()).toBe('acme-mark-grid.svg');
  const svg = Buffer.concat(await (await svgFile.createReadStream()).toArray()).toString();
  expect(svg).toContain('<line');
  expect(svg).toContain('href="data:image/svg+xml;base64,');
  expect(svg).not.toMatch(/Choose|<text/);
  const inner = Buffer.from(svg.match(/base64,([^"]+)"/)![1], 'base64').toString();
  expect(inner).not.toMatch(/<script|onload/);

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
  const [file] = await Promise.all([page.waitForEvent('download'), download(page).click()]), svg = Buffer.concat(await (await file.createReadStream()).toArray()).toString();
  const inner = Buffer.from(svg.match(/base64,([^"]+)"/)![1], 'base64').toString();
  expect(inner).toMatch(/^<svg [\s\S]*Caf\u00e9<\/text><\/svg>$/);
  expect(inner).toContain('src:url(data:font/woff2;base64,d09GMgABAAAAAA==)');
  expect(inner).toContain('.a{fill:#e30613}');
  expect(inner).not.toMatch(/googleapis|example\.com|iso-8859/);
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
