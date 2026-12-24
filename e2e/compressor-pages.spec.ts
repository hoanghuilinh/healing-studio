import { expect, test, type Page } from '@playwright/test';
import { KB_BY_WIDTH, WIDTH_BY_KB } from '../src/data/compressor-measured';
import { COMPRESSOR_PAGES } from '../src/data/compressor-pages';
import { aboutOf } from '../src/tools/image-compressor/about';
import { isSettings } from '../src/tools/image-compressor/settings';
import { startOf, STARTS } from '../src/tools/image-compressor/starts';
import { axe } from './axe';
import { canvas, chips, give, hidden, list, pictures, ready, save, says, starts, TOLD, told } from './compressor';
import { pageErrors } from './errors';
import { holdScripts } from './hold';
import { live } from './live';

const TOOL = '/tools/image-compressor';
/** The yellow button of a page, with the file input in it. */
const choose = (page: Page) => page.getByRole('main').getByLabel('Choose pictures', { exact: true });
/** In the tool: what it was opened with, and that it has the pictures. */
async function arrived(page: Page, slug: string, many = 1, more = '') {
  await expect(page).toHaveURL(new RegExp(`${TOOL}\\?template=${slug}${more}$`));
  await expect(list(page)).toHaveCount(many);
  await ready(page);
}
const pressed = (page: Page, group: string) => chips(page, group).getByRole('button', { pressed: true });

test('what the pages open the tool with is something it accepts, and numbers in an address are looked at', () => {
  expect(Object.keys(STARTS).sort()).toEqual(COMPRESSOR_PAGES.map((p) => p.slug).sort());
  for (const [slug, { set }] of Object.entries(STARTS)) expect(isSettings(set), slug).toBe(true);
  expect(startOf('?template=compress-image-to-100kb&most=50')?.set).toMatchObject({ how: 'size', most: 50 });
  expect(startOf('?template=optimize-images-for-web&side=800')?.set).toMatchObject({ as: 'best', side: 800 });
  for (const bad of ['most=0', 'most=-5', 'most=1e9', 'most=x', 'side=3', 'side=99999', 'side=']) expect(startOf(`?template=compress-image-to-100kb&${bad}`), bad).toEqual(STARTS['compress-image-to-100kb']);
  for (const none of ['', '?template=', '?template=toString', '?template=__proto__', '?most=50']) expect(startOf(none), none).toBeNull();
  // The tables: more pixels take more bytes, a busy photo more than a calm one.
  KB_BY_WIDTH.forEach((r, i) => { expect(r.simple < r.half && r.half < r.busy).toBe(true); if (i) expect(r.half).toBeGreaterThan(KB_BY_WIDTH[i - 1].half); });
  WIDTH_BY_KB.forEach((r, i) => { expect(r.same.busy < r.same.half && r.less.busy < r.less.half && r.same.half < r.less.half).toBe(true); if (i) expect(r.same.half).toBeGreaterThan(WIDTH_BY_KB[i - 1].same.half); });
});

test('a picture chosen on a page is in the tool at once, and smaller', async ({ page }) => {
  const errors = pageErrors(page);
  await page.goto(`${TOOL}/compress-jpeg`);
  const made = await pictures(page), photo = made('photo.jpg');
  await choose(page).setInputFiles([photo, made('screen.png')]);
  await arrived(page, 'compress-jpeg', 2);
  await expect(pressed(page, 'Quality')).toHaveText('Looks the same');
  await expect(says(page)).toContainText('smaller');
  expect((await save(page, 'Download photo.jpg')).data.length).toBeLessThan(photo.buffer.length);
  // And the way back leads to the page.
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Compress JPEG without visible loss');
  expect(errors).toEqual([]);
});

test('a size picked on the page goes along, and the picture fits', async ({ page }) => {
  await page.goto(`${TOOL}/compress-image-to-100kb`);
  const made = await pictures(page, 1200, 900), main = page.getByRole('main'), size = main.getByRole('group', { name: 'File size' });
  await expect(main.getByText('100 KB: 1,167 × 656 pixels')).toBeVisible();
  await size.getByRole('button', { name: '20 KB' }).click();
  await expect(main.getByText('20 KB: 493 × 277 pixels')).toBeVisible();
  await expect(size.getByRole('button', { pressed: true })).toHaveText('20 KB');
  // Held over the page it says what will happen, and dropped anywhere on it the picture is taken.
  await give(page, 'dragenter', [made('photo.png')]);
  await expect(page.getByText('Drop them to make them fit')).toBeVisible();
  await give(page, 'drop', [made('photo.png', 'form.png')]);
  await arrived(page, 'compress-image-to-100kb', 1, '&most=20');
  await expect(pressed(page, 'Quality')).toHaveText('Up to a file size');
  await expect(page.getByRole('spinbutton', { name: 'Each at most' })).toHaveValue('20');
  const { data } = await save(page);
  expect(data.length).toBeLessThanOrEqual(20_000);
  expect(data.length).toBeGreaterThan(8000);
});

test('a photo pasted on the page tells what it says, and says none of it any more', async ({ page }) => {
  await page.goto(`${TOOL}/remove-exif-data`);
  const made = await pictures(page), photo = told(made('photo.jpg'), 6);
  await live(page, 'main input[type=file]');
  await give(page, 'paste', [photo]);
  await arrived(page, 'remove-exif-data');
  await expect(pressed(page, 'Quality')).toHaveText('Lossless');
  for (const { text } of TOLD) await expect(hidden(page)).toContainText(text);
  const { data } = await save(page);
  expect(starts(data)).toBe('jpg');
  expect(aboutOf(data)).toEqual({ facts: [], moves: false, turn: 6 });
});

