import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

/** A hash of the preview, to tell frames apart. */
const frameHash = (page: Page) => page.evaluate(() => {
  const c = document.querySelector('canvas[aria-label="Video preview"]') as HTMLCanvasElement;
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let h = 0, lit = 0;
  for (let i = 0; i < d.length; i += 4 * 97) { h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0; if (d[i + 3] > 0) lit++; }
  return { h, lit };
});

test('showcase video: scenes draw over time; add, move and remove scenes; settings stay', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/showcase-video');
  await expect(page.getByRole('heading', { level: 1, name: 'Showcase video' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  const time = page.getByRole('slider', { name: 'Time' });

  // The sample video: a title card, then pictures. Each moment draws something different.
  const seen = new Set<number>();
  for (const t of ['0.8', '3.4', '4.6', '7.5']) {
    await time.fill(t);
    await page.waitForTimeout(300);
    const f = await frameHash(page);
    expect(f.lit, t).toBeGreaterThan(100);
    seen.add(f.h);
  }
  expect(seen.size).toBe(4);

  const scenes = page.getByRole('complementary', { name: 'Scenes' });
  await expect(scenes.getByRole('listitem')).toHaveCount(3);
  await page.getByRole('button', { name: 'Add a scene after this one' }).click();
  await expect(scenes.getByRole('listitem')).toHaveCount(4);
  await page.getByRole('button', { name: 'Scroll', exact: true }).click();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Every page, scrolled');
  await page.getByRole('button', { name: 'Move scene earlier' }).click();
  await expect(scenes.getByRole('listitem').first()).toContainText('Scroll');
  await page.getByRole('button', { name: 'Remove scene' }).click();
  await expect(scenes.getByRole('listitem')).toHaveCount(3);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(scenes.getByRole('listitem')).toHaveCount(4);

  await page.reload();
  await expect(page.getByRole('complementary', { name: 'Scenes' }).getByRole('listitem')).toHaveCount(4);
  await expect(page.getByRole('complementary', { name: 'Scenes' }).getByRole('listitem').first()).toContainText('Every page, scrolled');
});

test('showcase video: export records a video of the whole length', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Recording runs once, in Chromium');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/showcase-video');
  // One short scene keeps the real-time recording quick.
  const scenes = page.getByRole('complementary', { name: 'Scenes' });
  await scenes.getByRole('button', { name: /^2\. / }).click();
  await page.getByRole('button', { name: 'Remove scene' }).click();
  await scenes.getByRole('button', { name: /^2\. / }).click();
  await page.getByRole('button', { name: 'Remove scene' }).click();
  await page.getByRole('slider', { name: 'Length' }).focus();
  await page.keyboard.press('Home');
  await expect(scenes).toContainText('1.0 s');
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 60_000 }),
    page.getByRole('banner').getByRole('button', { name: 'Export video' }).click(),
  ]);
  expect(file.suggestedFilename()).toBe('showcase-landscape.webm');
  const data = Buffer.concat(await (await file.createReadStream()).toArray());
  expect(data.length).toBeGreaterThan(10_000);
  expect(data.subarray(0, 4).toString('hex')).toBe('1a45dfa3'); // WebM (EBML)
});

for (const theme of ['light', 'dark'] as const) {
  test(`showcase video: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/showcase-video');
    await page.getByRole('button', { name: 'Pause' }).click();
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Scene', 'Style', 'Background', 'Scenes']) {
      await panels.getByRole('button', { name, exact: true }).click();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}
