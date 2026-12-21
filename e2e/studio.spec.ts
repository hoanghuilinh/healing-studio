import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('colour picker edits a colour, and undo brings it back', async ({ page }) => {
  await page.goto('/');
  const swatch = page.getByRole('button', { name: /^Edit Lapis/ });
  await swatch.click();
  // The name follows the colour (Lapis becomes "Colour 2"), so find the field by its start.
  const hex = page.getByRole('textbox', { name: /^Hex code of/ });
  await expect(hex).toHaveValue('#1E50A2');
  await hex.fill('#FF0055');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Edit Colour 2, #FF0055' })).toBeVisible();
  await page.waitForTimeout(500);
  await page.locator('body').press('ControlOrMeta+z');
  await expect(page.getByRole('button', { name: /^Edit Lapis/ })).toBeVisible();
});

test('clicking a ring on the canvas opens the picker for that colour', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Lapis: drag to move/ }).click();
  await expect(page.getByRole('textbox', { name: 'Hex code of Lapis' })).toHaveValue('#1E50A2');
});

test('shuffle shows a toast whose Undo puts the rings back', async ({ page }) => {
  await page.goto('/');
  const ring = page.getByRole('button', { name: /^Lapis: drag to move/ });
  const before = await ring.getAttribute('style');
  await page.getByRole('button', { name: 'Shuffle' }).click();
  await expect.poll(() => ring.getAttribute('style')).not.toBe(before);
  await page.locator('[data-sonner-toast]').getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => ring.getAttribute('style')).toBe(before);
});

test('canvas bar: shape, play and speed', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const bar = page.getByRole('toolbar', { name: 'Canvas' });
  await bar.getByRole('button', { name: '1:1' }).click();
  const canvas = page.locator('.stage');
  await expect.poll(async () => {
    const b = await canvas.boundingBox();
    return b ? Math.round(b.width - b.height) : 999;
  }).toBe(0);

  await bar.getByRole('button', { name: 'Play motion' }).click();
  await expect(bar.getByRole('button', { name: 'Pause motion' })).toBeVisible();
  await bar.getByRole('button', { name: /^Speed 1×/ }).click();
  await expect(bar.getByRole('button', { name: /^Speed 2×/ })).toBeVisible();
});

for (const theme of ['light', 'dark'] as const) {
  test(`colour picker and Export dialog: no axe violations, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.goto('/');
    await page.getByRole('button', { name: /^Edit Lapis/ }).click();
    await expect(page.getByRole('textbox', { name: 'Hex code of Lapis' })).toBeVisible();
    let { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `picker ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Export' });
    for (const tab of ['Image', 'Video', 'CSS']) {
      await dialog.getByRole('tab', { name: tab }).click();
      ({ violations } = await new AxeBuilder({ page }).analyze());
      expect(violations.map((v) => `${tab} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}
