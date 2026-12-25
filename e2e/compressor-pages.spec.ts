import { expect, test, type Page } from '@playwright/test';
import { kbAt, KB_BY_WIDTH, WIDTH_BY_KB } from '../src/data/compressor-measured';
import { COMPRESSOR_PAGES } from '../src/data/compressor-pages';
import { aboutOf } from '../src/tools/image-compressor/about';
import { isSettings } from '../src/tools/image-compressor/settings';
import { startOf, STARTS } from '../src/tools/image-compressor/starts';
import { htmlOf, widthsFor } from '../src/tools/image-compressor/widths';
import { axe } from './axe';
import { between, camera, canvas, chips, give, hidden, list, pictures, ready, save, says, starts, TOLD, told } from './compressor';
import { pageErrors } from './errors';
import { BRIGHT, heic, opens } from './heif-file';
import { holdScripts } from './hold';
import { live } from './live';
import { unzip } from './unzip';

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
  for (const shown of [0, 800]) expect(startOf(`?template=responsive-images&shown=${shown}`)?.set).toMatchObject({ as: 'best', shown, widths: widthsFor(shown) });
  for (const bad of ['', '&shown=3', '&shown=1e9', '&shown=x', '&shown=-800']) expect(startOf(`?template=responsive-images${bad}`), bad).toEqual(STARTS['responsive-images']);
  expect(startOf('?template=compress-jpeg&shown=800')).toEqual(STARTS['compress-jpeg']);
  expect(startOf('?template=png-to-jpg&ground=ffc83c')?.set).toMatchObject({ as: 'jpg', ground: '#FFC83C' });
  for (const bad of ['', 'fff', 'gggggg', 'FFC83C0', '%23FFC83C', 'red']) expect(startOf(`?template=png-to-jpg&ground=${bad}`), bad).toEqual(STARTS['png-to-jpg']);
  expect(startOf('?template=jpg-to-png&how=exact')?.set).toMatchObject({ as: 'png', how: 'exact' });
  for (const bad of ['', '&how=', '&how=least', '&how=toString']) expect(startOf(`?template=jpg-to-png${bad}`), bad).toEqual(STARTS['jpg-to-png']);
  for (const none of ['', '?template=', '?template=toString', '?template=__proto__', '?most=50']) expect(startOf(none), none).toBeNull();
  // The tables: more pixels take more bytes, a busy photo more than a calm one.
  KB_BY_WIDTH.forEach((r, i) => { expect(r.simple < r.half && r.half < r.busy).toBe(true); if (i) expect(r.half).toBeGreaterThan(KB_BY_WIDTH[i - 1].half); expect(kbAt(r.width)).toBeCloseTo(r.half, 6); });
  for (let w = 100; w < 4000; w += 50) expect(kbAt(w + 50), `${w}`).toBeGreaterThan(kbAt(w));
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

test('JPG to PNG: what it is for says how it is made, and which tool it goes to', async ({ page }) => {
  const errors = pageErrors(page), main = page.getByRole('main'), purpose = (name: string) => main.getByRole('group', { name: 'What is the PNG for?' }).getByRole('button', { name });
  await page.goto(`${TOOL}/jpg-to-png`);
  const made = await pictures(page), photo = made('photo.jpg');
  await purpose('To go on editing').click();
  await expect(main.getByText('after 24 small changes')).toBeVisible();
  await choose(page).setInputFiles([photo]);
  await arrived(page, 'jpg-to-png', 1, '&how=exact');
  await expect(pressed(page, 'Quality')).toHaveText('Lossless');
  const { name, data } = await save(page);
  expect([name, data.toString('hex', 0, 8)]).toEqual(['photo.png', '89504e470d0a1a0a']);
  // Every pixel is that of the JPG.
  expect(await page.evaluate(async (files) => {
    const [a, b] = await Promise.all(files.map(async ([type, b64]) => {
      const img = new Image(); img.src = `data:${type};base64,${b64}`; await img.decode();
      const g = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight }).getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, img.naturalWidth, img.naturalHeight).data;
    }));
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }, [['image/jpeg', photo.buffer.toString('base64')], ['image/png', data.toString('base64')]])).toBe(true);
  // A logo that is to lose its background goes to the tool for that.
  await page.goto(`${TOOL}/jpg-to-png`);
  await purpose('Without its background').click();
  await main.getByLabel('Choose picture', { exact: true }).setInputFiles([photo]);
  await expect(page).toHaveURL(/\/tools\/transparent-background\?template=remove-white-background$/);
  await expect(page.getByText('photo, ')).toBeAttached();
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
  await give(page, 'paste', [photo]);
  await arrived(page, 'remove-exif-data');
  await expect(pressed(page, 'Quality')).toHaveText('Lossless');
  for (const { text } of TOLD) await expect(hidden(page)).toContainText(text);
  const { data } = await save(page);
  expect(starts(data)).toBe('jpg');
  expect(aboutOf(data)).toEqual({ facts: [], moves: false, turn: 6 });
});

