import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { compile } from 'tailwindcss';
import { axe } from './axe';
import { pageErrors, refusals } from './errors';
import { readNumber } from '../src/components/number-field';
import { TYPE_PAGES } from '../src/data/type-pages';
import { BROWSER_HEADINGS, IOS_SIZES, IOS_STYLES, MATERIAL_STYLES, TAILWIND_BREAKPOINTS, TAILWIND_CONTAINERS, TAILWIND_LEADING, TAILWIND_TEXT, TAILWIND_TRACKING, TAILWIND_WEIGHTS } from '../src/data/type-systems';
import { fontName, isVariable } from '../src/tools/type-scale/font-file';
import { LONG_WORD, adviceOf, clampOf, pxText, rolesOf, sizeAt, sizeCss, stepsOf, type Scale } from '../src/tools/type-scale/scale';
import { DEFAULTS, PRESETS, askedFor, cleanName, familyOf, isSettings, linkFor } from '../src/tools/type-scale/settings';
import { convert, onGrid, say } from '../src/tools/type-scale/units';
import { settled } from './settled';

// The type scale: sizes that hold from phone to large screen, shown at the size they are, in the
// person's own font. Then the pages with small calculators and tables of sizes.

const GEIST = readFileSync('node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf');

test('type scale: every size is the one before times the ratio, and clamp() meets both ends', () => {
  const s: Scale = { ...DEFAULTS, whole: false, small: { width: 360, base: 16, ratio: 1.2 }, large: { width: 1280, base: 18, ratio: 1.25 }, up: 3, down: 1 };
  expect(stepsOf(s).map((x) => [x.name, x.small, x.large])).toEqual([['2xl', 27.648, 35.156], ['xl', 23.04, 28.125], ['lg', 19.2, 22.5], ['base', 16, 18], ['sm', 13.333, 14.4]]);
  expect(stepsOf({ ...s, whole: true }).map((x) => x.small)).toEqual([28, 23, 19, 16, 13]);
  // Worked out by hand: (32 - 20) / (1200 - 400) = 1.5vw, and 20 - 1.5% of 400 = 14px.
  expect(clampOf(20, 32, 400, 1200)).toBe('clamp(1.25rem, 0.875rem + 1.5vw, 2rem)');
  expect(clampOf(20, 32, 400, 1200, 'cqi')).toBe('clamp(1.25rem, 0.875rem + 1.5cqi, 2rem)');
  expect(clampOf(16, 16, 400, 1200)).toBe('1rem');
  expect(clampOf(32, 20, 400, 1200)).toBe('clamp(1.25rem, 2.375rem - 1.5vw, 2rem)'); // smaller on a large screen
  for (const p of PRESETS) for (const x of stepsOf(p.set)) {
    const css = sizeCss(p.set, x);
    for (const width of [320, p.set.small.width, 700, 1024, p.set.large.width, 1920]) {
      const [least, start, slope, most] = (/^clamp\(([\d.]+)rem, ([\d.]+)rem ([+-] [\d.]+)vw, ([\d.]+)rem\)$/.exec(css)?.slice(1) ?? [css.slice(0, -3), css.slice(0, -3), '0', css.slice(0, -3)]).map((v) => Number(v.replace(' ', '')));
      const px = Math.min(most * 16, Math.max(least * 16, start * 16 + (slope * width) / 100));
      expect(Math.abs(px - sizeAt(p.set, x, width)), `${p.id} ${x.name} at ${width}`).toBeLessThan(0.02);
    }
  }
});

