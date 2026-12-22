import { expect, test } from '@playwright/test';

test('menus that load late: open by keyboard, close with Escape, give the focus back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/shadow');
  const button = page.getByRole('button', { name: 'Save and share' });
  await button.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('dialog', { name: 'Save and share' });
  await expect(menu).toBeVisible();
  // Base UI moves the focus one frame after the menu shows.
  await expect.poll(() => menu.evaluate((m) => m.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
  // Again, now that it is loaded: the button opens it and the same button closes it.
  await button.click();
  await expect(menu).toBeVisible();
  await button.click();
  await expect(menu).toBeHidden();
});

test('menus that load late: with no connection the tool stays, says so, and works later', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/shadow');
  await page.getByRole('button', { name: 'Save and share' }).waitFor();
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Save and share' }).click();
  await expect(page.getByText('Check your connection and try again.')).toBeVisible();
  await page.context().setOffline(false);
  await page.getByRole('button', { name: 'Save and share' }).click();
  await expect(page.getByRole('dialog', { name: 'Save and share' })).toBeVisible();
});
