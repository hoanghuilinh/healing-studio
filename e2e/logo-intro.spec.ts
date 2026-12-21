import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

const lit = (page: Page) => page.evaluate(() => {
  const c = document.querySelector('canvas[aria-label="Video preview"]') as HTMLCanvasElement;
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let h = 0;
  for (let i = 0; i < d.length; i += 4 * 97) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0;
  return h;
});

test('logo intro: logo motions only, each (Draw too) draws its own frame; GIF export', async ({ page, browserName }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/logo-intro');
  await expect(page.getByRole('heading', { level: 1, name: 'Logo intro' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible(); // opens paused
  const motions = page.getByRole('group', { name: 'Motion' });
  // Only the logo motions and the title card; the screenshot motions belong to the showcase video.
  await expect(motions.getByRole('button')).toHaveText(['Draw', 'Pop', 'Wipe', 'Shine', 'Focus', 'Spin', 'Title card']);

  const time = page.getByRole('slider', { name: 'Time' });
  const seen = new Set<number>();
  for (const m of ['Pop', 'Wipe', 'Shine', 'Focus', 'Spin']) {
    await motions.getByRole('button', { name: m }).click();
    await time.fill('0.6');
    await page.waitForTimeout(250);
    seen.add(await lit(page));
  }
  expect(seen.size).toBe(5);
  // The sample logo is an SVG: Draw draws its outlines once their frames are made (in the
  // background; until then it falls back to Wipe), so it ends up unlike every other motion.
  await motions.getByRole('button', { name: 'Draw' }).click();
  await time.fill('0.6');
  await expect.poll(async () => seen.has(await lit(page)), { timeout: 15_000 }).toBe(false);

  if (browserName === 'webkit') return; // encoding runs once, in Chromium
  await page.getByRole('group', { name: 'Export format' }).getByRole('button', { name: 'GIF' }).click();
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 90_000 }), page.getByRole('banner').getByRole('button', { name: 'Export video' }).click()]);
  expect(file.suggestedFilename()).toBe('logo-intro-landscape.gif');
  const gif = Buffer.concat(await (await file.createReadStream()).toArray());
  expect(gif.subarray(0, 6).toString()).toBe('GIF89a');
});

for (const theme of ['light', 'dark'] as const) {
  test(`logo intro: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/logo-intro');
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible(); // opens paused
    const { violations } = await axe(page);
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
  });
}
