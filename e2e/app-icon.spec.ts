import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

/** The tool itself, not the poster shown before its script runs (both have the h1). */
const toolReady = (page: Page) => page.getByRole('group', { name: 'Panels', includeHidden: true }).waitFor({ state: 'attached' });

/** Files in a stored (uncompressed) ZIP, by path. */
function unzip(buf: Buffer) {
  const files = new Map<string, Buffer>();
  let at = 0;
  while (buf.readUInt32LE(at) === 0x04034b50) {
    const size = buf.readUInt32LE(at + 18), nameLen = buf.readUInt16LE(at + 26), extra = buf.readUInt16LE(at + 28);
    const name = buf.subarray(at + 30, at + 30 + nameLen).toString();
    const start = at + 30 + nameLen + extra;
    files.set(name, buf.subarray(start, start + size));
    at = start + size;
  }
  return files;
}
const save = async (page: Page, button: ReturnType<Page['getByRole']>) => {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), button.click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
};

test('app icon: one ZIP with every size; iOS icon has no alpha; favicon.ico holds 3 sizes', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/app-icon');
  await expect(page.getByRole('heading', { level: 1, name: 'App icon' })).toBeVisible();
  await page.getByRole('textbox', { name: /Letters/ }).fill('Ab');
  await page.getByRole('textbox', { name: /App name/ }).fill('Acme Notes');

  const z = await save(page, page.getByRole('banner').getByRole('button', { name: 'Download all' }));
  expect(z.name).toBe('acme-notes-icons.zip');
  const files = unzip(z.data);
  for (const path of ['web/favicon.ico', 'web/icon-192.png', 'web/icon-512.png', 'web/apple-touch-icon.png', 'web/site.webmanifest', 'web/head.html',
    'ios/AppIcon-1024.png', 'android/play-store-512.png', 'android/mipmap-xxxhdpi/ic_launcher.png', 'macos/icon-16.png', 'macos/icon-1024.png']) {
    expect(files.has(path), path).toBe(true);
  }
  const ios = files.get('ios/AppIcon-1024.png')!;
  // IHDR: 1024 × 1024, 8 bits, colour type 2 (RGB, no alpha).
  expect([ios.readUInt32BE(16), ios.readUInt32BE(20), ios[24], ios[25]]).toEqual([1024, 1024, 8, 2]);
  const mipmap = files.get('android/mipmap-mdpi/ic_launcher.png')!;
  expect([mipmap.readUInt32BE(16), mipmap.readUInt32BE(20)]).toEqual([48, 48]);
  expect(JSON.parse(files.get('web/site.webmanifest')!.toString()).name).toBe('Acme Notes');

  const icoFile = await save(page, page.getByRole('button', { name: 'favicon.ico' }));
  expect(icoFile.name).toBe('favicon.ico');
  // ICO header: type 1, three pictures of 16, 32 and 48 px.
  expect([icoFile.data.readUInt16LE(2), icoFile.data.readUInt16LE(4), icoFile.data[6], icoFile.data[22], icoFile.data[38]]).toEqual([1, 3, 16, 32, 48]);

  // Settings come back next time.
  await page.reload();
  await expect(page.getByRole('textbox', { name: /Letters/ })).toHaveValue('Ab');
});

test('app icon: an Android adaptive icon in layers, themed only for letters', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/app-icon?template=android-app-icon&look=0');
  await toolReady(page);
  const all = page.getByRole('banner').getByRole('button', { name: 'Download all' });
  const files = unzip((await save(page, all)).data), xml = 'android/mipmap-anydpi-v26/ic_launcher.xml';
  expect(files.get(xml)!.toString()).toContain('<monochrome android:drawable="@mipmap/ic_launcher_monochrome" />');
  expect(files.get('android/mipmap-anydpi-v26/ic_launcher_round.xml')).toEqual(files.get(xml));
  expect(files.has('android/mipmap-xxxhdpi/ic_launcher_round.png')).toBe(true);
  const pixels = (name: string) => page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const { data } = g.getImageData(0, 0, c.width, c.height);
    const alpha = (x: number, y: number) => data[(y * c.width + x) * 4 + 3];
    let drawn = 0, outside = 0;
    const colours = new Set<number>();
    // Letters stay in the 72 of 108 units a launcher shows; the background fills everything.
    const edge = c.width / 6;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (alpha(x, y) < 250) continue;
      drawn++;
      colours.add(data[(y * c.width + x) * 4]);
      if (x < edge || y < edge || x >= c.width - edge || y >= c.height - edge) outside++;
    }
    return { size: c.width, share: drawn / (c.width * c.height), outside, colours: colours.size };
  }, `data:image/png;base64,${files.get(`android/mipmap-xxxhdpi/ic_launcher_${name}.png`)!.toString('base64')}`);
  expect(await pixels('background')).toMatchObject({ size: 432, share: 1 });
  const front = await pixels('foreground');
  expect(front).toMatchObject({ size: 432, outside: 0 });
  expect(front.share).toBeGreaterThan(0.02);
  expect(front.share).toBeLessThan(0.4);
  expect(await pixels('monochrome')).toMatchObject({ size: 432, outside: 0, colours: 1 });

  // The preview of what phones show: corners cut, the teardrop's bottom right one kept.
  const corner = (name: string, x: number, y: number) => page.getByRole('img', { name: `Icon cut to a ${name}` }).evaluate((c, [px, py]) => (c as HTMLCanvasElement).getContext('2d')!.getImageData(px, py, 1, 1).data[3], [x, y]);
  expect([await corner('circle', 6, 6), await corner('circle', 122, 122), await corner('teardrop', 6, 6), await corner('teardrop', 122, 122), await corner('squircle', 64, 64)]).toEqual([0, 0, 0, 255, 255]);

  // Nothing on the icon: no themed layer either, it would be blank.
  const letters = page.getByLabel(/^Letters/);
  await letters.fill('');
  expect([...unzip((await save(page, all)).data).keys()].filter((k) => k.includes('monochrome'))).toEqual([]);
  await letters.fill('A');

  // With a logo there is no themed layer, in the files or in the XML.
  await page.locator('input[type=file]').setInputFiles({ name: 'a.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="100" height="100"><circle cx="5" cy="5" r="5" fill="#fff"/></svg>') });
  await expect(page.getByRole('button', { name: 'Remove a' })).toBeVisible();
  const withLogo = unzip((await save(page, all)).data);
  expect(withLogo.get(xml)!.toString()).not.toContain('monochrome');
  expect([...withLogo.keys()].filter((k) => k.includes('monochrome'))).toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`app icon: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/app-icon');
    await toolReady(page);
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Logo', 'Shape', 'Export', 'Background']) {
      await panels.getByRole('button', { name }).click();
      await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

test('app icon: on a phone the Android shapes are drawn when Export opens', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/tools/app-icon?template=android-app-icon');
  await expect(page.getByRole('img', { name: 'Icon preview' })).toBeVisible();
  await page.waitForTimeout(800); // the main icon is drawn first, with the panel closed
  await page.getByRole('button', { name: 'Export', exact: true }).first().click();
  await expect.poll(() => page.getByRole('img', { name: 'Icon cut to a circle' }).evaluate((c) => (c as HTMLCanvasElement).getContext('2d')!.getImageData(64, 20, 1, 1).data[3])).toBe(255);
});
