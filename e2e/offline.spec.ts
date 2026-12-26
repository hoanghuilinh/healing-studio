import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { GALLERY } from '../src/data/gallery';
import { pageErrors } from './errors';
import { holdScripts } from './hold';
import { live } from './live';

// Code that comes only when it is needed, and does not come: the network is away, or the site was
// updated while the page stayed open and its files are gone.

// A script can still be on its way when a test is over. Nobody waits for it then.
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); });

/** Makes every script asked for from now on fail, until it is called with false. */
async function cut(page: Page) {
  let away = false;
  await page.route(/\/_next\/static\/.*\.js/, (r) => (away ? r.fulfill({ status: 404, body: 'gone' }) : r.continue()));
  return (on: boolean) => { away = on; };
}
const says = (page: Page, text: string | RegExp) => expect(page.locator('[data-sonner-toast]').filter({ hasText: text }).first()).toBeVisible();
const background = (page: Page, name: RegExp) => page.locator('button[aria-pressed]').filter({ hasText: name }).first();
/** A small copy of a canvas, and how far apart two of them are: 0 to 255. */
const small = (page: Page, canvas = 'main canvas') => page.locator(canvas).first().evaluate((c: HTMLCanvasElement) => {
  const s = document.createElement('canvas');
  s.width = s.height = 24;
  const g = s.getContext('2d')!;
  g.drawImage(c, 0, 0, 24, 24);
  return Array.from(g.getImageData(0, 0, 24, 24).data);
});
const apart = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;

test('a tool whose scripts do not arrive says so, and Reload works once they can be fetched', async ({ page }) => {
  for (const [path, name] of [['/tools/gradient', 'Gradient generator'], ['/tools/loader', 'Loaders']]) {
    page.removeAllListeners('request');
    let away = true;
    await page.route(/\/_next\/static\/.*\.js/, (r) => (away ? r.abort() : r.continue()));
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'did not start' }), path).toBeVisible({ timeout: 15_000 });
    // Back only as the page loads again: the tool would otherwise start by itself, before the click.
    page.on('request', (r) => { if (r.isNavigationRequest()) away = false; });
    await page.getByRole('button', { name: 'Reload' }).click();
    await expect(page.getByRole('banner').getByRole('button').first(), path).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('alert').filter({ hasText: 'did not start' })).toHaveCount(0);
    await page.unrouteAll();
  }
});

