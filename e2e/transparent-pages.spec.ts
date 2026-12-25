import { expect, test, type Page } from '@playwright/test';
import { CUT_PAGES } from '../src/data/cut-pages';
import { defaultSettings, isSettings } from '../src/tools/transparent-background/settings';
import { startOf, STARTS } from '../src/tools/transparent-background/starts';
import { pageErrors } from './errors';
import { live } from './live';
import { give } from './paste';
import { chip, drawn, HREF, pixels, ready, save, stage } from './transparent';

/** The yellow button of a page, with the file input in it. */
const choose = (page: Page) => page.getByRole('main').getByLabel('Choose picture', { exact: true });
/** In the tool: what it was opened with, and that it has the picture. */
async function arrived(page: Page, slug: string, name: string) {
  await expect(page).toHaveURL(new RegExp(`${HREF}\\?template=${slug}$`));
  await expect(page.getByText(`${name}, `)).toBeAttached();
  await ready(page);
}
/** What somebody has set in the tool before. */
async function had(page: Page, look: object) {
  await page.goto('/robots.txt');
  const now = defaultSettings();
  await page.evaluate((s) => localStorage.setItem('gs-transparent-background-draft-v1', s), JSON.stringify({ ...now, look: { ...now.look, ...look } }));
}
// A red ring that touches no edge.
const RING = "g.strokeStyle='#B4232E';g.lineWidth=26;g.beginPath();g.arc(150,100,60,0,7);g.stroke()";

test('what the pages open the tool with is something it accepts', () => {
  expect(Object.keys(STARTS).sort()).toEqual(CUT_PAGES.map((p) => p.slug).sort());
  const s = defaultSettings();
  for (const [slug, { look }] of Object.entries(STARTS)) expect(isSettings({ ...s, look: { ...s.look, ...look } }), slug).toBe(true);
  for (const none of ['', '?template=', '?template=toString', '?template=__proto__', '?from=white-logo']) expect(startOf(none), none).toBeNull();
});

test('a logo chosen on a page is in the tool at once, without its white, whatever was set before', async ({ page }) => {
  const errors = pageErrors(page);
  await had(page, { color: 'black', room: 10 });
  await page.goto(`${HREF}/remove-white-background`);
  await choose(page).setInputFiles([await drawn(page, 'ring.jpg', 300, 200, RING, { type: 'image/jpeg' })]);
  await arrived(page, 'remove-white-background', 'ring');
  await expect(chip(page, 'Color of the logo or the ink', 'As it is')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Room around it', '10%'), 'the rest stays as it was').toHaveAttribute('aria-pressed', 'true');
  const { name, data } = await save(page), made = await pixels(page, data);
  expect(name).toBe('ring-transparent.png');
  expect([made.at(1, 1)[3], made.at(made.width >> 1, made.height >> 1)[3]]).toEqual([0, 0]);
  // And the way back leads to the page.
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Remove white background from a logo');
  expect(errors).toEqual([]);
});

test('dropped on the page about white logos, a logo opens in white', async ({ page }) => {
  await page.goto(`${HREF}/white-logo`);
  const file = await drawn(page, 'ring.png', 300, 200, RING);
  await give(page, 'dragenter', [file]);
  await expect(page.getByText('Drop it to make it white')).toBeVisible();
  await give(page, 'drop', [file]);
  await arrived(page, 'white-logo', 'ring');
  await expect(chip(page, 'Color of the logo or the ink', 'White')).toHaveAttribute('aria-pressed', 'true');
  const made = await pixels(page, (await save(page)).data);
  expect(made.at(made.width >> 1, 10)).toEqual([255, 255, 255, 255]);
  expect(made.at(made.width >> 1, made.height >> 1)[3]).toBe(0);
});

test('what comes from the page about signatures is ink, also when it could be a logo', async ({ page }) => {
  await page.goto(`${HREF}/transparent-signature`);
  await choose(page).setInputFiles([await drawn(page, 'ring.png', 300, 200, RING)]);
  await arrived(page, 'transparent-signature', 'ring');
  await expect(chip(page, 'What it is', 'Signature or ink on paper')).toHaveAttribute('aria-pressed', 'true');
  // The next one that somebody brings in the tool is looked at anew.
  await give(page, 'drop', [await drawn(page, 'second.png', 300, 200, RING)]);
  await expect(page.getByText('second, ')).toBeAttached(); await ready(page);
  await expect(chip(page, 'What it is', 'Logo or drawing')).toHaveAttribute('aria-pressed', 'true');
});

test('without a picture there is a sample that fits, and the tool can be opened again for something else', async ({ page }) => {
  await page.goto(`${HREF}?template=transparent-signature`); await live(page, stage); await ready(page);
  await expect(chip(page, 'Samples', 'Signature')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'What it is', 'Signature or ink on paper')).toHaveAttribute('aria-pressed', 'true');
  await page.goto(`${HREF}?template=white-logo`); await live(page, stage); await ready(page);
  await expect(chip(page, 'Samples', 'Logo')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Color of the logo or the ink', 'White')).toHaveAttribute('aria-pressed', 'true');
});

test('white or black: the page says which of them reads better on a color', async ({ page }) => {
  await page.goto(`${HREF}/white-logo`);
  const part = page.locator('section', { has: page.getByRole('heading', { name: 'White or black?' }) }), hex = part.getByRole('textbox', { name: 'Color behind the logo, in any format' });
  await expect(part.getByText('Here black reads better.')).toBeVisible();
  await part.getByRole('button', { name: 'Fir green' }).click();
  await expect(hex).toHaveValue('#1F6F5C');
  await expect(part.getByText('Here white reads better.')).toBeVisible();
  await hex.fill('#ffffff');
  await expect(part.getByText('Here black reads better.')).toBeVisible();
  await expect(part.getByText('Its contrast is 21.0 to 1, that of white 1.0 to 1.')).toBeVisible();
});
