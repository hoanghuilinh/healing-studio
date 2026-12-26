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
  // Something else each time: the same gradient is kept only once.
  const save = async (p: Page) => { await p.getByRole('button', { name: /Shuffle/ }).first().click(); await p.getByRole('button', { name: 'Save', exact: true }).first().click(); };
  await save(other);
  await expect.poll(async () => (await saved(page)).length).toBe(1);
  await save(page);
  await expect.poll(async () => (await saved(page)).length).toBe(2);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await save(page);
  await expect(page.getByText('This could not be saved.')).toBeVisible();
});

test('gradient: a link pasted into the open tab opens, an unreadable one says so, and untouched Pro styles are not work', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, '/tools/gradient?style=rang');
  await open(page, '/tools/gradient?style=kasane');
  await open(page, '/tools/gradient?style=waves');
  expect(await saved(page)).toEqual([]);
  const code = await page.evaluate(() => btoa(localStorage.getItem('gs-draft-v1')!.replace('"style":"waves"', '"style":"stripes"')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
  await page.getByRole('button', { name: /Shuffle/ }).first().click();
  await page.evaluate((c) => { location.hash = `#d=${c}`; }, code);
  await expect(page.getByText('Opened from a link. What you had is under Saved.')).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('gs-draft-v1')!).style)).toBe('stripes');
  expect(new URL(page.url()).hash).toBe('');
  await expect.poll(async () => (await saved(page)).length).toBe(1);
  await page.evaluate(() => { location.hash = '#d=nonsense'; });
  await expect(page.getByText('That link could not be read. This is your own work.')).toBeVisible();
});

test('gradient: when Saved cannot take your work, a style page leaves the draft alone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, '/tools/gradient');
  await page.getByRole('button', { name: /Shuffle/ }).first().click();
  await page.waitForTimeout(300);
  const own = await page.evaluate(() => localStorage.getItem('gs-draft-v1'));
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) { if (k === 'gs-saved-v1') throw new DOMException('full', 'QuotaExceededError'); set.call(this, k, v); };
  });
  await open(page, '/tools/gradient?style=waves');
  await expect(page.getByText(/There is no room to keep what you had/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('gs-draft-v1'))).toBe(own);
});
