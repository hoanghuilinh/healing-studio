import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { drawingOf, svgOf, wordsThatFit, type Drawing, type MeasureText, type Subject } from '../src/tools/type-scale/picture';
import { LIMITS, stepsOf } from '../src/tools/type-scale/scale';
import { DEFAULTS, DRAFT_KEY, type Settings } from '../src/tools/type-scale/settings';
import { axe } from './axe';
import { pageErrors, refusals } from './errors';
import { holdScripts } from './hold';
import { shareSheet, shared } from './share-sheet';

// The picture of a type scale: every size with its name and the person's words, as PNG and SVG.

const GEIST = readFileSync('node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf');
/** A font whose letters are all half as wide as they are tall. */
const measure: MeasureText = (text) => ({ width: Array.from(text).length * 0.5, left: -0.05 });
const subject = (more: Partial<Subject> = {}): Subject => ({ ...DEFAULTS, about: 'Inter', ...more });
/** The sizes on it, without the line at the top and the labels. */
const sized = (d: Drawing) => d.runs.filter((r) => r.font !== 'label');

test('type picture: all sizes grow by the same factor, inside the margins, and no taller than it has to be', () => {
  const wrong: string[] = [];
  let seen = 0;
  for (const from of [LIMITS.ratio[0], 1.2, 1.4, LIMITS.ratio[1]]) for (const to of [LIMITS.ratio[0], 1.25, LIMITS.ratio[1]]) for (const up of [2, 5, 10]) for (const down of [0, 3]) for (const base of LIMITS.base) for (const fluid of [true, false]) {
    const set = subject({ small: { width: 360, base, ratio: from }, large: { width: 1280, base, ratio: to }, up, down, fluid }), d = drawingOf(set, 'light', measure), steps = stepsOf(set), rows = sized(d);
    const check = (ok: boolean, what: string) => { if (!ok) wrong.push(`${what} for ${JSON.stringify([from, to, up, down, base, fluid])}`); };
    check(rows.length === steps.length && d.rules.length === steps.length, 'a row for each size');
    check(rows.every((r, i) => Math.abs(r.size / steps[i].large - rows[0].size / steps[0].large) < 1e-6), 'one factor');
    // From 4:3 to twice as tall as that: where it is not at its tallest, running text can be read.
    check(d.h >= 1200 && d.h <= 2401, `the height, ${d.h}`);
    check(d.h > 2390 || rows[steps.findIndex((x) => x.step === 0)].size > 19.9, 'the size of running text');
    for (const r of d.runs) {
      const wide = (measure(r.text, r.font, 400).width + Array.from(r.text).length * r.spacing) * r.size;
      check(r.x - (r.end ? wide : 0) > 87 && r.x + (r.end ? 0 : wide) < 1513 && r.y < d.h - 60, `the place of “${r.text}”`);
    }
    rows.forEach((r, i) => check(r.y - r.size * 0.75 > d.rules[i].y - 1 && r.y < (d.rules[i + 1]?.y ?? d.h), `the row of ${steps[i].name}`));
    seen++;
  }
  expect(wrong).toEqual([]);
  expect(seen).toBe(288);
});

test('type picture: words are cut where one ends, long ones between letters, and what it is of stands at the top', () => {
  const wide = (text: string) => Array.from(text).length;
  expect(wordsThatFit('Good type goes unnoticed', 24, wide)).toBe('Good type goes unnoticed');
  expect(wordsThatFit('Good type goes unnoticed', 23, wide)).toBe('Good type goes');
  expect(wordsThatFit('  Good   type ', 9, wide)).toBe('Good type');
  expect(wordsThatFit('Good type', 3, wide)).toBe('Goo');
  expect(wordsThatFit('Good', 0, wide)).toBe('G'); // never nothing
  expect(wordsThatFit('e\u0301e\u0301e\u0301', 5, wide)).toBe('e\u0301e\u0301'); // an accent stays with its letter
  expect(wordsThatFit('好的字体不会被注意到', 8, wide)).toBe('好的字体不会被'); // 注意 is one word

  const top = (more: Partial<Subject>) => drawingOf(subject(more), 'light', measure).runs.filter((r) => r.y < 214).map((r) => r.text);
  expect(top({})).toEqual(['16px × 1.15 to 18px × 1.25', 'Inter', 'On screens from 360 to 1280px wide']);
  expect(top({ by: 'container' })[2]).toBe('In boxes from 360 to 1280px wide');
  expect(top({ fluid: false, small: { width: 360, base: 16, ratio: 1.2 } })).toEqual(['16px × 1.2', 'Inter', 'Minor third']);
  expect(top({ fluid: false })).toEqual(['16px × 1.15', 'Inter']); // no name for this one
  expect(sized(drawingOf(subject({ words: '  ' }), 'light', measure)).every((r) => r.text === 'Aa')).toBe(true);
  const says = drawingOf(subject(), 'light', measure).runs.filter((r) => r.font === 'label').map((r) => r.text);
  expect(says).toContain('43 to 86px');
  expect(says).toContain('14px'); // the same on both screens
});

