import { expect, type Page } from '@playwright/test';
import { settled } from './settled';

// The makers on the pages under /tools/qr-code: how a test opens one, presses and types in it, and takes its files.

export const maker = (page: Page) => page.locator('main .bg-card').first();
export const stage = (page: Page) => maker(page).getByRole('img').first();
/** Opens a page and waits until its maker listens: that part comes in a file of its own. */
export async function open(page: Page, slug: string) {
  await settled(page);
  await page.goto(`/tools/qr-code/${slug}`);
  await page.waitForFunction(() => Object.keys(document.querySelector('main .bg-card :is(input, textarea), input[aria-label="A picture with a QR code"]') ?? {}).some((k) => k.startsWith('__react')));
}
export const press = (page: Page, name: string | RegExp) => maker(page).getByRole('button', { name, exact: true }).click();
export const type = (page: Page, label: string, text: string) => maker(page).locator('input, textarea').and(page.getByLabel(label, { exact: true })).fill(text);
export async function save(page: Page, name: string | RegExp) {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), press(page, name)]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
/** Goes on in the tool, and expects the same drawing there. */
export async function goOn(page: Page, name: string, slug: string) {
  const mine = await stage(page).evaluate((el) => el.querySelector('svg')!.outerHTML);
  await settled(page);
  await page.getByRole('link', { name: 'Go on in the full tool' }).click();
  const theirs = page.getByRole('main').getByRole('img', { name });
  await expect(theirs, slug).toBeVisible();
  await expect.poll(() => theirs.evaluate((el) => el.querySelector('svg')!.outerHTML), { message: slug }).toBe(mine);
}
