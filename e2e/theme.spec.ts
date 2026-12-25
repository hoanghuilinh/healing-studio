import { expect, test, type Page } from '@playwright/test';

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
