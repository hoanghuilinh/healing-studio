import { expect, test, type Page } from '@playwright/test';
import { pageErrors } from './errors';

// The browser takes WebGL away: a phone that showed another app, a computer that woke up.
const lose = (page: Page, giveBack: boolean) => page.evaluate((back) => {
  for (const gl of (window as unknown as { contexts: WebGLRenderingContext[] }).contexts.filter((c) => !c.isContextLost())) {
    const ext = gl.getExtension('WEBGL_lose_context')!;
    ext.loseContext();
    if (back) setTimeout(() => ext.restoreContext(), 200);
  }
}, giveBack);
/** Two pictures of the canvas on screen look alike: the mean difference of a small copy, 0 to 255. */
const small = (page: Page, canvas: string) => page.locator(canvas).first().evaluate((c: HTMLCanvasElement) => {
  const s = document.createElement('canvas');
  s.width = s.height = 24;
  const g = s.getContext('2d')!;
  g.drawImage(c, 0, 0, 24, 24);
  return Array.from(g.getImageData(0, 0, 24, 24).data);
});
const apart = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext, list: unknown[] = [];
    (window as unknown as { contexts: unknown[] }).contexts = list;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      const c = (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
      if (/webgl/.test(kind) && c && !list.includes(c)) list.push(c);
      return c;
    } as typeof real;
  });
});

for (const [tool, canvas] of [['gradient', 'canvas[aria-label$="gradient preview"]'], ['showcase-video', 'main canvas'], ['mockup', 'main canvas']]) {
  for (const giveBack of [true, false]) {
    test(`WebGL taken away in ${tool}, ${giveBack ? 'given back' : 'never given back'}: the picture comes back`, async ({ page }) => {
      const errors = pageErrors(page);
      await page.goto(`/tools/${tool}`);
      await expect(page.locator(canvas).first()).toBeVisible();
      await page.waitForTimeout(2500);
      const before = await small(page, canvas);
      await lose(page, giveBack);
      await page.waitForTimeout(100);
      // Something changes while nothing can be drawn.
      const slider = page.locator('input[type=range]').last();
      await slider.focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(giveBack ? 1500 : 3500);
      expect(apart(before, await small(page, canvas))).toBeLessThan(6);
      expect(errors).toEqual([]);
    });
  }
}