test('type scale: headings have a size each where there are enough, and what is wrong is said', () => {
  expect(rolesOf({ up: 7, down: 2 })).toEqual({ display: 7, h1: 5, h2: 3, h3: 2, h4: 1, lead: 1, body: 0, small: -1, caption: -2 });
  for (let up = 2; up <= 10; up++) for (let down = 0; down <= 3; down++) {
    const r = rolesOf({ up, down });
    expect(r.display >= r.h1 && r.h1 >= r.h2 && r.h2 >= r.h3 && r.h3 >= r.h4 && r.h4 > r.body && r.caption >= -down, `${up} ${down}`).toBe(true);
  }
  const wrong = (s: Partial<Scale>, word = 7) => adviceOf({ ...DEFAULTS, ...s }, word).filter((a) => !a.ok).map((a) => a.id);
  for (const p of PRESETS) expect(adviceOf(p.set, 7).filter((a) => !a.ok), p.label).toEqual([]);
  expect(wrong({ small: { width: 360, base: 16, ratio: 1.1 }, large: { width: 1280, base: 20, ratio: 1.4 } })).toContain('zoom');
  expect(wrong({ small: { ...DEFAULTS.small, base: 15 } })).toContain('field');
  expect(wrong({ small: { ...DEFAULTS.small, ratio: 1.3 }, down: 3 })).toEqual(expect.arrayContaining(['tiny', 'word']));
  expect(wrong({ small: { ...DEFAULTS.small, ratio: 1.05 } })).toContain('near');
  // Exactly two and a half times is still fine: zoomed to 500%, 2.5 times as large is twice.
  const by = (large: number) => adviceOf({ ...DEFAULTS, whole: false, up: 2, down: 0, small: { width: 360, base: 16, ratio: 1.1 }, large: { width: 1280, base: large, ratio: 1.1 } }, 5).find((a) => a.id === 'zoom')!.ok;
  expect([by(27.99), by(28)]).toEqual([true, true]);
  expect(adviceOf({ ...DEFAULTS, small: { width: 360, base: 12, ratio: 1.2 }, large: { width: 1280, base: 28, ratio: 1.3 }, whole: false }, 5).find((a) => a.id === 'zoom')!.ok).toBe(false);
  expect(LONG_WORD.length).toBeGreaterThan(12);
});

test('type scale: links, names and what is stored are checked before use', () => {
  expect(isSettings(DEFAULTS)).toBe(true);
  for (const p of PRESETS) { expect(isSettings({ ...DEFAULTS, ...p.set }), p.id).toBe(true); expect(askedFor(`#start=${p.id}`)).toEqual(p.set); }
  for (const bad of [null, 3, {}, { ...DEFAULTS, up: 2.5 }, { ...DEFAULTS, up: 90 }, { ...DEFAULTS, small: { ...DEFAULTS.small, base: '16' } }, { ...DEFAULTS, view: 'x' }, { ...DEFAULTS, words: 'x'.repeat(200) }, { ...DEFAULTS, tracking: NaN }]) expect(isSettings(bad)).toBe(false);
  const asked = askedFor(linkFor({ base: 16, ratio: 1.618 }, { up: 4, down: 1 }))!;
  expect([asked.small.base, asked.small.ratio, asked.fluid, asked.up, asked.down]).toEqual([16, 1.618, false, 4, 1]);
  expect(isSettings({ ...DEFAULTS, ...askedFor(linkFor({ base: 17, ratio: 1.2 }, { to: { base: 20, ratio: 1.3 } }))! })).toBe(true);
  expect(isSettings({ ...DEFAULTS, ...askedFor('#base=9999&ratio=-4&up=1e9&down=x')! })).toBe(true); // nonsense falls back
  for (const none of ['', '#', '#s=abc', '#base=16']) expect(askedFor(none)).toBeNull();
  // A name cannot get out of its quotes.
  expect(cleanName(' My"; } body { color: red ')).toBe('My body color: red');
  expect(cleanName('My\u0002 Own\u0007\u000bSans')).toBe('My Own Sans');
  expect(familyOf({ ...DEFAULTS, text: 'own', textName: 'Söhne' }, 'text')).toBe('"Söhne", system-ui, sans-serif');
  for (const [file, name] of [['GeneralSans-SemiboldItalic.woff2', 'General Sans'], ['Inter-VariableFont_opsz,wght.ttf', 'Inter'], ['Inter[opsz,wght].ttf', 'Inter'], ['SF-Pro-Display-Regular.otf', 'SF Pro Display'], ['PlusJakartaSans-Bold.ttf', 'Plus Jakarta Sans'], ['roboto-v30-latin-700.woff2', 'roboto'], ['Bold.ttf', 'Bold']]) expect(fontName(file), file).toBe(name);
  expect(isVariable(new ArrayBuffer(3))).toBe(false);
});