test('a color picked on the page is behind the cup, and then behind the picture that somebody brings', async ({ page }) => {
  const errors = pageErrors(page);
  await page.goto(`${TOOL}/png-to-jpg`);
  const made = await pictures(page), main = page.getByRole('main'), colors = main.getByRole('group', { name: 'What goes behind it' }), field = colors.getByRole('textbox', { name: 'Color behind it, in any format' });
  const ground = () => main.getByRole('slider', { name: /^The edge between the PNG/ }).locator('..').locator('img').first().locator('..').evaluate((e) => getComputedStyle(e).backgroundColor);
  await expect(colors.getByRole('button', { pressed: true })).toHaveText('White');
  await colors.getByRole('button', { name: 'Black' }).click();
  await expect(field).toHaveValue('#000000');
  await expect(main.getByText('JPG, 53 KB')).toBeVisible();
  await expect.poll(ground).toBe('rgb(0, 0, 0)');
  await field.fill('rgb(30 90 72)');
  await expect(colors.getByRole('button', { pressed: true })).toHaveCount(0);
  await expect.poll(ground).toBe('rgb(30, 90, 72)');
  await expect(main.getByText('JPG, about 55 KB')).toBeVisible();
  await choose(page).setInputFiles([made('logo.png')]);
  await arrived(page, 'png-to-jpg', 1, '&ground=1E5A48');
  await expect(pressed(page, 'Save as')).toHaveText('JPG');
  const { name, data } = await save(page);
  expect([name, starts(data)]).toEqual(['logo.jpg', 'jpg']);
  // Within one step of the color, so that nobody sees a box on a page that has the same.
  const corner = await page.evaluate(async (b64) => { const i = new Image(); i.src = `data:image/jpeg;base64,${b64}`; await i.decode(); const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')!; g.drawImage(i, 0, 0); return [...g.getImageData(0, 0, 1, 1).data]; }, data.toString('base64'));
  [30, 90, 72, 255].forEach((v, i) => expect(Math.abs(corner[i] - v), `${corner}`).toBeLessThanOrEqual(1));
  expect(errors).toEqual([]);
});

test('a WebP becomes a JPG or a PNG, also one that only has the name of a JPG, and a link sets the size that a chat asks for', async ({ page }) => {
  const errors = pageErrors(page);
  await page.goto(`${TOOL}/webp-to-jpg`);
  const made = await pictures(page), photo = made('photo.webp');
  expect(starts(photo.buffer)).toBe('webp');
  await choose(page).setInputFiles([photo, { ...made('photo.webp', 'renamed.jpg'), mimeType: 'image/jpeg' }]);
  await arrived(page, 'webp-to-jpg', 2);
  await expect(pressed(page, 'Save as')).toHaveText('JPG');
  const files = unzip((await save(page, 'Download all')).data);
  expect([...files].map(([name, data]) => [name, starts(data)])).toEqual([['photo.jpg', 'jpg'], ['renamed.jpg', 'jpg']]);
  expect((await between(page, photo.buffer, files.get('photo.jpg')!)).mean).toBeLessThan(5);

  await page.goto(`${TOOL}/webp-to-png`);
  await page.getByRole('main').getByRole('row', { name: /^Telegram, sticker/ }).getByRole('link', { name: 'PNG, 512 px' }).click();
  await expect(page).toHaveURL(/\?template=webp-to-png&side=512$/);
  await expect(page.getByRole('spinbutton', { name: 'At most' })).toHaveValue('512');
  await expect(pressed(page, 'Save as')).toHaveText('PNG');
  await page.locator('input[type=file]').setInputFiles([photo]);
  await ready(page);
  const { name, data } = await save(page);
  expect([name, starts(data)]).toEqual(['photo.png', 'png']);
  expect(errors).toEqual([]);
});

test('a .jfif is a .jpg from then on, and not one pixel is another, whatever the system says it is', async ({ page }) => {
  const errors = pageErrors(page);
  await page.goto(`${TOOL}/jfif-to-jpg`);
  const made = await pictures(page), photo = told(made('photo.jpg'), 6, 'DSC_0042.JFIF');
  // Some systems do not know the name, and some websites send a WebP under it.
  await choose(page).setInputFiles([{ ...photo, mimeType: '' }, { ...made('photo.webp', 'shop.jfif'), mimeType: 'image/jpeg' }]);
  await arrived(page, 'jfif-to-jpg', 2);
  await expect(pressed(page, 'Quality')).toHaveText('Lossless');
  await expect(pressed(page, 'What stays in the file')).toHaveText('Date and camera');
  await expect(says(page)).toContainText('Not one pixel has changed.');
  const files = unzip((await save(page, 'Download all')).data), jpg = files.get('DSC_0042.jpg')!;
  expect([...files].map(([name, data]) => [name, starts(data)])).toEqual([['DSC_0042.jpg', 'jpg'], ['shop.jpg', 'jpg']]);
  expect(await between(page, photo.buffer, jpg)).toMatchObject({ same: true, worst: 0 });
  expect(jpg.length).toBeLessThan(photo.buffer.length);
  expect(aboutOf(jpg)).toMatchObject({ turn: 6, facts: [{ kind: 'date' }, { kind: 'camera' }] });
  expect(errors).toEqual([]);
});

test('an AVIF becomes a JPG, also one that only has the name of a JPG', async ({ page }) => {
  await page.goto(`${TOOL}/avif-to-jpg`);
  await choose(page).setInputFiles([{ name: 'lamps.avif', mimeType: 'image/avif', buffer: BRIGHT.buffer }, { name: 'renamed.jpg', mimeType: 'image/jpeg', buffer: BRIGHT.buffer }]);
  await arrived(page, 'avif-to-jpg', 2);
  await expect(pressed(page, 'Save as')).toHaveText('JPG');
  const files = unzip((await save(page, 'Download all')).data);
  expect([...files].map(([name, data]) => [name, starts(data)])).toEqual([['lamps.jpg', 'jpg'], ['renamed.jpg', 'jpg']]);
  expect(Buffer.compare(files.get('lamps.jpg')!, files.get('renamed.jpg')!)).toBe(0);
});

test('photos of an iPhone: the page has tried whether this browser opens them, and they come out as JPG with their day and without their place', async ({ page, browserName }) => {
  const errors = pageErrors(page), says = page.getByRole('main').getByRole('status');
  await page.goto(`${TOOL}/heic-to-jpg`);
  const { yes, no } = await opens(page), phone = says.getByRole('link', { name: 'let your phone hand out JPG' });
  await expect(says).toHaveText(yes === 'hvc1' ? 'Tried just now: this browser opens HEIC photos.' : browserName === 'firefox' ? /^Firefox cannot open HEIC photos yet\. Use Chrome or Safari, or let your phone/ : /^This browser found nothing on this device to open HEIC photos with\. Try another one, or let your phone/);
  if (no) { await phone.click(); await expect(page.getByRole('heading', { name: 'JPG straight from the phone' })).toBeInViewport(); }
  test.skip(!yes, 'This browser has no decoder for either');
  await choose(page).setInputFiles([heic(yes!, 'IMG_2041.HEIC', { exif: camera(6, { all: true }) }), heic(yes!, 'IMG_2042.HEIC')]);
  await arrived(page, 'heic-to-jpg', 2);
  await expect(pressed(page, 'Save as')).toHaveText('JPG');
  await expect(pressed(page, 'What stays in the file')).toHaveText('Date and camera');
  const made = await save(page, 'Download IMG_2041.HEIC');
  expect([made.name, starts(made.data)]).toEqual(['IMG_2041.jpg', 'jpg']);
  expect(aboutOf(made.data).facts.map((f) => f.kind)).toEqual(['date', 'camera']);
  expect(errors).toEqual([]);
});

test('photos of an iPhone in Safari, which opens them by itself, and without a connection, when nothing can be tried', async ({ page }) => {
  const says = page.getByRole('main').getByRole('status');
  await page.route(/turbopack-worker/, (r) => r.abort());
  await page.goto(`${TOOL}/heic-to-jpg`);
  const asked = page.waitForRequest(/turbopack-worker/);
  await page.reload();
  await asked;
  await expect(says).toHaveText('HEIC photos open here in Safari, and in Chrome on most devices.');
  // Now a picture of this kind can simply be shown.
  await page.addInitScript(() => { HTMLImageElement.prototype.decode = async () => {}; });
  await page.reload();
  await expect(says).toHaveText('Tried just now: this browser opens HEIC photos.');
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

test('several widths: which screen takes which file, the HTML for one place on a page, and the tool set to it', async ({ page }) => {
  const errors = pageErrors(page);
  await page.goto(`${TOOL}/responsive-images`);
  const made = await pictures(page, 1000, 750), main = page.getByRole('main'), photo = main.getByRole('img', { name: /^A ladder/ }), wide = main.getByRole('slider', { name: 'How wide it gets' });
  // The page does as it says: a small screen gets the small file, and a large one the other, where the pixels of the small one do not reach.
  await expect(main.getByText('Phone: 92 KB in place of 593')).toBeVisible();
  await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.currentSrc)).toMatch(/photo-ladder\.jpg$/);
  await main.getByRole('button', { name: /^Large screen/ }).click();
  await expect(main.getByText('1,920 px wide: needs 1,920, takes the file with 1,920.')).toBeVisible();
  const sharp = await page.evaluate(() => devicePixelRatio);
  await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.currentSrc)).toMatch(sharp > 1 ? /\/ladder\.jpg$/ : /photo-ladder\.jpg$/);

  const code = main.getByRole('region', { name: 'HTML and CSS code' }), full = main.getByRole('checkbox', { name: /^As wide as the window/ });
  await expect(code).toContainText(htmlOf([830, 1090, 1290, 1600].map((width) => ({ name: `photo-${width}.webp`, width, height: Math.round((width * 2) / 3) })), 800));
  await full.check();
  await expect(code).toContainText('photo-2560.webp 2560w');
  await expect(code).toContainText('sizes="100vw"');
  await expect(wide).toHaveAttribute('aria-valuetext', 'as the window');
  // Pulled again, it has a width of its own.
  await wide.fill('400');
  await expect(full).not.toBeChecked();
  await main.getByRole('checkbox', { name: /^It is seen first/ }).check();
  await expect(code).toContainText('sizes="(min-width: 400px) 400px, 100vw"');
  await expect(code).toContainText('fetchpriority="high"');
  await expect(main.getByRole('listitem').filter({ hasText: 'needs 1,170 pixels, takes 800' })).toHaveText(/^Sharper phone.*56 KB$/);
  await main.getByRole('group', { name: 'Language of the code' }).getByRole('button', { name: 'React' }).click();
  await expect(main.getByRole('region', { name: 'React code' })).toHaveText(/srcSet="[^]*fetchPriority="high"/);

  await main.getByLabel('Choose pictures for these widths').setInputFiles([made('photo.jpg')]);
  await arrived(page, 'responsive-images', 1, '&shown=400');
  await expect(pressed(page, 'Save as')).toHaveText('Best');
  await expect(pressed(page, 'How wide it gets on your page')).toHaveText('400 px');
  await expect(chips(page, 'Width of the file').getByRole('button')).toHaveText([/^400 px/, /^600 px/, /^800 px/]);
  expect([...unzip((await save(page)).data).keys()].map((n) => n.replace(/\.(jpg|webp)$/, ''))).toEqual(['photo-400', 'photo-600', 'photo-800', 'pictures.html']);
  expect(errors).toEqual([]);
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
