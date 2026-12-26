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
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible(); // opens paused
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
  // The scene under the time is the open one; the new one comes after it.
  await time.fill('0.8');
  await page.getByRole('button', { name: 'Add a scene after this one' }).click();
  await expect(scenes.getByRole('listitem')).toHaveCount(4);
  await page.getByRole('button', { name: 'Scroll', exact: true }).click();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Every page, scrolled');
  await page.getByRole('button', { name: 'Move scene earlier' }).click();
  await expect(scenes.getByRole('listitem').first()).toContainText('Scroll');
  await page.getByRole('button', { name: 'Remove scene' }).click();
  await expect(scenes.getByRole('listitem')).toHaveCount(3);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(scenes.getByRole('listitem')).toHaveCount(4);

  await page.reload();
  await expect(page.getByRole('complementary', { name: 'Scenes' }).getByRole('listitem')).toHaveCount(4);
  await expect(page.getByRole('complementary', { name: 'Scenes' }).getByRole('listitem').first()).toContainText('Every page, scrolled');
});

test('showcase video: of a whole page the frame shows one screen, and a scroll begins there', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/showcase-video');
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  // Red at the top, blue at the bottom.
  const long = await page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 1440, height: 9000 }), g = c.getContext('2d')!;
    for (const [i, color] of ['#f00', '#0f0', '#00f'].entries()) { g.fillStyle = color; g.fillRect(0, i * 3000, 1440, 3000); }
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('input[type=file]').first().setInputFiles({ name: 'page.png', mimeType: 'image/png', buffer: Buffer.from(long, 'base64') });
  await expect(page.getByText('page, 1440×9000', { exact: true })).toBeVisible();
  /** The middle of the frame, and to the left of it, where a thin strip would leave only the background. */
  const middle = () => page.locator('canvas[aria-label="Video preview"]').evaluate((c: HTMLCanvasElement) => [0.5, 0.35].map((x) => c.getContext('2d')!.getImageData(c.width * x, c.height * 0.6, 1, 1).data.slice(0, 3).join(' ')));
  for (const motion of ['Rise', 'Slow zoom', 'Tilt']) {
    await page.getByRole('button', { name: motion, exact: true }).click();
    await expect.poll(middle, motion).toEqual(['255 0 0', '255 0 0']);
  }
  await page.getByRole('button', { name: 'Scroll', exact: true }).click();
  await expect.poll(async () => (await middle())[1] !== '255 0 0' || page.getByRole('slider', { name: 'Time' }).inputValue()).toBe(true);
});

