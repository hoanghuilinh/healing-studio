import { axe } from './axe';
import { expect, test } from '@playwright/test';

const PAGES = ['', '#gallery', '#palettes'];

for (const theme of ['light', 'dark'] as const) {
  for (const width of [1280, 375]) {
    test(`axe: no violations, ${theme}, ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
      for (const hash of PAGES) {
        await page.goto(`/tools/gradient${hash}`);
        await page.reload();
        await page.locator('nav').first().waitFor(); // the studio renders in the browser only
        if (hash === '#gallery') await expect(page.locator('.g-card img')).toHaveCount(24, { timeout: 30_000 });
        const { violations } = await axe(page);
        const summary = violations.map((v) => `${hash || '#studio'} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
        expect(summary).toEqual([]);
      }

      // Saved drawer (with one item) and the What's new popover.
      await page.goto('/tools/gradient');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      // Let the "Saved" toast finish fading in, or axe measures it half transparent.
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: /^Saved/ }).click();
      await expect(page.getByRole('dialog', { name: 'Saved' })).toBeVisible();
      let { violations } = await axe(page);
      expect(violations.map((v) => `saved ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
      await page.keyboard.press('Escape');
      // Wait for the Saved toast to go, or axe measures it while it fades out.
      await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 10_000 });
      await page.getByRole('button', { name: /^What's new/ }).click();
      await expect(page.getByRole('heading', { name: "What's new" })).toBeVisible();
      ({ violations } = await axe(page));
      expect(violations.map((v) => `news ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    });
  }
}

// On phones the Studio shows one panel at a time; each must pass on its own.
for (const theme of ['light', 'dark'] as const) {
  test(`phone panels: switch and no axe violations, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.goto('/tools/gradient');
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Colours', 'Adjust', 'Style']) {
      await panels.getByRole('button', { name }).click();
      await expect(panels.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
      if (name !== 'Style') await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
      const { violations } = await axe(page);
      expect(violations.map((v) => `${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`a tool that stopped: no axe violations, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => {
      localStorage.setItem('gs-theme', t);
      window.matchMedia = () => { throw new Error('Made to fail'); };
    }, theme);
    await page.goto('/tools/easing');
    await expect(page.getByRole('heading', { name: 'This tool stopped working' })).toBeVisible();
    const { violations } = await axe(page);
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`404 page: links home, no axe violations, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 375, height: 800 });
    const res = await page.goto('/this-page-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('link', { name: 'Back to the studio' })).toHaveAttribute('href', '/');
    const { violations } = await axe(page);
    expect(violations.map((v) => v.id)).toEqual([]);
  });
}
