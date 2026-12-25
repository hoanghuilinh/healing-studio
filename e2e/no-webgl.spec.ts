import { expect, test } from '@playwright/test';
import { pageErrors } from './errors';

test('without WebGL: the tools that need it say so, the others work', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof real;
  });
  const errors = pageErrors(page);
  for (const [tool, name] of [['showcase-video', 'Showcase video'], ['logo-intro', 'Logo intro'], ['mockup', 'Mockup studio']]) {
    await page.goto(`/tools/${tool}`);
    await expect(page.getByRole('alert').filter({ hasText: 'needs WebGL' }), tool).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  }
  await page.goto('/tools/gradient');
  await expect(page.getByText(/^Gradients need WebGL/)).toBeVisible();
  // The styles are still there to look at.
  await expect.poll(() => page.locator('.style-card img').evaluateAll((all) => (all as HTMLImageElement[]).filter((i) => i.naturalWidth > 1).length)).toBeGreaterThan(5);
  await page.goto('/tools/wallpaper');
  await expect(page.locator('[data-sonner-toast]').getByText(/^Gradients need WebGL/)).toBeVisible();
  for (const tool of ['image-effects', 'pattern', 'image-palette']) {
    await page.goto(`/tools/${tool}`);
    await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  }
  expect(errors).toEqual([]);
});