test('showcase video: before there are pictures, a phone shows a page on a phone, and Scroll scrolls it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/showcase-video?template=app-walkthrough-video');
  const time = page.getByRole('slider', { name: 'Time' }), picture = page.getByRole('group', { name: 'Picture' }), frame = page.getByRole('group', { name: 'Frame', exact: true });
  /** A line down the middle of the left half of the screen, and how much of it is white: the page's ground. */
  const line = () => page.getByRole('img', { name: 'Video preview' }).evaluate((c) => {
    const { width, height } = c as HTMLCanvasElement, d = (c as HTMLCanvasElement).getContext('2d')!.getImageData(Math.round(width * 0.3), Math.round(height * 0.2), 1, Math.round(height * 0.7)).data, light = [...d].filter((_, i) => i % 4 === 1);
    return { light, white: light.filter((g) => g > 248).length / light.length };
  });
  await time.fill('1.6');
  await expect.poll(async () => (await line()).white).toBeGreaterThan(0.4); // a phone that lies on its side leaves most of it to the gradient
  await time.fill('4');
  const top = (await line()).light;
  await time.fill('6.5');
  await expect.poll(async () => { const now = (await line()).light; return now.filter((g, i) => Math.abs(g - top[i]) > 20).length / now.length; }).toBeGreaterThan(0.2);

  // The sample follows the frame, and a new scene has the frame of the one before it.
  const names = () => picture.getByRole('button').evaluateAll((all) => all.map((b) => b.getAttribute('title')));
  expect(await names()).toEqual(['No picture', 'Sample page']);
  await frame.getByRole('button', { name: 'Browser' }).click();
  expect(await names()).toEqual(['No picture', 'Sample 1', 'Sample 2', 'Sample 3']);
  await expect(picture.getByRole('button', { name: 'Sample 2' })).toHaveAttribute('aria-pressed', 'true');
  await frame.getByRole('button', { name: 'Phone' }).click();
  await expect(picture.getByRole('button', { name: 'Sample page' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Add a scene after this one' }).click();
  await expect(frame.getByRole('button', { name: 'Phone' })).toHaveAttribute('aria-pressed', 'true');

  // Pictures of one's own go where they fit.
  const wide = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 800; c.getContext('2d')!.fillRect(0, 0, 1200, 800); return c.toDataURL('image/png').split(',')[1]; });
  await page.locator('input[type=file]').setInputFiles({ name: 'wide.png', mimeType: 'image/png', buffer: Buffer.from(wide, 'base64') });
  await expect(picture.getByRole('button', { name: 'wide', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(frame.getByRole('button', { name: 'Browser' })).toHaveAttribute('aria-pressed', 'true');
});

test('showcase video: exports MP4 and GIF frame by frame', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/showcase-video');
  // One short scene keeps the test quick.
  const scenes = page.getByRole('complementary', { name: 'Scenes' });
  for (let i = 0; i < 2; i++) {
    await scenes.getByRole('button', { name: /^2\. / }).click();
    await page.getByRole('button', { name: 'Remove scene' }).click();
  }
  await page.getByRole('slider', { name: 'Length' }).focus();
  await page.keyboard.press('Home');
  await expect(scenes).toContainText('1.0 s');
  await expect(page.getByText(/Drawn frame by frame, usually faster/)).toBeVisible();

  const save = async () => {
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), page.getByRole('banner').getByRole('button', { name: 'Export video' }).click()]);
    return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
  };
  // What the browser can encode with, in the report: it decides which path the export took.
  test.info().annotations.push({ type: 'encoders', description: await page.evaluate(() => `VideoEncoder ${typeof VideoEncoder}, MediaRecorder ${typeof MediaRecorder}`) });
  const mp4 = await save();
  expect(mp4.name).toBe('showcase-landscape.mp4');
  expect(mp4.data.subarray(4, 8).toString()).toBe('ftyp'); // an MP4 file
  expect(mp4.data.length).toBeGreaterThan(10_000);

  await page.getByRole('group', { name: 'Export format' }).getByRole('button', { name: 'GIF' }).click();
  const gif = await save();
  expect(gif.name).toBe('showcase-landscape.gif');
  expect(gif.data.subarray(0, 6).toString()).toBe('GIF89a');
  expect([gif.data.readUInt16LE(6), gif.data.readUInt16LE(8)]).toEqual([720, 405]);
  // It lasts as long as the video: the delays of its 15 frames, in hundredths of a second, make 1 s.
  const delays: number[] = [];
  for (let i = gif.data.indexOf('21f904', 0, 'hex'); i >= 0; i = gif.data.indexOf('21f904', i + 8, 'hex')) if (gif.data[i + 7] === 0) delays.push(gif.data.readUInt16LE(i + 4));
  expect([delays.length, delays.reduce((a, b) => a + b, 0)]).toEqual([15, 100]);

  // A smaller one, for places that take small files only.
  await page.getByRole('group', { name: 'GIF size' }).getByRole('button', { name: 'Small' }).click();
  await expect(page.getByText(/GIF at 15 fps, 360×203/)).toBeVisible();
  const small = await save();
  expect([small.data.readUInt16LE(6), small.data.readUInt16LE(8)]).toEqual([360, 203]);
  expect(small.data.length).toBeLessThan(gif.data.length / 2);
});

for (const theme of ['light', 'dark'] as const) {
  test(`showcase video: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/showcase-video');
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible(); // opens paused
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Edit scene', 'Style', 'Background', 'Scenes']) {
      await panels.getByRole('button', { name, exact: true }).click();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

test('showcase templates: the page opens the tool with its scenes; unknown ones are 404', async ({ page, request }) => {
  await page.goto('/tools/showcase-video/app-walkthrough-video');
  await expect(page.getByRole('heading', { level: 1, name: 'App walkthrough video maker' })).toBeVisible();
  const link = page.getByRole('link', { name: 'Use this template' });
  await expect(link).toHaveAttribute('href', '/tools/showcase-video?template=app-walkthrough-video');
  await page.goto((await link.getAttribute('href'))!);
  const scenes = page.getByRole('complementary', { name: 'Scenes' });
  await expect(scenes.getByRole('listitem')).toHaveCount(3);
  await expect(scenes.getByRole('listitem').nth(1)).toContainText('Scroll');
  await expect(page.getByRole('button', { name: '9:16' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/\/tools\/showcase-video$/);

  expect((await request.get('/tools/showcase-video/no-such-template')).status()).toBe(404);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/showcase-video\/portfolio-reel-maker<\/loc>/);
});
