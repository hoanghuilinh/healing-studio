import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { axe } from './axe';
import { pageErrors } from './errors';
import { live } from './live';
import { readPng } from '../src/tools/image-compressor/png-read';

// Browsers that guard their people against being recognized change what a page reads from its own canvases. LibreWolf, Tor
// Browser and Firefox with this setting: nothing but noise, until the person allows it. Safari in private windows, and Brave: a little.
test.use({ launchOptions: { firefoxUserPrefs: { 'gfx.color_management.mode': 2, 'webgl.force-enabled': true, 'privacy.resistFingerprinting': true } } });

// A script can still be on its way when a test is over. Nobody waits for it then.
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); });

/** Firefox does it by itself here. In the others the first line of every script does, in workers too, until `allow` below. */
async function changed(page: Page, how: 'noise' | 'nearly') {
  const lines = `(() => {
    if (self.changed) return; self.changed = 1;
    let allowed = false;
    new BroadcastChannel('allowed').onmessage = () => { allowed = true; };
    const by = (d) => { for (let i = 0; i < d.length; i++) d[i] = ${how === 'noise' ? '(i * 7919 + d[i] * 31) % 251' : 'd[i] - ((i >> 2) % 7 === 0 ? 2 : 0)'}; };
    for (const C of [self.CanvasRenderingContext2D, self.OffscreenCanvasRenderingContext2D]) if (C) {
      const read = C.prototype.getImageData;
      C.prototype.getImageData = function (...a) { const p = read.apply(this, a); if (!allowed) by(p.data); return p; };
    }
  })();\n`;
  await page.route(/\.js(\?|$)/, async (r) => { const response = await r.fetch(); await r.fulfill({ response, body: lines + await response.text() }); });
}
/** What a person does beside the address. Nobody can press on Firefox's own question here. */
const allow = (page: Page) => page.evaluate(async () => { new BroadcastChannel('allowed').postMessage(1); await new Promise((next) => setTimeout(next, 200)); });
const note = (page: Page) => page.getByRole('complementary', { name: 'Your browser' });
const download = (page: Page) => page.getByRole('main').getByRole('button', { name: /^Download/ }).or(page.getByRole('banner').getByRole('button', { name: /^Download/ })).filter({ visible: true }).first();
const HIDDEN = 'Your browser hides pictures from this page. Allow them beside the address, then try again.';

test('a browser that hides pictures: said above the tool, and no file of noise is saved', async ({ page, browserName }) => {
  const errors = pageErrors(page), files: string[] = [];
  page.on('download', (d) => files.push(d.suggestedFilename()));
  if (browserName !== 'firefox') await changed(page, 'noise');
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto('/tools/image-effects');
  await expect(note(page)).toContainText('Your browser hides pictures from this page. What you save here would be noise until you allow it. Nothing leaves your device.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  if (browserName === 'chromium') expect((await axe(page)).violations).toEqual([]);
  await download(page).click();
  await expect(page.getByText(HIDDEN)).toBeVisible();

  // A tool that reads nothing until something is saved says it then.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/logo-grid');
  await expect(download(page)).toBeEnabled();
  await page.waitForTimeout(500);
  await expect(note(page)).toHaveCount(0);
  await page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'PNG' }).click();
  await download(page).click();
  await expect(page.getByText(HIDDEN)).toBeVisible();
  await expect(note(page)).toBeVisible();
  expect(files).toEqual([]);

  // On a page beneath a tool it is said where the picture would be used.
  await page.goto('/tools/qr-code/transparent-qr-code');
  await live(page, 'main input[type=file]');
  await page.locator('main input[type=file]').first().setInputFiles('public/tools/sample-desktop.webp');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(HIDDEN);

  // Nor is a camera switched on that would never see anything.
  await page.addInitScript(() => { MediaDevices.prototype.getUserMedia = async () => { throw new Error('The camera was asked for'); }; });
  await page.goto('/tools/qr-code/qr-code-scanner');
  await live(page, 'main button');
  await page.getByRole('button', { name: 'Use the camera' }).click();
  await expect(page.getByRole('region', { name: 'Scanner' }).getByRole('status').first()).toHaveText(HIDDEN);
  expect(errors).toEqual([]);
});

test('a browser that hides pictures: once that is allowed the page goes on, and nothing is lost', async ({ page, browserName }) => {
  const errors = pageErrors(page), act = (name: string) => note(page).getByRole('button', { name }).click();
  if (browserName !== 'firefox') await changed(page, 'noise');
  await page.goto('/tools/image-compressor');
  await page.locator('input[type=file]').first().setInputFiles('public/tools/sample-desktop.webp');
  await expect(page.getByRole('main').getByText(HIDDEN)).toBeVisible({ timeout: 30_000 });
  await act('Allow');
  await expect(note(page)).toContainText('Pick Allow in the question beside the address. Then press Done.');
  await act('Done');
  await expect(note(page)).toContainText('They are still hidden. Your answer is kept beside the address. Change it there, then press Done.');
  if (browserName === 'firefox') return;
  await allow(page);
  await act('Done');
  await expect(note(page)).toHaveCount(0);
  await expect(page.getByRole('main').getByText(/% smaller|as small as it gets/).first()).toBeVisible({ timeout: 30_000 });
  await Promise.all([page.waitForEvent('download'), download(page).click()]);
  expect(errors).toEqual([]);
});

test('a browser that hides pictures: the styles of the gradient tool show those of their pages', async ({ page, browserName }) => {
  if (browserName !== 'firefox') await changed(page, 'noise');
  await page.goto('/tools/gradient');
  const cards = page.getByRole('complementary').locator('.style-card img');
  await expect(cards).toHaveCount(34, { timeout: 30_000 });
  await expect.poll(() => cards.evaluateAll((all) => (all as HTMLImageElement[]).filter((i) => /\/gradients\/[a-z]+-gradient\.half\.webp$/.test(i.src)).length)).toBe(34);
  await cards.last().scrollIntoViewIfNeeded();
  await expect.poll(() => cards.evaluateAll((all) => (all as HTMLImageElement[]).every((i) => i.complete && i.naturalWidth === 800))).toBe(true);
  if (browserName === 'firefox') return;
  // Once it is allowed they show the colors of the person.
  await allow(page);
  await note(page).getByRole('button', { name: 'Allow' }).click();
  await expect(note(page)).toHaveCount(0);
  await expect.poll(() => cards.evaluateAll((all) => (all as HTMLImageElement[]).filter((i) => /^(blob|data):/.test(i.src)).length), { timeout: 30_000 }).toBe(34);
});

test('a browser that changes pictures a little: the compressor says so, and a whole picture stays whole', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'It does the other thing here');
  await changed(page, 'nearly');
  await page.goto('/tools/image-compressor');
  await page.locator('input[type=file]').first().setInputFiles('public/tools/sample-desktop.webp');
  const main = page.getByRole('main');
  await main.getByRole('group', { name: 'Quality' }).getByRole('button', { name: 'Lossless' }).click();
  await main.getByRole('group', { name: 'Save as' }).getByRole('button', { name: 'PNG' }).click();
  await expect(main.getByText('Nothing you can see is lost: your browser changes pixels by a hair when a page reads them.').or(main.getByText('As a JPG it would be far smaller.')).first()).toBeVisible({ timeout: 60_000 });
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: /^Download/ }).click()]);
  const png = await readFile(await file.path());
  expect(png[25], 'kind of PNG: colors, with nothing about how solid they are').toBe(2);
  expect(await readPng(new Uint8Array(png))).toBeTruthy();
  await expect(note(page)).toHaveCount(0);
});