for (const styles of ['at once', 'late'] as const) {
  // With late styles the scripts fail before anything on the page can notice.
  test(`a tool starts by itself when scripts that were lost can be fetched again, styles ${styles}`, async ({ page }) => {
    const asked = new Map<string, number>();
    await page.route(/\/_next\/static\/.*\.js/, (r) => {
      const n = (asked.get(r.request().url()) ?? 0) + 1;
      asked.set(r.request().url(), n);
      return n > 2 ? r.continue() : r.abort();
    });
    if (styles === 'late') await page.route(/\/_next\/static\/.*\.css/, (r) => setTimeout(() => r.continue(), 800));
    await page.goto('/tools/loader');
    await expect(page.getByRole('banner').getByRole('button').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#poster')).toHaveCount(0);
  });
}

/** "Opening…", which stands below the picture of a tool that is not there yet. */
const opening = (page: Page, what: 'content' | 'display' | 'visibility') => page.locator('#poster > div').evaluate((e, w) => getComputedStyle(e, '::after')[w], what);
test('a tool that is long in coming says that it is on its way, one that comes at once does not', async ({ page }) => {
  const go = await holdScripts(page);
  await page.goto('/tools/loader', { waitUntil: 'commit' });
  await page.locator('#poster img').waitFor();
  expect(await opening(page, 'content')).toBe('"Opening…"');
  expect(await opening(page, 'visibility')).toBe('hidden');
  await expect.poll(() => opening(page, 'visibility')).toBe('visible');
  go();
  await expect(page.getByRole('banner').getByRole('button').first()).toBeVisible();
  await expect(page.locator('#poster')).toHaveCount(0);
});

test('a link to a page that is long in coming says that it is on its way', async ({ page }) => {
  let go = () => {};
  const gate = new Promise<void>((resolve) => { go = resolve; }), line = page.locator('.on-its-way');
  await page.goto('/privacy');
  await live(page, 'header a[href="/"]');
  await page.route('**/*', async (r) => { if (r.request().headers().rsc) await gate; await r.continue(); });
  await page.locator('header a[href="/"]').first().click();
  await expect(line).toHaveCount(1);
  await expect.poll(async () => (await line.boundingBox())?.width).toBeGreaterThan(100);
  expect((await line.boundingBox())!.y).toBe(0);
  await expect(page).toHaveURL('/privacy');
  await expect(page.getByRole('status').filter({ hasText: 'Opening the page…' }), 'said to those who cannot see it').toHaveCount(1);
  go();
  await expect(page).toHaveURL('/');
  await expect(line).toHaveCount(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('a tool says that it needs it', async ({ page }) => {
    await page.goto('/tools/mockup');
    await expect(page.locator('noscript p').filter({ hasText: 'JavaScript, which is switched off' })).toBeVisible();
    await expect(page.locator('#not-started')).toBeHidden();
    expect(await opening(page, 'display')).toBe('none');
  });
});

for (const tool of ['showcase-video', 'logo-intro', 'mockup', 'wallpaper', 'app-icon']) {
  test(`${tool}: a background whose code comes late shows once it has arrived`, async ({ page }) => {
    const errors = pageErrors(page);
    const away = await cut(page);
    await page.goto(`/tools/${tool}`);
    await expect(background(page, /^Melt/)).toBeVisible();
    await page.waitForTimeout(1500);
    away(true);
    await background(page, /^Melt/).click();
    await says(page, /did not load/);
    await page.waitForTimeout(500);
    const without = await small(page);
    away(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect.poll(async () => apart(without, await small(page)), { timeout: 15_000 }).toBeGreaterThan(10);
    await page.waitForTimeout(500);
    const late = await small(page);
    // The same as when nothing was in the way.
    await page.reload();
    await expect(background(page, /^Melt/)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => apart(late, await small(page)), { timeout: 15_000 }).toBeLessThan(4);
    expect(errors).toEqual([]);
  });
}

test('mockup: while the code of a background is missing, the devices still follow the other settings', async ({ page }) => {
  const away = await cut(page);
  await page.goto('/tools/mockup');
  await expect(background(page, /^Melt/)).toBeVisible();
  await page.waitForTimeout(1500);
  away(true);
  await background(page, /^Melt/).click();
  await says(page, /did not load/);
  await page.waitForTimeout(500);
  const before = await small(page);
  await page.getByRole('slider', { name: 'Tilt' }).focus();
  await page.keyboard.press('End');
  await expect.poll(async () => apart(before, await small(page))).toBeGreaterThan(2);
});

test('your own Melt gradient is a picture of itself in the background list', async ({ page }) => {
  await page.goto('/tools/gradient?style=melt');
  await expect(page.getByRole('heading', { name: 'Style' })).toBeVisible();
  await page.waitForTimeout(1000);
  await page.goto('/tools/mockup');
  const own = page.locator('button[aria-pressed]').filter({ hasText: 'Your gradient' }).locator('img');
  // Until its code has come, Melt is a plain ramp: every row one colour.
  await expect.poll(() => own.evaluate((img: HTMLImageElement) => {
    if (!img.naturalWidth) return 0;
    const c = document.createElement('canvas');
    c.width = 32; c.height = 18;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0, 32, 18);
    const { data } = g.getImageData(0, 0, 32, 18);
    let sum = 0;
    for (let y = 0; y < 18; y++) for (let x = 0; x < 16; x++) sum += Math.abs(data[(y * 32 + x) * 4] - data[(y * 32 + x + 16) * 4]);
    return sum / (18 * 16);
  })).toBeGreaterThan(8);
});

for (const [where, lost] of [['in a worker', false], ['on the page', true]] as const) {
  test(`the gallery drawn ${where}: pictures whose code comes late show once it has arrived`, async ({ page }) => {
    const errors = pageErrors(page);
    if (lost) await page.addInitScript(() => { Reflect.deleteProperty(window, 'OffscreenCanvas'); });
    // Only the code of Rang, Melt and Kasane stays away, known by a line of the drawing of Melt.
    let away = true;
    await page.route(/\/_next\/static\/.*\.js/, async (r) => {
      const got = await r.fetch();
      await (away && (await got.text()).includes('uniform vec2 u_one') ? r.abort() : r.fulfill({ response: got }));
    });
    await page.goto('/tools/gradient#gallery');
    const cards = page.locator('.g-card'), pictures = cards.locator('img');
    const late = GALLERY.filter((g) => ['rang', 'melt', 'kasane'].includes(g.style));
    expect(late.length).toBeGreaterThan(2);
    await expect(pictures).toHaveCount(GALLERY.length - late.length, { timeout: 30_000 });
    for (const g of late) await expect(cards.filter({ hasText: g.name }).locator('img'), g.name).toHaveCount(0);
    away = false;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(pictures).toHaveCount(GALLERY.length, { timeout: 15_000 });
    // Open again: all of them are there at once, the same ones.
    const all = () => pictures.evaluateAll((list) => list.map((i) => (i as HTMLImageElement).src));
    const first = await all();
    await page.getByRole('button', { name: 'Palettes', exact: true }).click();
    await expect(cards).toHaveCount(0);
    await page.getByRole('button', { name: 'Gallery', exact: true }).click();
    await expect(cards).toHaveCount(GALLERY.length);
    expect(await all()).toEqual(first);
    expect(errors).toEqual([]);
  });
}

test('an export that could not fetch its code says so, and works the next time', async ({ page }) => {
  const errors = pageErrors(page);
  const away = await cut(page);
  await page.goto('/tools/loader');
  const download = page.getByRole('banner').getByRole('button', { name: 'Download' });
  await expect(download).toBeVisible();
  away(true);
  await page.getByRole('button', { name: 'GIF', exact: true }).click();
  await download.click();
  await says(page, /did not load/);
  away(false);
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  expect(file.suggestedFilename()).toBe('ring-loader.gif');
  expect(errors).toEqual([]);
});

test('a video is never quietly made in another format because its code did not arrive', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'the format depends on the browser');
  const away = await cut(page);
  await page.goto('/tools/logo-intro');
  const button = page.getByRole('banner').getByRole('button', { name: 'Export video' });
  await expect(button).toBeVisible();
  away(true);
  await button.click();
  await says(page, /did not load/);
  await expect(button).toBeEnabled();
  away(false);
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), button.click()]);
  expect(file.suggestedFilename()).toMatch(/\.mp4$/);
  expect(readFileSync(await file.path()).subarray(4, 8).toString()).toBe('ftyp');
});

test('offline is told apart from a page that is out of date', async ({ page, context }) => {
  await page.goto('/tools/wallpaper');
  await expect(background(page, /^Melt/)).toBeVisible();
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await background(page, /^Melt/).click();
  await says(page, 'You are offline. This background shows once you are connected.');
  await context.setOffline(false);
});