test('type scale: a file that holds every weight is known, packed or not', async ({ page }) => {
  const bytes = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  expect(isVariable(bytes(GEIST))).toBe(false);
  await page.goto('/');
  // The site's own Inter: WOFF2, with an axis for weight.
  const url = await page.evaluate(() => document.fonts.ready.then(() => performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.endsWith('.woff2'))));
  expect(isVariable(bytes(await (await page.request.get(url!)).body()))).toBe(true);
});

/* ---------- the tool ---------- */

const list = (page: Page) => page.getByRole('list', { name: 'Every size' }).getByRole('listitem').locator('p');
/** Size, line height and letter spacing of each, in px. Browsers keep lengths in steps, Chromium of 1/64 px and Firefox of 1/60, so two ways to one line height end up a few steps apart. */
const measured = (all: Locator) => all.evaluateAll((els) => els.map((el) => { const s = getComputedStyle(el); return [s.fontSize, s.lineHeight, s.letterSpacing].map((v) => Number.parseFloat(v) || 0); }));
const same = (a: number[][], b: number[][], what: string) => {
  expect(a.length, what).toBe(b.length);
  a.forEach((row, i) => row.forEach((v, k) => expect(Math.abs(v - b[i][k]), `${what}, line ${i}: ${v} and ${b[i][k]}`).toBeLessThan(0.1)));
};
const tailwindOf = async (theme: string, classes: string[]) => (await compile(theme, { loadStylesheet: async () => ({ path: '', base: '', content: readFileSync('node_modules/tailwindcss/index.css', 'utf8') }) })).build(classes);

