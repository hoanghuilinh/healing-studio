import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

const ready = (page: Page) => expect(page.locator('canvas[data-ready="1"]')).toBeVisible();

async function save(page: Page, press: () => Promise<void>) {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), press()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
/** Average brightness of a picture, 0 to 255, with its size. */
const look = (page: Page, data: Buffer) => page.evaluate(async (b64) => {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, 16, 16);
  const px = g.getImageData(0, 0, 16, 16).data;
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) sum += px[i] + px[i + 1] + px[i + 2];
  return { w: img.naturalWidth, h: img.naturalHeight, bright: sum / 768 };
}, data.toString('base64'));

test('wallpapers: one picture at its own size, darker when asked, and a ZIP of the ticked sizes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/wallpaper');
  await expect(page.getByRole('heading', { level: 1, name: 'Wallpapers' })).toBeVisible();
  await ready(page);
  await expect(page.getByRole('checkbox', { name: /this device/i })).toBeVisible();

  // A gradient that stands still has no moment to pick.
  const moment = page.getByRole('slider', { name: 'Moment' });
  await expect(moment).toBeVisible();
  await page.getByRole('button', { name: /^Linear/ }).click();
  await expect(moment).toHaveCount(0);

  await page.getByRole('button', { name: 'PNG, larger files' }).click();
  const one = page.getByRole('button', { name: 'Download Android, Full HD+' });
  const plain = await save(page, () => one.click());
  expect(plain.name).toMatch(/-android-1080x2400\.png$/);
  const a = await look(page, plain.data);
  expect([a.w, a.h]).toEqual([1080, 2400]);

  await page.getByRole('slider', { name: 'Darken' }).focus();
  await page.keyboard.press('End');
  const b = await look(page, (await save(page, () => one.click())).data);
  expect(b.bright / a.bright).toBeCloseTo(0.3, 1); // 70% black

  await page.getByRole('button', { name: 'Select all' }).click();
  await page.getByRole('button', { name: 'Clear all' }).click();
  const all = page.getByRole('banner').getByRole('button', { name: /^Download/ });
  await expect(all).toBeDisabled();
  await page.getByRole('checkbox', { name: /^Full HD/ }).check();
  await page.getByRole('checkbox', { name: /^Android, Full HD\+/ }).check();
  await page.getByRole('button', { name: 'JPG' }).click();
  const pack = await save(page, () => all.click());
  expect(pack.name).toMatch(/-wallpapers\.zip$/);
  const text = pack.data.toString('latin1');
  expect(text).toMatch(/phone\/[a-z0-9-]+-android-1080x2400\.jpg/);
  expect(text).toMatch(/desktop\/[a-z0-9-]+-full-hd-1920x1080\.jpg/);

  await page.reload();
  await expect(page.getByRole('checkbox', { name: /^Full HD/ })).toBeChecked();
  await expect(page.getByRole('banner').getByRole('button', { name: 'Download 2' })).toBeVisible();
});

test('wallpapers: Make wallpapers in the gradient tool brings that gradient, at the moment it showed', async ({ page }) => {
  await page.goto('/tools/gradient');
  const play = page.getByRole('button', { name: 'Play motion' }), pause = page.getByRole('button', { name: 'Pause motion' });
  await expect(play.or(pause)).toBeVisible();
  if (await play.isVisible()) await play.click();
  await page.waitForTimeout(1000); // lets the gradient move on from its first moment
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await page.getByRole('button', { name: 'Make wallpapers' }).click();
  await expect(page).toHaveURL(/\/tools\/wallpaper$/);
  await expect(page.getByRole('img', { name: /^Your gradient on a computer/ })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gs-wallpaper-draft-v1')!));
  expect(saved.bg).toBe('draft');
  expect(saved.start).toBeGreaterThan(0);
});

for (const theme of ['light', 'dark'] as const) {
  test(`wallpapers: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/wallpaper');
    await ready(page);
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const [tab, title] of [['Look', 'Look'], ['Sizes', 'Sizes'], ['Background', 'Background']]) {
      await panels.getByRole('button', { name: tab }).click();
      await expect(page.getByRole('heading', { name: title, level: 2, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${tab} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}
