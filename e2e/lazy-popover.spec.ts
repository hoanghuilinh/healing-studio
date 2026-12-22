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

test('menus that load late: on a slow connection only the last one opens, and not over your typing', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/glass');
  await page.getByRole('button', { name: 'Save and share' }).waitFor();
  await page.route('**/*.js', async (r) => { await new Promise((ok) => setTimeout(ok, 700)); await r.continue(); });
  const colour = page.getByRole('button', { name: /Light mode colour/ });
  await colour.click();
  await expect(colour).toHaveAttribute('aria-busy', 'true');
  await page.getByRole('button', { name: 'Save and share' }).click();
  await expect(page.getByRole('dialog', { name: 'Save and share' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
});

test('menus that load late: a picker that comes late leaves the text field alone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/color-scale');
  const swatch = page.getByRole('button', { name: /^Change / }).first(), name = page.getByRole('textbox', { name: 'Name of colour 1' });
  await swatch.waitFor();
  await page.route('**/*.js', async (r) => { await new Promise((ok) => setTimeout(ok, 700)); await r.continue(); });
  await swatch.click();
  await name.focus();
  await page.waitForTimeout(1200);
  await page.keyboard.type('Sea');
  await expect(name).toHaveValue('Sea');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