test('type scale: what is on show is what the CSS and the Tailwind theme give, at any width', async ({ page, context }) => {
  const errors = pageErrors(page), main = page.getByRole('main'), set = PRESETS.find((p) => p.id === 'landing')!.set, steps = stepsOf(set), names = steps.map((x) => x.name);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/type-scale#start=landing');
  await expect(main.getByRole('group', { name: 'Start from' }).getByRole('button', { name: 'Landing page' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/\/tools\/type-scale$/); // the link has done its work
  const file = async (format: string) => { await main.getByRole('group', { name: 'Format' }).getByRole('button', { name: format }).click(); return (await main.getByRole('region', { name: `${format} code` }).textContent())!; };
  const css = await file('CSS'), theme = await file('Tailwind'), tokens = JSON.parse(await file('Tokens')), guide = await file('AI guide');
  const built = await tailwindOf(theme, [...names.map((n) => `text-${n}`), 'text-9xl']);
  expect(built).not.toContain('text-9xl'); // Tailwind's own sizes are gone
  const other = await context.newPage();
  for (const width of [360, 1440, 820]) {
    if (width === 820) {
      await main.getByRole('slider', { name: 'Width of the screen' }).focus();
      await page.keyboard.press('Home');
      for (let i = 0; i < 5; i++) await page.keyboard.press('PageUp');
    } else await main.getByRole('button', { name: width === 360 ? 'Phone' : 'Large', exact: true }).click();
    await expect(main.getByText(`${width} px`, { exact: true })).toBeVisible();
    const shown = await measured(list(page));
    same(shown, steps.map((x) => { const size = sizeAt(set, x, width); return [size, size * x.leading, size * x.tracking]; }), `the list at ${width}`);
    await other.setViewportSize({ width, height: 800 });
    await other.setContent(`<style>${css}</style>${names.map((n) => `<p style="font-size: var(--text-${n}); line-height: var(--leading-${n}); letter-spacing: var(--tracking-${n})">x</p>`).join('')}<h1>x</h1>`);
    same(await measured(other.locator('p')), shown, `CSS at ${width}`);
    const title = await measured(other.locator('h1'));
    await other.setContent(`<style>${built}</style>${names.map((n) => `<p class="text-${n}">x</p>`).join('')}<h1>x</h1>`);
    same(await measured(other.locator('p')), shown, `Tailwind at ${width}`);
    same(await measured(other.locator('h1')), title, `h1 at ${width}`);
    same(title, [shown[steps.findIndex((x) => x.step === rolesOf(set).h1)]], `h1 in the list at ${width}`);
    expect(await other.locator('h1').evaluate((h) => [getComputedStyle(h).fontWeight, getComputedStyle(h).fontFamily])).toEqual(['600', 'Inter, system-ui, sans-serif']);
  }
  for (const x of steps) {
    expect([tokens['font-size'].small[x.name].$value, tokens['font-size'].large[x.name].$value]).toEqual([{ value: x.small, unit: 'px' }, { value: x.large, unit: 'px' }]);
    expect(guide).toContain(`| \`--text-${x.name}\` | ${pxText(x.small)}px | ${pxText(x.large)}px |`);
  }
  for (const [, name] of guide.matchAll(/var\(--([a-z0-9-]+)\)/g)) expect(css, name).toContain(`--${name}: `);

  // The same with the box the text is in, not the screen.
  await main.getByRole('checkbox', { name: 'Follow the box, not the screen' }).click();
  const boxed = await file('CSS');
  await other.setViewportSize({ width: 1440, height: 800 });
  await other.setContent(`<style>${boxed}</style><div class="type-box" style="width: 820px"><p style="font-size: var(--text-xl)">x</p></div>`);
  expect((await measured(other.locator('p')))[0][0]).toBeCloseTo(sizeAt(set, steps.find((x) => x.name === 'xl')!, 820), 1);
  expect(errors).toEqual([]);
});

test('type scale: a font of one’s own, by its name, from its file or dropped on the page', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page), main = page.getByRole('main');
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/type-scale');
  // In the regular weight: how much wider a made-up bold gets is up to the browser.
  const wide = () => list(page).evaluateAll((all) => { const r = document.createRange(); r.selectNodeContents(all.find((p) => getComputedStyle(p).fontWeight === '400')!); return r.getBoundingClientRect().width; });
  const code = main.getByRole('region', { name: 'CSS code' }), name = main.getByRole('textbox', { name: 'Name of the font for text' }), plain = main.getByText('The file you opened has no bold letters');
  await main.getByRole('group', { name: 'Font of the text' }).getByRole('button', { name: 'My font' }).click();
  await expect(main.getByText('Type the name of a font on this device')).toBeVisible();
  await name.fill('No Such Font');
  await expect(main.getByText('This font is not on this device')).toBeVisible();
  await expect(code).toContainText('--font-text: "No Such Font", system-ui, sans-serif;');
  const stand = await wide(), pause = () => page.waitForTimeout(450); // changes closer together than that are one step
  await pause();

  await main.getByLabel('Font files for text').setInputFiles({ name: 'Geist-Regular.ttf', mimeType: 'font/ttf', buffer: GEIST });
  await expect(name).toHaveValue('Geist');
  await expect(main.getByText('Shown in the file you opened')).toBeVisible();
  await expect(code).toContainText('--font-text: "Geist", system-ui, sans-serif;');
  const own = await wide();
  expect(Math.abs(own - stand)).toBeGreaterThan(5);
  // One weight for titles in semibold: the browser thickens the letters, and that is said.
  await expect(plain).toBeVisible();
  await main.getByLabel('Font files for text').setInputFiles({ name: 'Geist-Bold.ttf', mimeType: 'font/ttf', buffer: GEIST });
  await expect(plain).toHaveCount(0);

  await main.getByLabel('Font files for text').setInputFiles({ name: 'Broken.woff2', mimeType: 'font/woff2', buffer: Buffer.from('wOF2, and then nothing') });
  await expect(page.getByText('That font could not be opened')).toBeVisible();
  await main.getByLabel('Font files for text').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await expect(page.getByText('Use a TTF, OTF, WOFF or WOFF2 file')).toBeVisible();
  await expect(name).toHaveValue('Geist'); // the one before is still there
  expect(await wide()).toBeCloseTo(own, 0);
  // A better name typed over it keeps the file, and so does another weight. Undo brings each name back with its own font.
  await name.fill('Geist Sans');
  await expect(code).toContainText('--font-text: "Geist Sans"');
  await expect(main.getByText('Shown in the file you opened')).toBeVisible();
  await main.getByLabel('Font files for text').setInputFiles({ name: 'Geist-Black.ttf', mimeType: 'font/ttf', buffer: GEIST });
  await expect(page.getByText('Geist Sans is open')).toBeVisible();
  await pause();
  await name.fill('No Such Font Either');
  await main.getByLabel('Font files for text').setInputFiles({ name: `${'Long-'.repeat(30)}Name.ttf`, mimeType: 'font/ttf', buffer: GEIST });
  await expect(name).toHaveValue(/^Long Long .{40,50}$/); // no longer than what is kept
  await pause();
  const undo = page.getByRole('banner').getByRole('button', { name: /^Undo/ });
  while (await name.inputValue() !== 'Geist Sans') await undo.click();
  await expect(main.getByText('Shown in the file you opened')).toBeVisible();
  while (await name.inputValue() !== 'No Such Font') await undo.click();
  await expect(main.getByText('This font is not on this device')).toBeVisible();

  // Dropped anywhere, while the headings alone have a font of their own: it is for them.
  await main.getByRole('group', { name: 'Font of the text' }).getByRole('button', { name: 'Serif' }).click();
  await main.getByRole('group', { name: 'Font of the headings' }).getByRole('button', { name: 'My font' }).click();
  await page.evaluate((b64) => {
    const data = new DataTransfer();
    data.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'Dropped-Black.ttf', { type: 'font/ttf' }));
    for (const type of ['dragenter', 'dragover', 'drop']) document.body.dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }));
  }, GEIST.toString('base64'));
  await expect(main.getByRole('textbox', { name: 'Name of the font for headings' })).toHaveValue('Dropped');
  await expect(code).toContainText('--font-text: ui-serif, Georgia, Cambria, "Times New Roman", serif;');
  await expect(code).toContainText('--font-heading: "Dropped", system-ui, sans-serif;');

  // The file is gone with the page, its name is not.
  await page.reload();
  await expect(main.getByRole('textbox', { name: 'Name of the font for headings' })).toHaveValue('Dropped');
  await expect(main.getByText('This font is not on this device')).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }).length)).toBeLessThan(5000);
  expect([errors, refused]).toEqual([[], []]);
});

