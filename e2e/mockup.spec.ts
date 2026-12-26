import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

const toolReady = (page: Page) => page.getByRole('group', { name: 'Panels', includeHidden: true }).waitFor({ state: 'attached' });
const hash = (page: Page) => page.evaluate(() => {
  const c = document.querySelector('canvas[aria-label="Mockup preview"]') as HTMLCanvasElement;
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let h = 0;
  for (let i = 0; i < d.length; i += 4 * 101) h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0;
  return h;
});

test('mockup studio: every scene draws its own picture; settings stay; PNG at full size', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/mockup');
  await toolReady(page);
  const scenes = page.getByRole('complementary', { name: 'Scene' }).getByRole('button');
  await expect(scenes).toHaveCount(10);
  const seen = new Set<number>();
  for (let i = 0; i < 10; i++) {
    await scenes.nth(i).click();
    await page.waitForTimeout(400);
    seen.add(await hash(page));
  }
  expect(seen.size).toBe(10);

  // A picture of one's own, a turn, and the export.
  const b64 = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 800; const g = c.getContext('2d')!; g.fillStyle = '#2F6BFF'; g.fillRect(0, 0, 400, 800); return c.toDataURL('image/png').split(',')[1]; });
  await page.locator('input[type=file]').setInputFiles({ name: 'screen.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
  await expect(page.getByText('screen, 400×800')).toBeVisible();
  await page.getByRole('slider', { name: 'Turn' }).focus();
  await page.keyboard.press('Shift+ArrowRight');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  const png = Buffer.concat(await (await file.createReadStream()).toArray());
  expect([file.suggestedFilename(), png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(['mockup-browser.png', 2000, 1500]);

  await page.reload();
  await expect(page.getByRole('complementary', { name: 'Scene' }).getByRole('button', { name: /^Browser window/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('slider', { name: 'Turn' })).not.toHaveAttribute('aria-valuetext', '0°');
});

test('mockup scene pages open the tool on their scene; unknown ones are 404', async ({ page, request }) => {
  await page.goto('/tools/mockup/laptop-mockup');
  await expect(page.getByRole('heading', { level: 1, name: 'Laptop mockup generator' })).toBeVisible();
  const link = page.getByRole('link', { name: 'Use this template' });
  await page.goto((await link.getAttribute('href'))!);
  await toolReady(page);
  await expect(page.getByRole('complementary', { name: 'Scene' }).getByRole('button', { name: /^Laptop, tilted/ })).toHaveAttribute('aria-pressed', 'true');
  expect((await request.get('/tools/mockup/no-such-scene')).status()).toBe(404);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toMatch(/<loc>[^<]*\/tools\/mockup\/poster-mockup<\/loc>/);
});

test('mockup studio: Send to Showcase video adds the picture there', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/mockup');
  await toolReady(page);
  await page.getByRole('button', { name: 'Send to Showcase video' }).click();
  await expect(page).toHaveURL(/\/tools\/showcase-video$/);
  // The first scene is a title card: the one that shows the picture is open.
  await expect(page.getByRole('complementary', { name: 'Scenes' }).getByRole('button', { name: /^2\. / })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('group', { name: 'Picture', exact: true }).locator('[aria-pressed=true]')).toHaveAccessibleName(/^mockup-/);
});

test('mockup studio: each device shows a sample made for it, and stands there without one that does not come', async ({ page }) => {
  const asked: string[] = [];
  let away = false;
  await page.route('**/tools/sample-*.webp', (r) => { asked.push(r.request().url().match(/sample-([\w-]+)/)![1]); return away ? r.abort() : r.continue(); });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/mockup');
  const scene = (name: string) => page.getByRole('complementary', { name: 'Scene' }).getByRole('button', { name }), download = page.getByRole('banner').getByRole('button', { name: 'Download' });
  await expect(download).toBeEnabled();
  expect(asked.splice(0)).toEqual(['phone']);
  for (const [name, files] of [['Laptop and phone', ['desktop']], ['Tablet', ['tablet']], ['Business cards', ['card', 'card-back']], ['Browser window', []]] as const) {
    const before = await hash(page);
    await scene(name).click();
    await expect.poll(() => hash(page), name).not.toBe(before);
    await expect(download).toBeEnabled();
    expect(asked.splice(0).sort(), name).toEqual(files);
  }

  away = true;
  const before = await hash(page);
  await scene('Poster').click();
  await expect.poll(() => hash(page)).not.toBe(before);
  await expect(download).toBeDisabled();
  const empty = await hash(page);
  away = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => hash(page)).not.toBe(empty);
  await expect(download).toBeEnabled();
});

// The 3D renderer starts when the browser is idle. A press before that used to fail.
test('mockup studio: the export buttons wait for the renderer and the pictures', async ({ page }) => {
  await page.addInitScript(() => {
    const later = (cb: IdleRequestCallback) => window.setTimeout(() => cb({ didTimeout: true, timeRemaining: () => 0 }), 1500);
    window.requestIdleCallback = later as typeof window.requestIdleCallback;
    window.cancelIdleCallback = (id) => clearTimeout(id);
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/mockup');
  await toolReady(page);
  const send = page.getByRole('button', { name: 'Send to Showcase video' });
  await expect(send).toBeDisabled();
  await send.click(); // waits for it to be enabled
  await expect(page).toHaveURL(/\/tools\/showcase-video$/, { timeout: 15_000 });
});

for (const theme of ['light', 'dark'] as const) {
  test(`mockup studio: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/mockup');
    await toolReady(page);
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Pictures', 'Device', 'Background', 'Export', 'Scene']) {
      await panels.getByRole('button', { name, exact: true }).click();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}