test('type picture: an SVG with any words and names in it is still one, and says the same', async ({ page }) => {
  const words = '<b>Tom & "Jerry"</b> \'quoted\'', fonts = { shown: { text: '', heading: '' }, named: { text: '"A & <B>", serif', heading: 'Inter, sans-serif' }, label: 'Inter' };
  await page.goto('/privacy');
  for (const [text, tone] of [[words, 'light'], ['الخط الجيد', 'dark']] as const) {
    const d = drawingOf(subject({ words: text, up: 2, down: 0 }), tone, measure);
    const read = await page.evaluate((svg) => {
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      return { broken: doc.querySelectorAll('parsererror').length, kinds: [...new Set(Array.from(doc.querySelectorAll('*'), (e) => e.localName))], back: doc.querySelector('rect')!.getAttribute('fill'), runs: Array.from(doc.querySelectorAll('text'), (t) => [t.textContent, t.getAttribute('font-family'), t.getAttribute('direction'), t.getAttribute('text-anchor')]) };
    }, svgOf(d, fonts));
    expect(read.broken).toBe(0);
    expect(read.kinds).toEqual(['svg', 'rect', 'text']);
    expect(read.back).toBe(tone === 'light' ? '#FFFFFF' : '#0A0A0B');
    expect(read.runs.map((r) => r[0])).toEqual(d.runs.map((r) => r.text));
    expect(read.runs.at(-1)).toEqual([d.runs.at(-1)!.text, fonts.named.text, tone === 'light' ? null : 'rtl', null]); // from its own side
    expect(read.runs[1][3]).toBe('end');
  }
});

/* ---------- in the tool ---------- */

const picture = (page: Page) => page.getByRole('img', { name: 'The scale as a picture' });
const choose = async (page: Page) => { await page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'Picture' }).click(); await expect(picture(page)).toBeVisible(); };
/** How large it is, and the colour of a corner and of the darkest or lightest dot in the row of the largest size. */
const look = (page: Page) => picture(page).evaluate((img: HTMLImageElement) => {
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
  const row = g.getImageData(400, 220, 1100, 120).data, corner = g.getImageData(4, 4, 1, 1).data[0];
  let ink = 0;
  for (let i = 0; i < row.length; i += 4) if (Math.abs(row[i] - corner) > 128) ink++;
  return { size: [img.naturalWidth, img.naturalHeight], corner, ink };
});
const save = async (page: Page, name: string | RegExp, within = page.getByRole('main')) => {
  const [file] = await Promise.all([page.waitForEvent('download'), within.getByRole('button', { name }).click()]);
  return { name: file.suggestedFilename(), bytes: readFileSync((await file.path())!) };
};
const PNG = '89504e470d0a1a0a';

test('type picture: it follows the scale, the words and the font, and is saved as PNG and as SVG', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page), main = page.getByRole('main'), banner = page.getByRole('banner');
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/type-scale');
  await choose(page);
  const first = await look(page);
  expect([first.size, first.corner]).toEqual([[1600, 1200], 255]);
  expect(first.ink).toBeGreaterThan(2000);
  const png = await save(page, 'Download', banner), svg = await save(page, 'type-scale.svg');
  expect([png.name, svg.name]).toEqual(['type-scale.png', 'type-scale.svg']);
  expect([png.bytes.subarray(0, 8).toString('hex'), png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)]).toEqual([PNG, 1600, 1200]);
  const drawn = svg.bytes.toString();
  for (const x of stepsOf(DEFAULTS)) expect(drawn).toContain(`>${x.name}</text>`);
  expect(drawn).toContain('font-family="Inter, system-ui, sans-serif"');

  await main.getByRole('group', { name: 'Colors of the picture' }).getByRole('button', { name: 'Dark' }).click();
  await expect.poll(async () => (await look(page)).corner).toBe(10);
  await main.getByRole('textbox', { name: 'Words in the list' }).fill('i');
  await expect.poll(async () => (await look(page)).ink).toBeLessThan(first.ink / 3);

  // A font from a file draws in the picture, and the SVG asks for it by its name.
  await main.getByRole('textbox', { name: 'Words in the list' }).fill('Good type goes unnoticed');
  await expect.poll(async () => (await look(page)).ink).toBeGreaterThan(2000);
  await main.getByRole('group', { name: 'Font of the text' }).getByRole('button', { name: 'My font' }).click();
  await expect(main.getByText('Type the name of a font on this device')).toBeVisible();
  const before = await save(page, 'Download', banner);
  await main.getByLabel('Font files for text').setInputFiles({ name: 'Geist-Regular.ttf', mimeType: 'font/ttf', buffer: GEIST });
  await expect(main.getByText('Shown in the file you opened')).toBeVisible();
  const named = (await save(page, 'type-scale.svg')).bytes.toString();
  expect(named).toContain('font-family="&quot;Geist&quot;, system-ui, sans-serif"');
  expect(named).toContain('>Geist</text>');
  expect((await save(page, 'Download', banner)).bytes.equals(before.bytes)).toBe(false);

  // Large steps would leave small text unreadable: the picture gets taller instead.
  await page.evaluate(() => { location.hash = '#base=16&ratio=1.618'; });
  await expect.poll(async () => (await look(page)).size[1]).toBeGreaterThan(1500);
  expect([errors, refused]).toEqual([[], []]);
});