test('type scale: three pages in the sizes, at the width they are for, and nothing sticks out', async ({ page }) => {
  const main = page.getByRole('main');
  for (const [viewport, own] of [[1280, 'Large'], [375, 'Phone']] as const) {
    await page.setViewportSize({ width: viewport, height: 812 });
    for (const preset of PRESETS) {
      await page.goto('/privacy');
      await page.goto(`/tools/type-scale#start=${preset.id}`);
      const chips = main.getByRole('group', { name: 'Show' });
      for (const [view, title, role] of [['Article', 'Good type goes unnoticed', 'h1'], ['Landing', 'Plan the week in one quiet place', 'display'], ['App', 'Good morning, Sam', 'h2']] as const) {
        await chips.getByRole('button', { name: view }).click();
        for (const end of [own, own === 'Large' ? 'Phone' : 'Large'] as const) {
          await main.getByRole('button', { name: end, exact: true }).click();
          const width = end === 'Phone' ? preset.set.small.width : preset.set.large.width, sheet = main.locator('[data-page]'), what = `${preset.id}, ${view} on ${end} at ${viewport}`;
          await expect(sheet, what).toHaveCSS('width', `${width}px`);
          const x = stepsOf(preset.set).find((s) => s.step === rolesOf(preset.set)[role])!;
          expect((await measured(sheet.getByText(title, { exact: true })))[0][0], what).toBeCloseTo(sizeAt(preset.set, x, width), 1);
          // Nothing in the page is wider than the page, on whatever screen it is shown.
          expect(await sheet.evaluate((d) => { const edge = d.getBoundingClientRect(); return [...d.querySelectorAll('p, span, div')].filter((e) => e.getBoundingClientRect().right > edge.right + 1).map((e) => e.textContent!.slice(0, 30)); }), what).toEqual([]);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport);
    }
  }
});

test('type scale: what to watch follows the settings, a link opens sizes of its own, and undo goes back', async ({ page }) => {
  const main = page.getByRole('main'), check = (title: string) => main.getByRole('listitem').filter({ hasText: title });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/type-scale');
  await expect(check('People can zoom in')).toBeVisible();
  await expect(main.getByText('Look at this:')).toHaveCount(0);
  await page.goto(`/tools/type-scale${linkFor({ base: 15, ratio: 1.1 }, { to: { base: 24, ratio: 1.5 }, up: 6, down: 3 })}`);
  for (const title of ['Zooming in does not help enough', 'An iPhone will zoom in on your fields', 'The smallest text is too small', 'Some sizes look the same']) await expect(check(title), title).toContainText('Look at this:');
  await expect(main.getByRole('slider', { name: 'Ratio' }).last()).toHaveAttribute('aria-valuetext', 'Perfect fifth, 1.5');
  await expect(list(page)).toHaveCount(10);
  await page.getByRole('banner').getByRole('button', { name: /^Undo/ }).click();
  await expect(main.getByRole('group', { name: 'Start from' }).getByRole('button', { name: 'Website' })).toHaveAttribute('aria-pressed', 'true');
  await expect(check('People can zoom in')).toBeVisible();
  await main.getByRole('checkbox', { name: 'Grow with the screen' }).click();
  await expect(main.getByRole('slider', { name: 'Width of the screen' })).toHaveCount(0);
  await expect(main.getByRole('region', { name: 'CSS code' })).not.toContainText('clamp(');
});

for (const theme of ['light', 'dark']) {
  test(`type scale: no axe violations in any view, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [width, height] of [[1280, 860], [375, 760]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/tools/type-scale');
      for (const view of ['Sizes', 'Article', 'Landing', 'App']) {
        await page.getByRole('main').getByRole('group', { name: 'Show' }).getByRole('button', { name: view }).click();
        expect((await axe(page)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${view} at ${width}`).toEqual([]);
      }
    }
  });
}

