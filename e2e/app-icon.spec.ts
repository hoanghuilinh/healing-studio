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

for (const theme of ['light', 'dark'] as const) {
  test(`app icon: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Accessibility runs once, in Chromium');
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
