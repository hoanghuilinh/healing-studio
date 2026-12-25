import { expect, test } from '@playwright/test';
import { pageErrors } from './errors';
import { settled } from './settled';

const whole = {
  style: 'waves', colours: [{ hex: '#112233', x: 0.2, y: 0.2, stop: 0 }, { hex: '#AABBCC', x: 0.8, y: 0.8, stop: 1 }],
  params: { waves: [0.1, 0.2, 0.3, 0.4] }, grain: 0.15, motion: false, speed: 0.35, seed: 0.37, paletteName: 'Custom', center: { x: 0.5, y: 0.5 },
};
const broken = [{ params: null }, { params: undefined }, { params: { waves: 'x' } }, { paletteName: undefined }, { paletteName: 5 }, { center: null }, { grain: 'x', speed: null, seed: null }, { colours: whole.colours.map(({ hex }) => ({ hex })) }];
const colours = "(JSON.parse(localStorage.getItem('gs-draft-v1')) ?? { colours: [] }).colours.map((c) => c.hex)";

test('gradient: a design with a broken part opens with the rest of it, from the draft and from a link', async ({ page }) => {
  const errors = pageErrors(page);
  for (const part of broken) {
    const design = JSON.stringify({ ...whole, ...part });
    await settled(page);
    await page.goto('/gradients');
    await page.evaluate((d) => localStorage.setItem('gs-draft-v1', d), design);
    await page.goto('/tools/gradient');
    await expect(page.getByRole('button', { name: /^Saved/ }).first(), design).toBeVisible();
    expect(await page.evaluate(colours), design).toEqual(['#112233', '#AABBCC']);
    await page.evaluate(() => localStorage.clear());
    await settled(page);
    await page.goto('/gradients');
    await page.goto(`/tools/gradient#d=${Buffer.from(design).toString('base64url')}`);
    await expect.poll(() => page.evaluate(colours), { message: design }).toEqual(['#112233', '#AABBCC']);
  }
  expect(errors).toEqual([]);
});

test('showcase: a size that is no size starts afresh', async ({ page }) => {
  await page.goto('/tools/showcase-video');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('gs-showcase-draft-v1'))).toBeTruthy();
  await page.goto('/gradients');
  await page.evaluate(() => { const k = 'gs-showcase-draft-v1'; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), size: 'constructor' })); });
  await page.goto('/tools/showcase-video');
  await expect(page.getByRole('button', { name: 'Export video' }).first()).toBeVisible();
});
