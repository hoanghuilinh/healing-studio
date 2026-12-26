import { expect, test, type Page } from '@playwright/test';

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

test('a GIF is made just as fast behind another tab', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Our own code, the same in every browser');
  await canBeBehind(page);
  await page.goto('/tools/logo-intro');
  await page.getByRole('group', { name: 'Export format' }).getByRole('button', { name: 'GIF' }).click();
  const got = page.waitForEvent('download', { timeout: 45_000 });
  await start(page);
  await page.evaluate(() => (window as unknown as Behind).behind(true));
  // Ninety frames: with a second between them it took a minute and a half.
  expect((await got).suggestedFilename()).toBe('logo-intro-landscape.gif');
});

test('a video that is recorded as it plays waits until its tab is in front again', async ({ page }) => {
  await canBeBehind(page);
  await page.addInitScript(() => { delete (window as { VideoEncoder?: unknown }).VideoEncoder; });
  await page.goto('/tools/logo-intro');
  test.skip(await page.evaluate(() => typeof MediaRecorder === 'undefined'), 'Playwright\u2019s WebKit on Linux records nothing. Safari does.');
  const got = page.waitForEvent('download', { timeout: 60_000 });
  await start(page);
  await expect(page.getByText(/^Recording [1-9]/).first()).toBeVisible({ timeout: 30_000 });
  const [before, after, back] = await page.evaluate(async () => {
    const { behind, soon, waits } = window as unknown as Behind, percent = () => Number(/Recording (\d+)%/.exec(document.body.innerText)![1]);
    behind(true);
    // A frame that was asked for before still comes, on a slow machine only after a while.
    while (!waits()) await soon(20);
    await soon(200);
    const seen = [percent()];
    await soon(3000);
    seen.push(percent());
    behind(false);
    while (percent() === seen[1]) await soon(20);
    return [...seen, percent()];
  });
  expect(after).toBe(before);
  expect(back - before).toBeLessThan(25); // three of its six seconds have passed meanwhile
  expect((await got).suggestedFilename()).toMatch(/^logo-intro-landscape\.(webm|mp4)$/);
});
