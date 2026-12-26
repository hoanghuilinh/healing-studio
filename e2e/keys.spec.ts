import { expect, test, type Page } from '@playwright/test';
import { pageErrors } from './errors';

/** What the keyboard is on. */
const on = (page: Page) => page.evaluate(() => { const a = document.activeElement!; return a === document.body ? 'the page' : a.getAttribute('aria-label') ?? a.textContent!.trim(); });
const focus = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).first().focus();
const open = async (page: Page, path: string) => { await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(path); await page.getByRole('button', { name: /^Undo/ }).waitFor(); };

test('what the arrow keys move is a slider, and says where it is', async ({ page }) => {
  // A screen reader keeps the arrow keys on a button for reading on, and hands them over on a slider.
  const moves = async (name: RegExp, keys: string, first: RegExp, then: RegExp) => {
    const it = page.getByRole('slider', { name }).first();
    await expect(it).toHaveAttribute('aria-valuetext', first);
    await it.focus(); await page.keyboard.press(keys);
    await expect(it).toHaveAttribute('aria-valuetext', then);
    expect(Number(await it.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(0);
  };
  await open(page, '/tools/gradient');
  await moves(/^Moon white: drag to move/, 'Shift+ArrowDown', /^2\d% across, 20% down$/, /^2\d% across, 25% down$/);
  await focus(page, /^Edit Moon white/); await page.keyboard.press('Enter');
  await moves(/^Saturation and brightness$/, 'ArrowUp', /^Saturation \d+%, brightness \d+%$/, /^Saturation \d+%, brightness \d+%$/);
  await page.keyboard.press('Escape');
  await expect.poll(() => on(page)).toMatch(/^Edit /);
  await open(page, '/tools/gradient?style=linear');
  await moves(/^Position of Moon white$/, 'ArrowUp', /^0%$/, /^1%$/);
  await open(page, '/tools/gradient?style=kasane');
  await moves(/^Where color 1 ends and color 2 begins$/, 'Shift+ArrowRight', /^10%$/, /^15%$/);
});

test('a button that turns itself off keeps the keyboard', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, '/tools/image-effects');
  // While the file is made. A press then does nothing.
  await focus(page, 'Download');
  await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(await on(page)).toBe('Download');
  // At the last step.
  await open(page, '/tools/loader');
  await focus(page, 'Hop'); await page.keyboard.press('Enter');
  const undo = page.getByRole('button', { name: /^Undo/ });
  await undo.focus(); await page.keyboard.press('Enter');
  await expect(undo).toBeDisabled();
  await page.keyboard.press('Enter');
  expect(await on(page)).toMatch(/^Undo/);
  await expect(page.getByRole('status').filter({ hasText: 'Undone' })).toBeAttached();
  // Full screen hides it for a while.
  await open(page, '/tools/gradient');
  await focus(page, 'Full screen preview'); await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  await expect.poll(() => on(page)).toBe('Full screen preview');
  expect(errors).toEqual([]);
});

test('when what the keyboard is on goes away, it goes to what is next; a mouse notices nothing', async ({ page }) => {
  await open(page, '/tools/color-scale');
  const colours = page.getByRole('button', { name: /^Remove / });
  await page.getByRole('button', { name: 'Add color' }).click();
  await expect(colours).toHaveCount(3);
  await colours.nth(1).focus(); await page.keyboard.press('Enter');
  await expect(colours).toHaveCount(2);
  expect(await page.evaluate(() => !!document.activeElement!.closest('aside'))).toBe(true);
  await colours.first().click();
  await expect(colours).toHaveCount(0); // one has to stay
  expect(await on(page)).toBe('the page');
  // A view that is built anew: the same button of the new one.
  await open(page, '/tools/contrast-checker');
  await focus(page, 'A palette'); await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Copy table' })).toBeVisible();
  expect(await on(page)).toBe('A palette');
  // Another one in its place.
  await open(page, '/tools/image-compressor');
  await focus(page, 'Try it with a sample'); await page.keyboard.press('Enter');
  await focus(page, 'Remove sample.jpg'); await page.keyboard.press('Enter');
  await expect.poll(() => on(page)).toBe('Choose pictures');
});

test('a button that counts up to 100% is not read again at every percent', async ({ page }) => {
  await open(page, '/tools/showcase-video');
  await focus(page, 'Export video'); await page.keyboard.press('Enter');
  const stop = page.getByRole('banner').getByRole('button', { name: /press to stop/i });
  await expect(stop).toHaveText(/\d%/);
  await expect(stop).toHaveAccessibleName(/^Exporting\s*\. Press to stop$/);
  await expect(stop).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Export stopped')).toBeVisible();
  expect(await on(page)).toBe('Export video');
});

test('below a tool, what the keyboard comes to is not left behind its actions', async ({ page }) => {
  // They stay at the foot of a narrow window, as a browser zoomed in has it, and Firefox leaves a control where it is when some of it shows.
  await page.setViewportSize({ width: 853, height: 390 });
  await page.goto('/tools/shimmer');
  await expect(page.locator('#poster')).toHaveCount(0);
  await page.locator('section summary').first().focus();
  for (let n = 0; n < 12; n++) {
    await expect.poll(() => page.evaluate(() => {
      const e = document.activeElement!, foot = e.getBoundingClientRect().bottom, bar = [...document.querySelectorAll('main > div')].at(-1)!.getBoundingClientRect().top;
      return e.matches('summary, a') && foot <= bar ? 'seen' : `${e.textContent!.trim().slice(0, 40)}: ${foot} of ${bar}`;
    }), `press ${n}`).toBe('seen');
    await page.keyboard.press('Tab');
  }
});