/* ---------- a page for each question ---------- */

const URLS = TYPE_PAGES.map((p) => `/tools/type-scale/${p.slug}`);

test('type pages: in the sitemap, each with its own title, card and questions', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text(), titles = new Set<string>();
  for (const url of URLS) {
    expect(sitemap).toContain(`${url}</loc>`);
    const res = await request.get(url), html = await res.text();
    expect(res.status()).toBe(200);
    titles.add(html.match(/<title>([^<]+)/)![1]);
    expect(html).toContain('"@type":"FAQPage"');
    expect((await request.get(`/og/type-scale-${url.split('/').pop()}.jpg`)).status(), url).toBe(200);
  }
  expect(titles.size).toBe(URLS.length);
  for (const slug of ['no-such-page', 'x.y']) expect((await request.get(`/tools/type-scale/${slug}`)).status()).toBe(404);
});

test('type pages: the calculators count both ways, by keyboard and with a comma, and go on in the tool', async ({ page, browserName }) => {
  const main = page.getByRole('main'), field = (name: string) => main.getByRole('spinbutton', { name, exact: true }), says = (text: string) => expect(main.locator('output')).toHaveText(text);
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/tools/type-scale/px-to-rem');
  await says('1.5rem');
  await field('Pixels').fill('20');
  await expect(field('REM')).toHaveValue('1.25');
  await field('REM').fill('0,875');
  await expect(field('Pixels')).toHaveValue('14');
  await says('0.875rem');
  await expect(field('REM')).toHaveValue('0,875'); // as it was typed, until one leaves
  await field('Pixels').focus();
  await expect(field('REM')).toHaveValue('0.875');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Shift+ArrowUp');
  await expect(field('Pixels')).toHaveValue('25');
  await field('Text size of the browser').fill('10');
  await says('2.5rem');
  await field('Pixels').fill('99999');
  await says('2.5rem'); // too large: the last one that fits stays
  await field('REM').focus();
  await expect(field('Pixels')).toHaveValue('4000');
  if (browserName === 'chromium') {
    await main.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect(main.getByText('Copied', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('400rem');
  }

  await page.goto('/tools/type-scale/px-to-em');
  await field('Size of the text around it').fill('20');
  await says('0.6em');
  await page.goto('/tools/type-scale/pt-to-px');
  await says('16px');
  await field('Pixels').fill('20');
  await expect(field('Points')).toHaveValue('15');

  await page.goto('/tools/type-scale/css-clamp-generator');
  await says(`font-size: ${clampOf(20, 32, 360, 1280)};`);
  await main.getByRole('button', { name: 'Container' }).click();
  await says(`font-size: ${clampOf(20, 32, 360, 1280, 'cqi')};`);
  await field('Largest').fill('51');
  await expect(main.getByText('Careful')).toBeVisible();
  await field('From a width of').fill('300');
  await expect(main.getByText('has to be larger')).toBeVisible();

  await page.goto('/tools/type-scale/line-height-calculator');
  await says('font-size: 1rem; line-height: 1.5;');
  await field('Size of the text').fill('17');
  await field('Line height').fill('26');
  await says('font-size: 1.0625rem; line-height: 1.6471;'); // 28px, on the grid
  await main.getByRole('checkbox', { name: 'Keep to a grid of 4px' }).click();
  await says('font-size: 1.0625rem; line-height: 1.5294;');
  await page.goto('/tools/type-scale/letter-spacing-calculator');
  await says('letter-spacing: -0.02em;');
  await field('In pixels').fill('−1,2');
  await expect(field('In Figma')).toHaveValue('-2.5');
  await says('letter-spacing: -0.025em;');

  await page.goto('/tools/type-scale/modular-scale');
  await main.getByRole('button', { name: 'Golden ratio, 1.618' }).click();
  await field('Size of the text').fill('17');
  await expect(main.getByRole('list', { name: 'The sizes' }).getByRole('listitem').first()).toContainText('188.5px');
  await main.getByRole('link', { name: 'See it on a page' }).click();
  await expect(main.getByRole('slider', { name: 'Ratio' })).toHaveAttribute('aria-valuetext', 'Golden ratio, 1.618');
  await expect(main.getByRole('slider', { name: 'Text', exact: true })).toHaveAttribute('aria-valuetext', '17 px');
  await expect(list(page)).toHaveCount(8);
  for (const p of TYPE_PAGES) if (p.start) expect(askedFor(p.start), p.slug).not.toBeNull();
});

test('type pages: the tables are those of Tailwind and of the browser', async ({ page }) => {
  const theme = readFileSync('node_modules/tailwindcss/theme.css', 'utf8'), all = (key: RegExp) => [...theme.matchAll(key)].map((m) => [m[1], Number.parseFloat(m[2])]);
  expect(all(/--text-(\w+): ([\d.]+)rem;/g)).toEqual(TAILWIND_TEXT.map(([name, size]) => [name, size]));
  const lines = [...theme.matchAll(/--text-(\w+)--line-height: calc\(([\d.]+) \/ ([\d.]+)\);/g)].map((m) => [m[1], +m[2], +m[3]]);
  for (const [name, size, line] of TAILWIND_TEXT) { const [, top, under] = lines.find(([n]) => n === name) ?? [name, 1, 1]; expect(size * (Number(top) / Number(under)), name).toBeCloseTo(line, 5); }
  expect(lines.length + [...theme.matchAll(/--text-\w+--line-height: 1;/g)].length).toBe(TAILWIND_TEXT.length);
  expect(all(/--leading-(\w+): ([\d.]+);/g)).toEqual(TAILWIND_LEADING.filter(([name]) => name !== 'none'));
  expect(all(/--tracking-(\w+): (-?[\d.]+)em;/g)).toEqual(TAILWIND_TRACKING);
  expect(all(/--font-weight-(\w+): (\d+);/g)).toEqual(TAILWIND_WEIGHTS);
  expect(all(/--breakpoint-(\w+): ([\d.]+)rem;/g)).toEqual(TAILWIND_BREAKPOINTS);
  expect(all(/--container-(\w+): ([\d.]+)rem;/g)).toEqual(TAILWIND_CONTAINERS);
  await page.setContent(`<!doctype html>${BROWSER_HEADINGS.map(([tag]) => `<${tag}>x</${tag}>`).join('<p>x</p>')}`);
  for (const [tag, size, margin] of BROWSER_HEADINGS) {
    const [px, space] = await page.locator(tag).evaluate((h) => [getComputedStyle(h).fontSize, getComputedStyle(h).marginTop].map(Number.parseFloat));
    expect([Math.abs(px - size * 16) < 0.05, Math.abs(space - size * margin * 16) < 0.1], `${tag}: ${px}, ${space}`).toEqual([true, true]);
  }
  // What the page about Tailwind says of its classes.
  const own = (await page.request.get('/tools/type-scale/tailwind-font-sizes').then((r) => r.text())).match(/aria-label="Text sizes in a Tailwind theme"[^>]*>([^<]+)/)![1].replaceAll('&quot;', '"');
  await page.setContent(`<style>${await tailwindOf(own, ['text-lead', 'text-base', 'text-sm/6', 'text-lg/relaxed', 'text-lg/7'])}</style>${['text-lead', 'text-base', 'text-sm/6', 'text-lg/relaxed', 'text-lg/7'].map((c) => `<p class="${c}">x</p>`).join('')}`);
  same(await measured(page.locator('p')), [[22, 22 * 1.45, -0.22], [17, 27.2, 0], [14, 24, 0], [18, 18 * 1.625, 0], [18, 28, 0]], 'classes named on the page');
});

test('type pages: the numbers in the words are the ones the calculators find', () => {
  const words = (slug: string) => JSON.stringify(TYPE_PAGES.find((p) => p.slug === slug));
  for (const [slug, said, found] of [
    ['px-to-rem', '1.5rem', say(convert(24, 'px', 'rem'), 'rem')], ['rem-to-px', '2.5rem is 40px', `2.5rem is ${say(convert(2.5, 'rem', 'px'), 'px')}`], ['rem-to-px', '768px', say(convert(48, 'rem', 'px'), 'px')],
    ['px-to-em', '0.6em', say(convert(12, 'px', 'em', 20), 'em')], ['pt-to-px', '1.3333', String(+convert(1, 'pt', 'px').toFixed(4))], ['pt-to-px', '14.67px', `${convert(11, 'pt', 'px').toFixed(2)}px`],
    ['pt-to-px', '50 pixels', `${(12 * 300) / 72} pixels`], ['golden-ratio-typography', '16, 26, 42, 68', [0, 1, 2, 3].map((n) => Math.round(16 * 1.618 ** n)).join(', ')], ['golden-ratio-typography', '1.272', Math.sqrt(1.618).toFixed(3)],
    ['material-type-scale', 'from 1.09 to 1.38', (() => { const sizes = [...new Set(MATERIAL_STYLES.map((s) => s[1]))].sort((a, b) => b - a), by = sizes.slice(1).map((v, i) => sizes[i] / v); return `from ${Math.min(...by).toFixed(2)} to ${Math.max(...by).toFixed(2)}`; })()],
    ['ios-font-sizes', 'Body is 40pt', `Body is ${IOS_SIZES.find(([s]) => s === 'AX3')![1][IOS_STYLES.findIndex((s) => s.name === 'Body')]}pt`],
  ]) { expect(found).toBe(said); expect(words(slug), slug).toContain(said); }
  // iOS: the first table is a row of the second, and no style goes below the 11pt Apple advises.
  expect(IOS_SIZES.find(([s]) => s === 'Large')![1]).toEqual(IOS_STYLES.map((s) => s.size));
  for (const [setting, sizes] of IOS_SIZES) expect([sizes.length, Math.min(...sizes) >= 11], setting).toEqual([IOS_STYLES.length, true]);
  // How large titles are, on the page about headings.
  const h1 = (id: string) => { const set = PRESETS.find((p) => p.id === id)!.set, x = stepsOf(set).find((s) => s.step === rolesOf(set).h1)!; return [x.small, x.large]; };
  expect(h1('website')[0]).toBe(32);
  for (const id of ['website', 'article']) { expect(h1(id)[1]).toBeGreaterThanOrEqual(40); expect(h1(id)[1]).toBeLessThanOrEqual(60); }
  expect(h1('app')[1]).toBeGreaterThanOrEqual(24);
  expect(h1('app')[1]).toBeLessThanOrEqual(32);
  // Line heights stay on the grid and never go below the text.
  for (let size = 8; size < 100; size++) { const line = onGrid(size * 1.1, size); expect([line % 4, line >= size], String(size)).toEqual([0, true]); }
  for (const [text, value] of [['24', 24], [' 24px', 24], ['1,5', 1.5], ['−1,2', -1.2], ['1.200,5', 1200.5], ['1,200.5', 1200.5], ["1'200", 1200], ['.5', 0.5], ['1.234.567', 1234567], ['', null], ['px', null]] as const) expect(readNumber(text), text).toBe(value);
});

test('type pages: phone width, and no axe violations in both themes', async ({ page, browserName }) => {
  test.setTimeout(150_000);
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 760 });
    for (const url of URLS) {
      await settled(page);
      await page.goto(url);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(width);
    }
  }
  if (browserName !== 'chromium') return;
  for (const theme of ['light', 'dark']) {
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const url of URLS) {
      await page.goto(url);
      expect((await axe(page)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `${url} ${theme}`).toEqual([]);
    }
  }
});
