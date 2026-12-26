import { expect, test } from '@playwright/test';

const pick = (page: import('@playwright/test').Page, name: string) =>
  page.locator('.style-card', { has: page.locator('.style-name', { hasText: new RegExp(`^${name}$`) }) }).click();

test('undo and redo, by button and by keyboard', async ({ page }) => {
  await page.goto('/tools/gradient');
  const title = page.locator('.bar-title');
  const undo = page.getByRole('button', { name: /^Undo/ });
  const redo = page.getByRole('button', { name: /^Redo/ });
  await expect(undo).toBeDisabled();

  await pick(page, 'Mesh');
  await expect(title).toContainText('Mesh');
  await page.waitForTimeout(500); // separate steps, not one grouped change
  await pick(page, 'Aurora');
  await expect(title).toContainText('Aurora');

  await undo.click();
  await expect(title).toContainText('Mesh');
  await page.locator('body').press('ControlOrMeta+z');
  await expect(title).not.toContainText('Mesh');
  await redo.click();
  await expect(title).toContainText('Mesh');
  await page.locator('body').press('ControlOrMeta+Shift+z');
  await expect(title).toContainText('Aurora');
  await expect(redo).toBeDisabled();
});

test('? opens the keyboard shortcuts, until it is switched off there', async ({ page }) => {
  await page.goto('/tools/gradient');
  await page.locator('.bar-title').waitFor();
  await page.locator('body').press('?');
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' }), byKey = dialog.getByRole('checkbox', { name: 'The ? key opens this list' });
  await expect(dialog).toContainText('Undo');
  // Who dictates to the computer presses keys without meaning to (WCAG 2.1.4).
  await byKey.uncheck();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await page.locator('.bar-title').waitFor();
  await page.locator('body').press('?');
  // Had it opened, it would be there before this one.
  await page.getByRole('button', { name: 'Keyboard shortcuts (?)' }).click();
  await expect(byKey).not.toBeChecked();
  await expect(dialog).toHaveCount(1);
});
