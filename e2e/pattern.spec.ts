import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
/** Size of a PNG, and how much its opposite edges differ next to how much any two neighbouring columns do. */
const read = (page: Page, data: Buffer) => page.evaluate(async (b64) => {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const c = document.createElement('canvas');
  const w = c.width = img.naturalWidth, h = c.height = img.naturalHeight;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, w, h).data;
  const gap = (a: number, b: number) => { let s = 0; for (let y = 0; y < h; y++) s += Math.abs(px[(y * w + a) * 4] - px[(y * w + b) * 4]); return s / h; };
  let inside = 0;
  for (let x = 1; x < w; x++) inside += gap(x - 1, x);
  return { w, h, edges: gap(w - 1, 0), inside: inside / (w - 1), corner: [...px.slice(0, 4)] };
}, data.toString('base64'));

test('patterns: SVG, PNG and whole pictures; textures wrap around; no background; the draft comes back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/pattern');
  await expect(page.getByRole('heading', { level: 1, name: 'Patterns' })).toBeVisible();
  const as = page.getByRole('group', { name: 'Download as' });

  await page.getByRole('button', { name: 'Honeycomb' }).click();
  await expect(page.getByText('repeats every 40×69')).toBeVisible();
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('data:image/svg+xml');
  const svg = await save(page);
  expect(svg.name).toBe('honeycomb-tile.svg');
  // Its cells are copies of one: Inkscape and other programs know what they point to by the older name alone.
  expect(svg.data.toString()).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" xmlns:xlink="http:\/\/www\.w3\.org\/1999\/xlink" width="40" height="69"[^>]*>.*<use xlink:href="#/);
  expect(svg.data.toString()).not.toMatch(/ href=/);
  await as.getByRole('button', { name: 'PNG tile' }).click();
  const tile = await read(page, (await save(page)).data);
  expect([tile.w, tile.h]).toEqual([160, 276]);
  await as.getByRole('button', { name: '1920×1080' }).click();
  const full = await save(page);
  expect(full.name).toBe('honeycomb-1920x1080.png');
  expect(await read(page, full.data)).toMatchObject({ w: 1920, h: 1080 });

  await page.getByRole('button', { name: 'Paper' }).click();
  await expect(as.getByRole('button', { name: 'SVG tile' })).toHaveCount(0);
  await as.getByRole('button', { name: 'PNG tile' }).click();
  const paper = await read(page, (await save(page)).data);
  expect([paper.w, paper.h]).toEqual([256, 256]);
  expect(paper.edges).toBeLessThan(paper.inside * 1.6);

  await page.getByRole('button', { name: 'Dots', exact: true }).click();
  await page.getByRole('checkbox', { name: /No background/ }).check();
  expect((await read(page, (await save(page)).data)).corner[3]).toBe(0);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Dots', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('checkbox', { name: /No background/ })).toBeChecked();
});

for (const theme of ['light', 'dark'] as const) {
  test(`patterns: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/pattern');
    await page.getByRole('img', { name: 'Waves pattern' }).waitFor();
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Look', 'Export', 'Patterns']) {
      await panels.getByRole('button', { name }).click();
      await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}
