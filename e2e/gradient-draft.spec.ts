import { expect, test, type Page } from '@playwright/test';

const saved = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('gs-saved-v1') ?? '[]') as { name: string; thumb: string }[]).map((s) => `${s.name} ${s.thumb.startsWith('data:image')}`));
const open = async (page: Page, url: string) => { await page.goto(url); await page.getByRole('button', { name: /^Saved/ }).first().waitFor(); await page.waitForTimeout(300); };

test('gradient: a style page keeps your own work under Saved, and Undo brings it back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, '/tools/gradient');
  // Nothing touched yet: nothing to keep, however many styles are opened.
  await open(page, '/tools/gradient?style=waves');
  await open(page, '/tools/gradient?style=aurora');
  expect(await saved(page)).toEqual([]);
  await page.getByRole('button', { name: /Shuffle/ }).first().click();
  await page.waitForTimeout(300);
  const own = await page.evaluate(() => localStorage.getItem('gs-draft-v1'));
  // Coming back to it does not make it any less yours.
  await open(page, '/tools/gradient');
  expect(await page.evaluate(() => localStorage.getItem('gs-draft-v1'))).toBe(own);
  await open(page, '/tools/gradient?style=waves');
  await expect(page.getByText('What you had is under Saved.')).toBeVisible();
  await expect.poll(() => saved(page)).toEqual([expect.stringMatching(/^Before · .* true$/)]);
  await page.keyboard.press('Control+z');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('gs-draft-v1'))).toBe(own);
  await open(page, '/tools/gradient?style=aurora');
  expect(await saved(page)).toHaveLength(1);
});

test('gradient: Saved says so when the storage is full, and keeps what another tab saved', async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, '/tools/gradient');
  const other = await context.newPage();
  await open(other, '/tools/gradient');
  const save = (p: Page) => p.getByRole('button', { name: 'Save', exact: true }).first().click();
  await save(other);
  await expect.poll(async () => (await saved(page)).length).toBe(1);
  await save(page);
  await expect.poll(async () => (await saved(page)).length).toBe(2);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await save(page);
  await expect(page.getByText('This could not be saved.')).toBeVisible();
});
