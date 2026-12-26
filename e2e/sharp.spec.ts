import { expect, test, type Browser, type Page } from '@playwright/test';
import { pageErrors } from './errors';

// On a dense screen (a MacBook, a laptop at 150%) a large preview gets as many pixels as that screen has there. On others, and on
// a phone where it is small, it stays as light as it was. Playwright's Safari has a dense screen by itself.
const PREVIEWS: [tool: string, name: string | RegExp, plain: number, file: number][] = [
  ['app-icon', 'Icon preview', 512, 1024], ['screenshot', /^Preview, /, 1200, 1600], ['mockup', 'Mockup preview', 1000, 2000],
  ['image-effects', 'Preview with effects', 1200, 1600], ['image-palette', 'Your picture', 1200, 1600],
  ['showcase-video', 'Video preview', 960, 1920], ['logo-intro', 'Video preview', 960, 1920],
];

const open = async (browser: Browser, tool: string, dense: number, width = 1440, height = 780) => {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dense })).newPage();
  await page.goto(`/tools/${tool}`);
  await expect(page.locator('#poster')).toHaveCount(0);
  return page;
};
/** How many pixels of its own the canvas has across, and how many the screen shows of it. */
const across = (page: Page, name: string | RegExp) => page.getByRole('img', { name }).evaluate((c) => ({ own: (c as HTMLCanvasElement).width, screen: c.getBoundingClientRect().width * devicePixelRatio }));

for (const [tool, name, plain, file] of PREVIEWS) {
  test(`the preview is as sharp as the screen, no more than its file: ${tool}`, async ({ browser }) => {
    const usual = await open(browser, tool, 1), dense = await open(browser, tool, 2), errors = pageErrors(dense);
    await expect.poll(async () => { const { own, screen } = await across(dense, name); return own / screen; }).toBeGreaterThan(0.9);
    expect((await across(dense, name)).own).toBeLessThanOrEqual(file);
    expect((await across(usual, name)).own).toBe(plain);
    // It is as large on the page as with fewer pixels, and as high for its width.
    const [a, b] = await Promise.all([usual, dense].map(async (p) => (await p.getByRole('img', { name }).boundingBox())!));
    for (const side of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(a[side] - b[side]), side).toBeLessThan(1);
    const phone = await open(browser, tool, 3, 390, 780);
    await expect(phone.getByRole('img', { name })).toBeVisible();
    await phone.waitForTimeout(300);
    const { own, screen } = await across(phone, name);
    expect(own).toBeLessThanOrEqual(Math.max(plain, screen * 1.25));
    expect(errors).toEqual([]);
    for (const p of [usual, dense, phone]) await p.context().close();
  });
}

test('the preview follows its window to a denser screen and back', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 }, deviceScaleFactor: 1 })).newPage(), own = async () => (await across(page, /^Preview, /)).own;
  // No test can move a window. This is what the browser says when a person does.
  await page.addInitScript(() => {
    const real = matchMedia.bind(window), asked: MediaQueryList[] = [];
    window.matchMedia = (query) => { const list = real(query); if (query.includes('resolution')) asked.push(list); return list; };
    Object.assign(window, { move: (to: number) => { Object.defineProperty(window, 'devicePixelRatio', { value: to, configurable: true }); asked.splice(0).forEach((list) => list.dispatchEvent(new Event('change'))); } });
  });
  await page.goto('/tools/screenshot');
  await expect.poll(own).toBe(1200);
  for (const [dense, wide] of [[2, 1600], [1, 1200], [1.5, 1200], [2, 1600]]) {
    await page.evaluate((to) => (window as unknown as { move: (to: number) => void }).move(to), dense);
    await expect.poll(own, `${dense}`).toBe(wide);
  }
  await page.context().close();
});

test('a video that does not keep up while it plays gets fewer pixels, and all of them once it is still', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 }, deviceScaleFactor: 2 })).newPage(), own = async () => (await across(page, 'Video preview')).own;
  await page.addInitScript(() => { const real = requestAnimationFrame; let slow = false; Object.assign(window, { slower: () => { slow = true; }, requestAnimationFrame: (f: FrameRequestCallback) => real((t) => (slow ? setTimeout(() => f(performance.now()), 45) : f(t))) }); });
  await page.goto('/tools/logo-intro');
  await expect.poll(own).toBeGreaterThan(1500);
  const sharp = await own();
  await page.evaluate(() => (window as unknown as { slower: () => void }).slower());
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(own).toBe(960);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect.poll(own).toBe(sharp);
  await page.context().close();
});