test('type picture: it can be copied, to paste into a document', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Reading a picture from the clipboard is for Chromium only');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/type-scale');
  await choose(page);
  await page.getByRole('banner').getByRole('button', { name: 'Copy picture' }).click();
  await expect(page.getByText('Picture copied')).toBeVisible();
  expect(await page.evaluate(async () => { const [item] = await navigator.clipboard.read(), bitmap = await createImageBitmap(await item.getType('image/png')); return [bitmap.width, bitmap.height]; })).toEqual([1600, 1200]);
  // The code of the scale is one press away, and the same button copies that.
  await page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'CSS' }).click();
  await page.getByRole('banner').getByRole('button', { name: 'Copy CSS' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('--text-base');
});

test('type picture: pressed before what draws it is there, the button says that it is at it, and saves once', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/type-scale');
  const format = page.getByRole('group', { name: 'Format' }), banner = page.getByRole('banner');
  await expect(format).toBeVisible();
  const go = await holdScripts(page), saved: string[] = [];
  page.on('download', (d) => saved.push(d.suggestedFilename()));
  await format.getByRole('button', { name: 'Picture' }).click();
  await banner.getByRole('button', { name: 'Download' }).click();
  await banner.getByRole('button', { name: 'Drawing' }).click({ force: true });
  await expect(banner.getByRole('button', { name: 'Copy picture' })).toHaveAttribute('aria-disabled', 'true');
  go();
  await expect(page.getByText('Downloaded type-scale.png')).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Download' })).not.toHaveAttribute('aria-disabled');
  expect(saved).toEqual(['type-scale.png']);
});

test('type picture: what draws it did not arrive: that is said, and it works once the network is back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/tools/type-scale');
  const format = page.getByRole('group', { name: 'Format' });
  await expect(format).toBeVisible();
  let away = true;
  await page.route(/\/_next\/static\/.*\.js/, (r) => (away ? r.abort() : r.continue()));
  await format.getByRole('button', { name: 'Picture' }).click();
  await expect(page.getByRole('main').getByText('A part of this tool did not load. Try again, or reload the page.')).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'Download' }).click();
  await expect(page.locator('[data-sonner-toast]')).toContainText('A part of this tool did not load');
  away = false;
  await page.getByRole('group', { name: 'Colors of the picture' }).getByRole('button', { name: 'Dark' }).click();
  await expect(picture(page)).toBeVisible();
  expect((await save(page, 'Download', page.getByRole('banner'))).name).toBe('type-scale.png');
});

test('type picture: on a phone it goes to the share sheet, and nothing sticks out', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await shareSheet(page);
  const long: Settings = { ...DEFAULTS, text: 'own', textName: 'A Name As Long As Names Of Fonts Get On Any Computer At All', words: 'Pneumonoultramicroscopicsilicovolcanoconiosis' };
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [DRAFT_KEY, JSON.stringify(long)]);
  await page.goto('/tools/type-scale');
  await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name: 'Export' }).click();
  await expect(page.getByRole('button', { name: 'Share picture' })).toHaveCount(0); // code is copied, not shared
  await choose(page);
  await page.getByRole('button', { name: 'Share picture' }).filter({ visible: true }).click();
  await expect.poll(async () => (await shared(page)).map((s) => s.map((f) => `${f.name} ${f.type}`))).toEqual([['type-scale.png image/png']]);
  expect((await shared(page))[0][0].size).toBeGreaterThan(5000);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const box = (await picture(page).boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`type picture: no axe violations, ${colorScheme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Checked in one browser');
    await page.emulateMedia({ colorScheme });
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 860 });
      await page.goto('/tools/type-scale');
      if (width < 1024) await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name: 'Export' }).click();
      await choose(page);
      expect((await axe(page)).violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target)}`), `${width}`).toEqual([]);
    }
  });
}
