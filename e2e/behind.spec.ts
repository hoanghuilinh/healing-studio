import { expect, test, type Page } from '@playwright/test';
import { live } from './live';

// A long export goes on while the person is in another tab. Every page of a test believes that it is in front, so what
// browsers do to a tab behind another one is played here: nothing is drawn, and timers come once a second.
type Behind = Window & { behind: (yes: boolean) => void; soon: (ms: number) => Promise<void>; waits: () => boolean };

const canBeBehind = (page: Page) => page.addInitScript(() => {
  const later = window.setTimeout.bind(window), draw = window.requestAnimationFrame.bind(window), held: FrameRequestCallback[] = [];
  let hidden = false;
  Object.defineProperty(document, 'hidden', { get: () => hidden });
  Object.defineProperty(document, 'visibilityState', { get: () => (hidden ? 'hidden' : 'visible') });
  window.setTimeout = ((f: TimerHandler, ms = 0, ...rest: unknown[]) => later(f, hidden ? Math.max(ms, 1000) : ms, ...rest)) as typeof window.setTimeout;
  window.requestAnimationFrame = (f) => (hidden ? held.push(f) : draw(f));
  Object.assign(window, {
    soon: (ms: number) => new Promise((on) => { later(on, ms); }),
    waits: () => held.length > 0,
    behind: (yes: boolean) => {
      hidden = yes;
      document.dispatchEvent(new Event('visibilitychange'));
      if (!yes) for (const f of held.splice(0)) draw(f);
    },
  });
});

const start = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Export video' }).click();
/** Whether the browser asks before the tab is closed. */
const asks = (page: Page) => page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })));

test('a GIF is made just as fast behind another tab', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Our own code, the same in every browser');
  await canBeBehind(page);
  await page.addInitScript(() => {
    const lit = { now: 0 };
    Object.assign(window, { lit });
    Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { lit.now++; return { release: async () => { lit.now--; } }; } } });
  });
  /** How many times the screen is asked to stay on. */
  const lit = () => page.evaluate(() => (window as unknown as { lit: { now: number } }).lit.now);
  await page.goto('/tools/logo-intro');
  await page.getByRole('group', { name: 'Export format' }).getByRole('button', { name: 'GIF' }).click();
  const got = page.waitForEvent('download', { timeout: 45_000 }), title = await page.title();
  expect([await asks(page), await lit()]).toEqual([false, 0]);
  await start(page);
  await expect(page.getByText(/^Making GIF [1-9]/).first()).toBeVisible();
  await expect(page).toHaveTitle(title);
  expect(await lit()).toBe(1);
  await page.evaluate(() => (window as unknown as Behind).behind(true));
  // The title of its tab says how far it is, and when it is done.
  await expect(page).toHaveTitle(new RegExp(`^[1-9]\\d?% · ${title}$`));
  expect(await asks(page)).toBe(true);
  // Ninety frames: with a second between them it took a minute and a half.
  expect((await got).suggestedFilename()).toBe('logo-intro-landscape.gif');
  await expect(page).toHaveTitle(`Done · ${title}`);
  expect([await asks(page), await lit()]).toEqual([false, 0]);
  await page.evaluate(() => (window as unknown as Behind).behind(false));
  await expect(page).toHaveTitle(title);
});

test('a video that is recorded as it plays waits until its tab is in front again', async ({ page }) => {
  await canBeBehind(page);
  await page.addInitScript(() => { delete (window as { VideoEncoder?: unknown }).VideoEncoder; });
  await page.goto('/tools/logo-intro');
  test.skip(await page.evaluate(() => typeof MediaRecorder === 'undefined'), 'Playwright\u2019s WebKit on Linux records nothing. Safari does.');
  const got = page.waitForEvent('download', { timeout: 60_000 }), name = await page.title();
  await start(page);
  await expect(page.getByText(/^Recording [1-9]/).first()).toBeVisible({ timeout: 30_000 });
  const { before, after, back, title, again } = await page.evaluate(async () => {
    const { behind, soon, waits } = window as unknown as Behind, percent = () => Number(/Recording (\d+)%/.exec(document.body.innerText)![1]);
    behind(true);
    // A frame that was asked for before still comes, on a slow machine only after a while.
    while (!waits()) await soon(20);
    await soon(200);
    const first = percent();
    await soon(3000);
    const seen = { before: first, after: percent(), title: document.title };
    behind(false);
    while (percent() === seen.after) await soon(20);
    return { ...seen, back: percent(), again: document.title };
  });
  expect(title).toBe(`Paused at ${before}% · ${name}`);
  expect(again).toBe(name);
  expect(after).toBe(before);
  expect(back - before).toBeLessThan(25); // three of its six seconds have passed meanwhile
  expect((await got).suggestedFilename()).toMatch(/^logo-intro-landscape\.(webm|mp4)$/);
});

test('many pictures: the title of a tab behind another one says how many are done', async ({ page }) => {
  await canBeBehind(page);
  await page.addInitScript(() => {
    const said: string[] = [];
    Object.assign(window, { said });
    addEventListener('DOMContentLoaded', () => new MutationObserver(() => { if (said.at(-1) !== document.title) said.push(document.title); }).observe(document.head, { childList: true, characterData: true, subtree: true }));
  });
  await page.goto('/tools/image-compressor');
  await live(page, 'input[type=file]');
  const title = await page.title(), one = (await page.request.get('/tools/sample-desktop.webp')).body();
  await page.evaluate(() => { (window as unknown as Behind).behind(true); (window as unknown as { said: string[] }).said.length = 0; });
  await page.locator('input[type=file]').setInputFiles(await Promise.all(['one', 'two', 'three'].map(async (name) => ({ name: `${name}.webp`, mimeType: 'image/webp', buffer: await one }))));
  await expect(page).toHaveTitle(`Done · ${title}`, { timeout: 30_000 });
  const said = await page.evaluate(() => (window as unknown as { said: string[] }).said);
  expect(said[0]).toBe(`0 of 3 · ${title}`);
  expect(said).toContain(`2 of 3 · ${title}`);
  await page.evaluate(() => (window as unknown as Behind).behind(false));
  await expect(page).toHaveTitle(title);
  // Nothing is going on any more: now it stays as it is.
  await page.evaluate(() => (window as unknown as Behind).behind(true));
  await expect(page).toHaveTitle(title);
});
