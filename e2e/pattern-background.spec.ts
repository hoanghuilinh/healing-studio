import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

const toolReady = (page: Page) => page.getByRole('group', { name: 'Panels', includeHidden: true }).waitFor({ state: 'attached' });
const MINE = { id: 'checks', ink: '#FF0000', ground: '#00FF00', clear: true, size: 56, weight: 1, seed: 1 };

for (const tool of ['app-icon', 'wallpaper']) {
  test(`pattern backgrounds: ${tool} draws one's own pattern, keeps it, and passes axe`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript((p) => localStorage.setItem('gs-pattern-draft-v1', JSON.stringify(p)), MINE);
    await page.goto(`/tools/${tool}`);
    await toolReady(page);
    await page.getByRole('group', { name: 'Kind of background' }).getByRole('button', { name: 'Patterns' }).click();
    await page.getByRole('button', { name: 'Your pattern' }).click();
    // Both colours of the pattern are in the picture, and neither covers it alone.
    const both = () => page.evaluate(() => [...document.querySelectorAll('canvas')].some((c) => {
      const d = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data;
      if (!d) return false;
      let red = 0, green = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] < 60) red++; if (d[i + 1] > 200 && d[i] < 60) green++; }
      return red > d.length / 40 && green > d.length / 40;
    }));
    await expect.poll(both).toBe(true);
    if (tool === 'wallpaper') await expect(page.getByRole('slider', { name: 'Moment' })).toHaveCount(0);
    expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: /Download/ }).click()]);
    expect(file.suggestedFilename()).toMatch(/\.zip$/);
    await page.reload();
    await toolReady(page);
    await expect(page.getByRole('button', { name: 'Your pattern' })).toHaveAttribute('aria-pressed', 'true');
  });
}

for (const [tool, canvas] of [['screenshot', 'Preview, '], ['mockup', 'Mockup preview']]) {
  test(`pattern backgrounds: ${tool} draws one's own pattern, keeps it, and passes axe`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript((p) => { if (!localStorage.getItem('gs-pattern-draft-v1')) localStorage.setItem('gs-pattern-draft-v1', JSON.stringify(p)); }, MINE);
    await page.goto(`/tools/${tool}`);
    await toolReady(page);
    const kinds = page.getByRole('group', { name: 'Kind of background' });
    await kinds.getByRole('button', { name: 'Patterns' }).click();
    await page.getByRole('button', { name: 'Your pattern' }).click();
    // The top edge of the picture is all background: only the two colours, both there.
    const edge = () => page.evaluate((label) => {
      const c = document.querySelector(`canvas[aria-label^="${label}"]`) as HTMLCanvasElement;
      const d = c.getContext('2d')!.getImageData(0, 4, c.width, 1).data;
      let red = 0, green = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] < 60) red++; if (d[i + 1] > 200 && d[i] < 60) green++; }
      return red > c.width * 0.3 && green > c.width * 0.3;
    }, canvas);
    await expect.poll(edge).toBe(true);
    expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
    await page.reload();
    await toolReady(page);
    await expect(page.getByRole('button', { name: 'Your pattern' })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(edge).toBe(true);
  });
}

test('pattern backgrounds: each one is a picture of itself, also the textures, which are drawn once the list is open', async ({ page }) => {
  await page.goto('/tools/screenshot');
  await toolReady(page);
  const kinds = page.getByRole('group', { name: 'Kind of background' }), thumbs = page.locator('ul button[aria-pressed] > span[aria-hidden]');
  const empty = () => thumbs.evaluateAll((all) => [all.length, all.filter((t) => !getComputedStyle(t).backgroundImage.startsWith('url(')).length]);
  await kinds.getByRole('button', { name: 'Patterns' }).click();
  await expect.poll(empty).toEqual([16, 0]);
  await kinds.getByRole('button', { name: 'Gradients' }).click();
  await kinds.getByRole('button', { name: 'Patterns' }).click();
  expect(await empty(), 'opened again').toEqual([16, 0]);
});