test('pictures for a website: the pixels for their place, the HTML for it, and the tool set to them', async ({ page }) => {
  await page.goto(`${TOOL}/optimize-images-for-web`);
  const made = await pictures(page, 1200, 800), main = page.getByRole('main'), code = main.getByRole('region', { name: 'HTML and CSS code' }), wide = main.getByRole('slider', { name: 'How wide it is shown' });
  await expect(code).toContainText('width="1400" height="933"');
  await expect(code).toContainText('loading="lazy"');
  await wide.fill('300');
  await main.getByRole('group', { name: 'Its shape' }).getByRole('button', { name: '4:3' }).click();
  await main.getByRole('checkbox', { name: /^It is seen first/ }).check();
  await expect(code).toContainText('width="600" height="450"');
  await expect(code).toContainText('fetchpriority="high"');
  await expect(code).toContainText('max-width: 300px');
  await expect(code).not.toContainText('lazy');
  await main.getByRole('group', { name: 'Language of the code' }).getByRole('button', { name: 'Tailwind' }).click();
  await expect(main.getByRole('region', { name: 'Tailwind code' })).toContainText('class="h-auto w-full max-w-[300px]"');
  // Upright, the longest side is the height.
  await main.getByRole('group', { name: 'Its shape' }).getByRole('button', { name: 'Upright' }).click();
  await main.getByLabel('Choose pictures for 900 px').setInputFiles([made('photo.jpg')]);
  await arrived(page, 'optimize-images-for-web', 1, '&side=900');
  await expect(pressed(page, 'Save as')).toHaveText('Best');
  await expect(canvas(page)).toContainText('900×600');
});

test('whoever chooses a picture before the script of the page is there loses nothing', async ({ page }) => {
  await page.goto('/robots.txt');
  const made = await pictures(page), go = await holdScripts(page);
  await page.goto(`${TOOL}/compress-png`, { waitUntil: 'commit' });
  await choose(page).setInputFiles([made('screen.png')]);
  await expect(page.getByRole('contentinfo')).toBeAttached();
  await expect(page).toHaveURL(new RegExp(`${TOOL}/compress-png$`));
  go();
  await arrived(page, 'compress-png');
});

test('a tool that is still there from before begins anew, as the page asks, and keeps its pictures', async ({ page }) => {
  await page.goto(TOOL);
  const made = await pictures(page);
  await page.locator('input[type=file]').setInputFiles([made('photo.jpg', 'before.jpg')]);
  await chips(page, 'Quality').getByRole('button', { name: 'Smallest' }).click();
  await ready(page);
  // From the tool to one of its pages, without loading the site anew.
  await page.locator(`a[href="${TOOL}/remove-exif-data"]`).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Remove EXIF data from photos');
  await choose(page).setInputFiles([made('photo.jpg', 'after.jpg')]);
  await arrived(page, 'remove-exif-data', 2);
  await expect(pressed(page, 'Quality')).toHaveText('Lossless');
  await expect(list(page).filter({ hasText: 'after.jpg' }).getByRole('button').first()).toHaveAttribute('aria-pressed', 'true');
});

test('the edge between before and after is pulled with the mouse and with the keys', async ({ page }) => {
  await page.goto(`${TOOL}/compress-jpeg`);
  const edge = page.getByRole('slider', { name: /^The edge between/ }), left = page.getByRole('img', { name: /before: 233 KB$/ }).locator('..');
  await live(page, 'main input[type=range]');
  const box = (await edge.boundingBox())!, cut = () => left.evaluate((e) => getComputedStyle(e).clipPath);
  await expect.poll(cut).toBe('inset(0px 50% 0px 0px)');
  await page.mouse.move(box.x + box.width / 2, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 4, box.y + 60, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Number(/inset\(0px ([\d.]+)%/.exec(await cut())?.[1])).toBeGreaterThan(70);
  await edge.press('End');
  await expect(edge).toHaveAttribute('aria-valuetext', '100 of 100 from the left');
  await edge.press('ArrowLeft');
  await expect.poll(cut).toBe('inset(0px 1% 0px 0px)');
});

test('the pages can be used by everyone, light and dark, and fit a phone', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Axe looks at what the page says, and that is the same everywhere.');
  test.slow();
  const errors = pageErrors(page);
  for (const { slug } of COMPRESSOR_PAGES) for (const colorScheme of ['light', 'dark'] as const) {
    await page.setViewportSize(colorScheme === 'dark' ? { width: 375, height: 760 } : { width: 1280, height: 900 });
    await page.emulateMedia({ colorScheme });
    await page.goto(`${TOOL}/${slug}`);
    expect((await axe(page)).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]), `${slug}, ${colorScheme}`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), slug).toBeLessThanOrEqual(0);
    // Every picture is there.
    expect(await page.locator('main img').evaluateAll(async (all) => Promise.all((all as HTMLImageElement[]).map(async (i) => { i.loading = 'eager'; await i.decode().catch(() => {}); return i.naturalWidth ? '' : i.src; }))).then((list) => list.filter(Boolean)), slug).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 760 } });

  test('the panel that a page is about is the one in sight', async ({ page }) => {
    await page.goto(`${TOOL}/remove-exif-data`);
    const made = await pictures(page);
    await choose(page).setInputFiles([told(made('photo.jpg'))]);
    await expect(page.getByRole('group', { name: 'Panels' }).getByRole('button', { pressed: true })).toHaveText('Hidden');
    await expect(hidden(page)).toContainText(TOLD[0].text, { timeout: 30_000 });
  });
});
