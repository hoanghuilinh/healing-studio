import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

const colours = (page: Page) => page.getByRole('list', { name: 'Colors' }).getByRole('listitem');
const hexes = async (page: Page) => (await colours(page).allTextContents()).map((t) => t.match(/#[0-9A-F]{6}/)![0]);

/** Three upright bands: red over half the picture, green over 3 tenths, blue over 2. */
async function bands(page: Page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 1000; c.height = 500;
    const g = c.getContext('2d')!;
    for (const [fill, x, w] of [['#D02020', 0, 500], ['#20A040', 500, 300], ['#2040C0', 800, 200]] as const) { g.fillStyle = fill; g.fillRect(x, 0, w, 500); }
    return c.toDataURL('image/png').split(',')[1];
  });
  return { name: 'Three Bands.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') };
}

async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}

test('image palette: the true colors of a picture, by how much they cover; every export', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/image-palette');
  await expect(page.getByRole('heading', { level: 1, name: 'Image palette' })).toBeVisible();
  await expect(colours(page)).toHaveCount(6); // the sample landscape

  await page.locator('input[type=file]').setInputFiles(await bands(page));
  await expect(page.getByText('Three Bands, 1000×500.')).toBeVisible();
  // Six asked for, three in the picture: no near copies.
  await expect(colours(page)).toHaveCount(3);
  expect(await hexes(page)).toEqual(['#D02020', '#20A040', '#2040C0']);
  await expect(colours(page).nth(0)).toContainText('50%');
  await expect(page.getByText('This picture has 3 clearly different colors.')).toBeVisible();
  await page.getByRole('button', { name: 'Light to dark' }).click();
  expect(await hexes(page)).toEqual(['#20A040', '#D02020', '#2040C0']);
  await page.getByRole('button', { name: 'Most used' }).click();

  const format = page.getByRole('group', { name: 'Format' });
  const css = await save(page);
  expect(css.name).toBe('three-bands-palette.css');
  expect(css.data.toString()).toBe(':root {\n  --red: #D02020;\n  --green: #20A040;\n  --dark-blue: #2040C0;\n}\n');
  await format.getByRole('button', { name: 'Tailwind' }).click();
  await page.getByRole('button', { name: 'OKLCH' }).click();
  expect((await save(page)).data.toString()).toMatch(/@theme \{\n {2}--color-red: oklch\([\d.]+% [\d.]+ [\d.]+\);/);
  await format.getByRole('button', { name: 'Tokens' }).click();
  const tokens = await save(page);
  expect(tokens.name).toBe('three-bands-palette.tokens.json');
  const { palette } = JSON.parse(tokens.data.toString());
  expect(palette.$type).toBe('color');
  expect(palette.red.$value).toEqual({ colorSpace: 'srgb', components: [0.8157, 0.1255, 0.1255], alpha: 1, hex: '#d02020' });
  await format.getByRole('button', { name: 'SVG' }).click();
  expect((await save(page)).data.toString().match(/<rect /g)).toHaveLength(3);
  await format.getByRole('button', { name: 'PNG' }).click();
  const png = (await save(page)).data;
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1600, 1200]);

  // The settings come back; the picture does not (it is never stored).
  await page.reload();
  await expect(format.getByRole('button', { name: 'PNG' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Showing a sample.')).toBeVisible();
});

test('image palette: what stands below the colors does not jump, neither at the start nor while a new picture is read', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    const seen: number[] = []; Object.assign(window, { seen });
    (function look() { const below = [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Export'); if (below) seen.push(below.getBoundingClientRect().top); requestAnimationFrame(look); })();
  });
  await page.route('**/tools/sample-*', async (route) => { await new Promise((r) => setTimeout(r, 400)); await route.continue(); });
  await page.goto('/tools/image-palette');
  await expect(colours(page)).toHaveCount(6);
  await page.locator('input[type=file]').setInputFiles('public/tools/sample-desktop.webp');
  await expect(page.getByText('sample-desktop, 1440×900.')).toBeVisible();
  await expect(colours(page)).toHaveCount(6);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  expect(Math.max(...seen) - Math.min(...seen)).toBeLessThan(20);
});

test('image palette: on a phone no ring stands on top of another', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/tools/image-palette');
  const ring = page.getByRole('slider', { name: /drag or use the arrow keys/ });
  for (const count of [6, 8]) {
    await page.getByRole('group', { name: 'Number of colors' }).getByRole('button', { name: `${count}`, exact: true }).click();
    await expect(ring).toHaveCount(count);
    const at = await ring.evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return { name: e.getAttribute('aria-label')!, x: r.x, y: r.y, w: r.width }; }));
    for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) {
      expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), `${count} colors, ${a.name} and ${b.name}`).toBeGreaterThanOrEqual(a.w - 1);
    }
  }
});

test('image palette: moving a ring takes another color, and the palette opens as a gradient', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/image-palette');
  await page.locator('input[type=file]').setInputFiles(await bands(page));
  await expect(colours(page)).toHaveCount(3);

  // Drag the red ring onto the green band, then put it back.
  const box = (await page.getByRole('img', { name: 'Your picture' }).boundingBox())!;
  const ring = (await page.getByRole('slider', { name: /^Red: drag/ }).boundingBox())!;
  await page.mouse.move(ring.x + ring.width / 2, ring.y + ring.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.3, { steps: 4 });
  await page.mouse.up();
  expect(await hexes(page)).toEqual(['#20A040', '#20A040', '#2040C0']);
  await expect(colours(page).nth(0)).toContainText('Moved');
  await page.getByRole('button', { name: 'Reset moved colors' }).click();
  expect(await hexes(page)).toEqual(['#D02020', '#20A040', '#2040C0']);

  // Big steps right by keyboard: from the middle of the green band into the blue one.
  await page.getByRole('slider', { name: /^Green: drag/ }).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight');
  expect(await hexes(page)).toEqual(['#D02020', '#2040C0', '#2040C0']);
  await page.getByRole('button', { name: 'Reset moved colors' }).click();

  await page.getByRole('link', { name: 'Open as a gradient' }).click();
  await expect(page).toHaveURL(/\/tools\/gradient$/);
  await expect(page.getByText('From a picture')).toBeVisible();
  for (const hex of ['#D02020', '#20A040', '#2040C0']) await expect(page.getByText(hex).first()).toBeAttached();
});

for (const theme of ['light', 'dark'] as const) {
  test(`image palette: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/image-palette');
    await page.locator('.stage-ring').first().waitFor();
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Palette', 'Export', 'Picture']) {
      await panels.getByRole('button', { name }).click();
      await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}
