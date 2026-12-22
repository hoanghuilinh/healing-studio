import { expect, test } from '@playwright/test';

test('without WebGL: the tools that need it say so, the others work', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof real;
  });
  const errors: string[] = [];
  // WebKit reports a page prefetched by Next as an error when the test moves on before it has come.
  page.on('pageerror', (e) => { if (!/_rsc=.* due to access control checks/.test(e.message)) errors.push(`${page.url()}: ${e.message}`); });
  for (const [tool, name] of [['showcase-video', 'Showcase video'], ['logo-intro', 'Logo intro'], ['mockup', 'Mockup studio']]) {
    await page.goto(`/tools/${tool}`);
    await expect(page.getByRole('alert').filter({ hasText: 'needs WebGL' }), tool).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  }
  await page.goto('/tools/gradient');
  await expect(page.getByText(/could not start WebGL/)).toBeVisible();
  for (const tool of ['image-effects', 'pattern', 'image-palette']) {
    await page.goto(`/tools/${tool}`);
    await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  }
  expect(errors).toEqual([]);
});
