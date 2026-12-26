import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';

const dark = (page: Page) => page.evaluate(() => document.documentElement.classList.contains('dark'));
const chosen = (page: Page) => page.evaluate(() => localStorage.getItem('gs-theme'));
/** The colour of a phone's browser bar. One tag: the browser takes the first. */
const bar = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')].map((m) => m.content).join());

test('the theme follows the device until one is chosen, and then stays', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const path of ['/', '/gradients', '/tools/shadow']) {
    await page.goto(path);
    expect(await dark(page), path).toBe(true);
    expect(await bar(page), path).toBe('#171717');
  }
  // Opening a tool is not a choice: it follows the device while it is open, too.
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
  expect(await chosen(page)).toBe(null);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  expect(await dark(page)).toBe(false);
  await page.emulateMedia({ colorScheme: 'dark' });

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect.poll(() => bar(page)).toBe('#ffffff');
  expect(await chosen(page)).toBe('light');
  for (const path of ['/tools/shadow', '/tools/gradient', '/']) {
    await page.goto(path);
    expect(await dark(page), path).toBe(false);
    expect(await bar(page), path).toBe('#ffffff');
  }
  // Moving inside the site changes the page without loading it.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Styles' }).click();
  await page.waitForURL('**/gradients');
  expect(await dark(page)).toBe(false);
  expect(await bar(page)).toBe('#ffffff');
});

test('a theme chosen in one tab is taken over by the others', async ({ page, context }) => {
  await page.goto('/tools/shadow');
  const other = await context.newPage();
  await other.goto('/tools/glass');
  await other.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
  expect(await dark(page)).toBe(true);
  expect(await bar(page)).toBe('#171717');
});

test('a page without a tool changes with the device while it is open', async ({ page }) => {
  await page.goto('/tools/color-converter/hex-to-rgb');
  expect(await dark(page)).toBe(false);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => dark(page)).toBe(true);
  expect(await bar(page)).toBe('#171717');
});

const tags = (page: Page) => page.evaluate(() => document.querySelectorAll('meta[name=darkreader-lock]').length);
const look = async (page: Page) => [await tags(page), await dark(page), await bar(page)];

test('who has Dark Reader gets the dark look of the site, with every color as it is', async ({ page }) => {
  // The mark it sets when it begins. It lets go of a page with the tag: tried with its own script, 4.9.135.
  const begins = (way: string) => page.evaluate((way) => document.documentElement.setAttribute('data-darkreader-mode', way), way);
  await page.goto('/tools/shadow');
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  await begins('filter');
  expect(await look(page)).toEqual([0, false, '#ffffff']);
  await begins('dynamic');
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
  expect(await look(page)).toEqual([1, true, '#171717']);
  expect(await chosen(page)).toBe(null);

  // Light is there for whoever asks for it. On the next page the extension is at work before the page is.
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect.poll(() => bar(page)).toBe('#ffffff');
  await page.addInitScript(() => {
    const begin = () => document.documentElement.setAttribute('data-darkreader-mode', 'dynamic');
    if (document.documentElement) begin();
    else new MutationObserver((_, it) => { if (document.documentElement) { it.disconnect(); begin(); } }).observe(document, { childList: true });
  });
  await page.goto('/gradients');
  expect(await look(page)).toEqual([1, false, '#ffffff']);
  await page.evaluate(() => localStorage.removeItem('gs-theme'));
  await page.reload();
  expect(await look(page)).toEqual([1, true, '#171717']);
});

test('Chrome does not darken the light look by itself', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium darkens pages');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => localStorage.setItem('gs-theme', 'light'));
  await (await page.context().newCDPSession(page)).send('Emulation.setAutoDarkModeOverride', { enabled: true });
  await page.goto('/privacy');
  expect(await dark(page)).toBe(false);
  expect((await shot(page)).at(4, 400)).toEqual([255, 255, 255]);
});
