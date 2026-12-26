import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { TOOLS } from '../src/data/tools';

const PATHS = TOOLS.map((t) => t.href).filter((h) => h.startsWith('/tools/'));

test.describe('Windows contrast themes (forced colors)', () => {
  test.use({ contextOptions: { forcedColors: 'active', reducedMotion: 'reduce' } });

  test('every tool shows what is chosen, where a slider stands and the colors people work with', async ({ page }) => {
    test.slow();
    for (const path of PATHS) {
      await page.goto(path);
      await page.locator('#poster').waitFor({ state: 'detached' });
      await page.locator(':is([aria-pressed="true"], input:checked):visible').first().waitFor();
      const faults = await page.evaluate(() => {
        const back = (el: Element) => getComputedStyle(el).backgroundColor, out: string[] = [];
        const name = (el: Element) => (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40);
        for (const on of document.querySelectorAll('[aria-pressed="true"], [aria-current="page"]')) {
          const off = [...document.querySelectorAll('[aria-pressed="false"]')];
          if (off.some((o) => back(o) === back(on))) out.push(`chosen looks like the rest: ${name(on)}`);
        }
        for (const t of document.querySelectorAll('[data-slot="slider-track"]')) if (getComputedStyle(t).outlineStyle !== 'solid') out.push('a slider without a track');
        for (const el of document.querySelectorAll<HTMLElement>('[style*="background"]')) if (getComputedStyle(el).forcedColorAdjust !== 'none') out.push(`a color painted over: ${name(el)}`);
        return out;
      });
      expect(faults, path).toEqual([]);
    }
  });

  test('gradient: menus have an edge, the hue slider its colors, and a chosen size stands out', async ({ page }) => {
    await page.goto('/tools/gradient');
    const ring = page.getByRole('slider', { name: /^Moon white/ }).first();
    await expect(ring).toHaveCSS('background-color', 'rgb(234, 244, 252)');
    await ring.click();
    const menu = page.locator('[data-slot="popover-content"]');
    await expect(menu).toHaveCSS('border-top-width', '1px');
    await expect(menu.locator('[data-slot="slider-track"]').first()).toHaveCSS('background-image', /linear-gradient/);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Export', exact: true }).first().click();
    const sizes = page.getByRole('dialog').locator('label:has(> input[type="radio"])');
    const chosen = await sizes.evaluateAll((all) => {
      const back = (el: Element) => getComputedStyle(el).backgroundColor;
      const on = all.filter((l) => l.querySelector('input')!.checked), off = all.filter((l) => !l.querySelector('input')!.checked);
      return on.length > 0 && on.every((a) => off.every((b) => back(a) !== back(b)));
    });
    expect(chosen).toBe(true);
  });

  test('words on a picture keep their color, and the name of the page is no chosen button', async ({ page }) => {
    await page.goto('/tools/contrast-checker#picture');
    const words = page.getByRole('slider', { name: /Drag or use the arrow keys/ });
    await expect(words).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(words).toHaveCSS('forced-color-adjust', 'none');
    await page.goto('/tools/contrast-checker/wcag-contrast-checker');
    await expect(page.getByText('WCAG contrast', { exact: true }).first()).toHaveCSS('background-color', /, 0\)$/); // nothing behind it
  });
});

for (const theme of ['light', 'dark'] as const) {
  test.describe(`more contrast, ${theme}`, () => {
    test.use({ contextOptions: { contrast: 'more', reducedMotion: 'reduce' } });
    test('text is at least 7 to 1 on every kind of page', async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
      for (const path of ['/', '/privacy', '/whats-new', '/gradients', '/gradients/aurora-gradient', '/for/app-makers', '/tools/gradient', '/tools/screenshot', '/tools/image-palette', '/tools/ui-sounds', '/tools/contrast-checker', '/tools/contrast-checker/wcag-contrast-checker', '/tools/type-scale', '/tools/type-scale/css-clamp-generator', '/tools/css-gradient']) {
        await page.goto(path);
        await page.locator('#poster').waitFor({ state: 'detached' });
        const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast-enhanced']).analyze();
        expect(violations.flatMap((v) => v.nodes.map((n) => n.target.join(' '))), path).toEqual([]);
      }
    });
  });
}

test('dark theme: the parts the browser draws (scrollbars, checkboxes) are dark too, and change with it', async ({ page }) => {
  const scheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
  await page.goto('/tools/logo-grid');
  expect(await scheme()).toBe('light only'); // Chrome is not to darken it by itself (theme.spec.ts).
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect.poll(scheme).toBe('dark');
  await page.goto('/gradients');
  expect(await scheme()).toBe('dark');
});
