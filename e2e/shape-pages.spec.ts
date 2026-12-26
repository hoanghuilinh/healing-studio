import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { compile } from 'tailwindcss';
import { axe } from './axe';
import { pageErrors, refusals } from './errors';
import { holdScripts } from './hold';
import { live } from './live';
import { settled } from './settled';
import { asUrl, far, shot, type Shot } from './shot';
import { hexToRgb } from '../src/engine/color';
import { DRIP_LOOKS, PICTURE_LOOKS, RADIUS_LOOKS, SLANT, STARTS, TORN_LOOKS, WAVE_LOOKS } from '../src/data/shape-looks';
import { SHAPE_PAGES, shapePageBySlug } from '../src/data/shape-pages';
import { outputOf } from '../src/tools/shape/code';
import type { Format } from '../src/tools/shape/markup';
import { WAYS, radiusCss, radiusOf, radiusTailwind, type RadiusBlob } from '../src/tools/shape/radius';
import { BLOBS, COLOURINGS, type Settings } from '../src/tools/shape/settings';
import { cutAt, slantRule } from '../src/tools/shape/slant';
import { asClass, asUtility } from '../src/lib/css-rule';

// The pages under /tools/shape: each makes one kind of shape right there. What they give is what the tool
// gives, the code they print works as it is printed, and the numbers in their words are so.

const at = (slug: string) => `/tools/shape/${slug}`;
const maker = (page: Page) => page.locator('main .bg-card').first();
const listens = (page: Page) => live(page, '[data-code]');
/** Opens a page and waits until its maker listens: that part comes in a file of its own. */
async function open(page: Page, slug: string) {
  await settled(page);
  await page.goto(at(slug));
  await listens(page);
}
/** On to the tool, with what was made. */
async function goOn(page: Page) {
  await settled(page);
  await page.getByRole('link', { name: 'Go on in the full tool' }).click();
}
const press = (page: Page, name: string) => maker(page).getByRole('button', { name, exact: true }).click();
const slide = (page: Page, name: string, value: number) => maker(page).getByRole('slider', { name, exact: true }).fill(String(value));
const paint = (page: Page, name: string, hex: string) => maker(page).getByLabel(`${name}, in any format`).fill(hex);
const code = (page: Page) => maker(page).locator('[data-code]').innerText();
/** The code in the tool itself, in one of its formats. */
async function theirs(page: Page, format: string) {
  await page.getByRole('group', { name: 'Format', exact: true }).getByRole('button', { name: format, exact: true }).click();
  return page.getByRole('region', { name: / code$/ }).innerText();
}
const rgb = (hex: string) => hexToRgb(hex).map((v) => v * 255);
const like = (a: number[], hex: string, off = 6) => far(a, rgb(hex)) <= off;

test('shape pages: what is made there is what the tool has, once it is opened from there', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  const steps: [slug: string, format: string, make: () => Promise<void>, has: RegExp][] = [
    ['svg-wave-generator', 'SVG', async () => { await press(page, 'Deep'); await slide(page, 'Height', 180); await paint(page, 'Color of the wave', 'rebeccapurple'); }, /viewBox="0 0 1440 180"[\s\S]*#663399/],
    ['section-divider', 'HTML', async () => { await press(page, 'Clouds'); await slide(page, 'Layers', 2); await press(page, 'Turn over'); }, /class="arc-divider"[\s\S]*margin: -1px 0;/],
    ['layered-waves', 'SVG', async () => { await press(page, 'Lagoon'); await slide(page, 'Layers', 4); await maker(page).getByRole('button', { name: /^Share card, / }).click(); }, /viewBox="0 0 1200 630"[\s\S]*#0F3640/],
    ['wave-animation', 'HTML', async () => { await press(page, 'Choppy'); await slide(page, 'One page width', 22); }, /animation: wave-divider 22s linear infinite;/],
    ['torn-paper-edge', 'HTML', async () => { await press(page, 'Rough'); await paint(page, 'Color behind it', '#fdf6e3'); }, /--behind: #FDF6E3;/],
    ['drip-effect', 'SVG', async () => { await press(page, 'Honey'); await slide(page, 'Drips', 7); }, /#F2A20C/],
    ['blob-generator', 'SVG', async () => { await press(page, 'Leaf'); await press(page, 'Outline'); await slide(page, 'Points', 9); }, /stroke-width=/],
    ['blob-image-mask', 'CSS', async () => { await press(page, 'Kidney'); await slide(page, 'Unevenness', 40); }, /object-fit: cover;/],
    ['animated-blob', 'SVG', async () => { await press(page, 'Drop'); await slide(page, 'One round', 20); await press(page, 'One color'); }, /<animate attributeName="d"[^>]*dur="20s"/],
  ];
  for (const [slug, format, make, has] of steps) {
    await open(page, slug);
    await make();
    if (await maker(page).getByRole('button', { name: format, exact: true }).count()) await press(page, format);
    await expect.poll(() => code(page), { message: slug }).toMatch(has);
    const mine = await code(page);
    await goOn(page);
    await expect.poll(() => theirs(page, format), { message: slug }).toBe(mine);
  }
  // A section cut by its own CSS becomes the nearest divider: one edge at the same angle. A blob of border-radius brings its colors.
  await open(page, 'slanted-section');
  await slide(page, 'Angle', 6);
  await paint(page, 'Color of the section', '#0b6e4f');
  await goOn(page);
  await expect.poll(() => theirs(page, 'HTML')).toMatch(/class="slant-divider"[\s\S]*--below: #0B6E4F;[\s\S]*151px/);
  await open(page, 'css-blob');
  await paint(page, 'First color', '#123456');
  await goOn(page);
  await expect.poll(() => theirs(page, 'SVG')).toContain('stop-color="#123456"');
  expect([errors, refused]).toEqual([[], []]);
});

test('shape pages: the numbers in the words are so', async () => {
  const size = (s: Settings, f: Format = 'svg') => outputOf(s, f).code!.length, words = (slug: string, q: string) => shapePageBySlug(slug)!.faq.find((f) => f.q.startsWith(q))!.a;
  /** As exactly as it is said. */
  const between = (all: number[], text: string) => { const said = text.match(/([\d.]+) (?:and|to) ([\d.]+) KB/)!.slice(1); expect([Math.min(...all), Math.max(...all)].map((n, i) => (n / 1000).toFixed(said[i].split('.')[1]?.length ?? 0)), text).toEqual(said); };
  const wave = STARTS['svg-wave-generator'], picture = STARTS['layered-waves'], blob = STARTS['blob-generator'];
  between(WAVE_LOOKS.map(({ set }) => size({ ...wave, divider: { ...wave.divider, ...set } })), words('svg-wave-generator', 'How large'));
  between(PICTURE_LOOKS.flatMap(({ set }) => COLOURINGS.map(({ colours }) => size({ ...picture, picture: { ...picture.picture, ...set, colours } }))), words('layered-waves', 'SVG or PNG'));
  expect(words('blob-generator', 'SVG, PNG')).toContain('under 1 KB');
  for (const { name, set } of BLOBS) for (const fill of ['colour', 'gradient', 'outline'] as const) expect(size({ ...blob, blob: { ...blob.blob, ...set, fill } }), name).toBeLessThan(1000);
  // Angles: three to five degrees on a page 1440px wide, and one cut of 100px on two screens.
  expect(shapePageBySlug('slanted-section')!.steps[0]).toContain(`${Math.floor(cutAt(3, 1440))} to ${Math.round(cutAt(5, 1440))}px`);
  const degrees = (cut: number, w: number) => Math.round((Math.atan(cut / w) * 180) / Math.PI);
  expect([degrees(100, 1440), degrees(100, 390), degrees(7, 100)]).toEqual([4, 14, 4]);
  expect(words('slanted-section', 'Why vw')).toContain('is 4 degrees on a page 1440px wide, and 14 degrees on a phone');
  // Down to 40% on a small screen.
  for (const { set } of [...WAVE_LOOKS, ...DRIP_LOOKS, ...TORN_LOOKS]) { const css = outputOf({ ...wave, divider: { ...wave.divider, ...set } }, 'html').code!; expect(css).toContain(`clamp(${Math.round(set.height! * 0.4)}px, ${Math.round(set.height! / 1.44) / 10}vw, ${set.height}px)`); }
});

/** The code printed on the pages, by its name, and what the makers give. */
async function printed(page: Page) {
  const all = new Map<string, string>();
  const take = async (slug: string, before: () => Promise<void> = async () => {}, tag = '') => {
    await open(page, slug);
    await before();
    for (const [name, text] of await page.locator('main pre[role=region]:not([data-code])').evaluateAll((list) => list.map((el) => [el.getAttribute('aria-label')!, el.textContent!]))) all.set(`${slug}: ${name.replace(/: the code$/, '')}`, text);
    for (const chip of await maker(page).getByRole('group', { name: 'Language of the code' }).getByRole('button').all()) { await chip.click(); all.set(`${slug}${tag} ${await chip.innerText()}`, await maker(page).locator('[data-code]').evaluate((el) => el.textContent!)); }
  };
  for (const { slug } of SHAPE_PAGES) await take(slug);
  await take('layered-waves', () => maker(page).getByRole('button', { name: /^Phone, / }).click(), ', tall');
  await take('layered-waves', () => slide(page, 'How far they reach', 55), ', low');
  // As the words above the note ask for it: one layer, and nothing behind it.
  await take('torn-paper-edge', async () => { await slide(page, 'Layers', 1); await maker(page).getByLabel('Nothing behind it').check(); }, ', alone');
  await take('blob-generator', () => press(page, 'Outline'), ', line');
  return (name: string) => { const text = all.get(name); if (!text) throw new Error(`Nothing is called "${name}": ${[...all.keys()].join(' | ')}`); return text; };
}
/** The part with the CSS, below the elements. */
const cssOf = (text: string) => text.slice(text.search(/^\./m)), htmlOf = (text: string) => text.slice(0, text.search(/\n\n[./]/));

test('shape pages: every piece of code they print does what is said beside it', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1280, height: 900 });
  const get = await printed(page), wave = asUrl(get('svg-wave-generator: A wave written by hand')), photo = asUrl('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250"><rect width="400" height="250" fill="#1f8fa8"/></svg>');
  const BLUE = '#3b5bff', DARK = '#17141f', WHITE = '#ffffff', CREAM = '#fff7e8', PAPER = '#f1e6d3';
  const section = (bg: string, high: number, more = '') => `<section style="height:${high}px;background:${bg};${more}"></section>`;
  const show = async (css: string, body: string, w = 640, h = 420) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<!doctype html><style>*{box-sizing:border-box}body{margin:0;font:600 20px sans-serif}${css}</style><body>${body}`);
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    return shot(page);
  };
  /** Where a column changes from one of these colors into the next, or what else is there. */
  const down = (s: Shot, x: number, ...colours: string[]) => {
    const ends: number[] = []; let i = 0, other = 0;
    for (let y = 0; y < s.h; y++) {
      const c = s.at(x, y);
      if (like(c, colours[i])) { other = 0; continue; }
      if (i + 1 < colours.length && like(c, colours[i + 1])) { i++; other = 0; ends.push(y); } else if (++other > 2) return `${c} at ${x},${y}`;
    }
    return ends;
  };
  const columns = (s: Shot) => [2, s.w * 0.24, s.w * 0.49, s.w * 0.74, s.w - 3].map(Math.round);

  // Four ways to put a wave on a page. At widths where its height is no whole number, too: no line, no gap.
  const ways: [string, string, string, string[]][] = [
    ['An img tag', cssOf(get('svg-wave-generator: An img tag')), `${section(WHITE, 80)}${htmlOf(get('svg-wave-generator: An img tag')).replace('wave.svg', wave)}${section(BLUE, 60)}`, [WHITE, BLUE, WHITE]],
    ['An svg in the page', `:root{--footer:${DARK}}${cssOf(get('svg-wave-generator: An svg in the page'))}`, `${section(WHITE, 80)}${htmlOf(get('svg-wave-generator: An svg in the page'))}${section(DARK, 60)}`, [WHITE, DARK, WHITE]],
    ['A background', `${get('svg-wave-generator: A background').replace('wave.svg', wave)}.hero{padding-top:80px}`, `<section class="hero"></section>${section(BLUE, 60)}`, [WHITE, BLUE, WHITE]],
    ['A mask', get('svg-wave-generator: A mask').replaceAll('wave.svg', wave).replace(/linear-gradient\(90deg[^;]*/, BLUE), `${section(CREAM, 200)}<section class="footer"></section>`, [CREAM, BLUE, WHITE]],
  ];
  for (const [name, css, body, colours] of ways) for (const w of [640, 733, 1001]) {
    const s = await show(css, body, w), found = columns(s).map((x) => down(s, x, ...colours));
    expect(found.filter((f) => typeof f === 'string'), `${name}, ${w}px wide`).toEqual([]);
    expect(new Set(found.map((f) => f[0])).size, `${name}: it is a wave`).toBeGreaterThan(2);
    expect(new Set(found.map((f) => f[1])).size, `${name}: it ends in one line`).toBe(1);
  }

  // What sticks out of a section is there in full once the shape is on ::before.
  const menu = `<div style="position:absolute;top:-60px;left:300px;width:160px;height:120px;background:${DARK}"></div>`, lines = get('section-divider CSS').replace(/^\.[\w-]+ \{\n/, '').replace(/\}\s*$/, '');
  for (const [name, css, room] of [['section-divider', get('section-divider: A menu that is cut off').replace('/* and here the lines of the class */', lines), 200], ['slanted-section', get('slanted-section: A menu that is cut off'), 90]] as const) {
    const s = await show(css, `${section(WHITE, room)}<section class="section" style="height:200px">${menu}</section>`), top = room - 60;
    expect([top + 1, top + 60, top + 118].map((y) => like(s.at(380, y), DARK)), name).toEqual([true, true, true]);
    expect(like(s.at(100, room + 190), BLUE), name).toBe(true);
    const starts = [2, 90, 180, 520, 637].map((x) => { let y = room - 85; while (!like(s.at(x, y), BLUE)) y++; return y; });
    expect(new Set(starts).size, `${name}: the section has its shape`).toBeGreaterThan(2);
  }

  // Layers: another picture on a tall screen, and room for the words.
  const both = `${get('layered-waves: One picture for wide screens and one for tall ones').replace('waves-wide.svg', asUrl(get('layered-waves SVG'))).replace('waves-tall.svg', asUrl(get('layered-waves, tall SVG')))}.hero{height:100vh}`;
  const wide = await show(both, '<section class="hero"></section>'), tall = await show(both, '<section class="hero"></section>', 360, 640), colours = COLOURINGS[0].colours;
  for (const [s, svg] of [[wide, 'layered-waves SVG'], [tall, 'layered-waves, tall SVG']] as const) {
    const alone = await show('img{display:block;width:100vw;height:100vh;object-fit:cover;object-position:bottom}', `<img src="${asUrl(get(svg))}">`, s.w, s.h);
    const spots = columns(s).flatMap((x) => [0.05, 0.3, 0.5, 0.7, 0.95].map((y) => [x, Math.round(s.h * y)]));
    expect(spots.filter(([x, y]) => far(s.at(x, y), alone.at(x, y)) > 24).length, svg).toBeLessThan(2);
  }
  for (const [w, h] of [[1920, 1080], [1280, 800], [768, 1024], [375, 812]]) {
    const s = await show(`${get('layered-waves, low CSS')}${cssOf(get('layered-waves: Layered waves behind a heading'))}h1,p{margin:0}`, htmlOf(get('layered-waves: Layered waves behind a heading')), w, h), [under, end] = await page.locator('p').evaluate((el) => [el.getBoundingClientRect().bottom, el.parentElement!.getBoundingClientRect().bottom].map(Math.floor));
    expect(columns(s).map((x) => like(s.at(x, under), colours[0])), `the words stand above the layers, ${w}px wide`).toEqual([true, true, true, true, true]);
    expect(like(s.at(w / 2, Math.min(end, h) - 3), colours[0]), 'and the layers are there').toBe(false);
  }

  // The button for the waves.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await show('button{position:relative;z-index:9}', `${get('wave-animation: A button that stops the waves')}${get('wave-animation HTML')}`);
  const states = () => page.evaluate(() => [...new Set(document.getAnimations().map((a) => a.playState))].join()), button = page.getByRole('button', { name: 'Stop the waves' });
  expect(await states()).toBe('running');
  await button.click();
  expect([await states(), await button.getAttribute('aria-pressed')]).toEqual(['paused', 'true']);
  await button.click();
  expect([await states(), await button.getAttribute('aria-pressed')]).toEqual(['running', 'false']);

  // Slanted: only the outline, and the sections around it go on behind the corners.
  const cut = await show(`${get('slanted-section: The words are slanted too')}.section{height:200px;background:${BLUE}}`, `${section(WHITE, 40)}<section class="section"></section>${section(WHITE, 40)}`);
  const [left, right] = [down(cut, 0, WHITE, BLUE, WHITE), down(cut, 639, WHITE, BLUE, WHITE)] as number[][];
  expect([left[0] - right[0], left[1] - right[1]].map((v) => Math.abs(v - 0.07 * 640) <= 2)).toEqual([true, true]);
  const over = await show(`.section{--cut:7vw;height:200px;background:${BLUE};clip-path:polygon(0 7vw, 100% 0, 100% calc(100% - 7vw), 0 100%)}${get('slanted-section: White corners')}`, `${section(CREAM, 120)}<section class="section"></section>${section(DARK, 120)}`);
  expect(columns(over).map((x) => down(over, x, CREAM, BLUE, DARK, WHITE)).filter((f) => typeof f === 'string')).toEqual([]);
  for (const cutLine of get('slanted-section: Much steeper on a phone').match(/--cut: [^;]+;/g)!) {
    await show(`p{${cutLine}margin:0;height:var(--cut)}`, '<p></p>', 1000);
    expect(await page.locator('p').evaluate((el) => el.getBoundingClientRect().height), cutLine).toBeCloseTo(Math.tan((4 * Math.PI) / 180) * 1000, 0);
  }

  // Torn paper: rough at its lower edge only, with a shadow under it.
  const edge = asUrl(get('torn-paper-edge, alone SVG')), note = get('torn-paper-edge: A note with a torn edge'), rough = (s: Shot, from: number, to: number, top: number) => { const ends = new Set<number>(); for (let x = from; x < to; x += 7) { let y = top; while (like(s.at(x, y), PAPER, 40)) y++; ends.add(y); } return ends; };
  const pinned = await show(`body{background:#c9d3e6}.note-shadow{width:320px;margin:40px}${cssOf(note).replaceAll('torn-divider.svg', edge).replace('rotate: -2deg;', '')}p{margin:0;color:transparent}`, htmlOf(note)), ends = rough(pinned, 50, 350, 60);
  expect(ends.size, 'the note is torn').toBeGreaterThan(5);
  expect(Math.max(...ends) - Math.min(...ends), 'and not deeper than the tear').toBeLessThan(35);
  expect(new Set([45, 120, 200, 280, 355].map((x) => { let y = 0; while (!like(pinned.at(x, y), PAPER)) y++; return y; })).size, 'its upper edge is straight').toBe(1);
  expect(pinned.at(200, Math.max(...ends) + 6)[0], 'a shadow lies under it').toBeLessThan(rgb('#c9d3e6')[0] - 12);

  // Drips that run down once, that lie on a card and let a press through, that take a gradient along.
  await show(get('drip-effect: Drips that run down'), `${section('#e11d48', 60)}${get('drip-effect HTML')}`);
  const high = (ms: number) => page.evaluate((t) => { const [a] = document.getAnimations(); a.pause(); a.currentTime = t; return document.querySelector('svg')!.getBoundingClientRect().height; }, ms);
  expect([await high(0), await high(2600)].map(Math.round)).toEqual([0, 116]);
  expect(await page.evaluate(() => document.getAnimations()[0].effect!.getComputedTiming().iterations)).toBe(1);
  const iced = await show(`${get('drip-effect: Icing on a card')}.card{width:360px;height:220px;margin:0;background:${photo ? '#1f8fa8' : ''}}`, `<div class="card">${get('drip-effect HTML').match(/<svg[\s\S]*<\/svg>/)![0].replace('<svg', '<svg class="drips" fill="#ff9ec4"')}</div>`);
  expect([like(iced.at(180, 1), '#ff9ec4', 12), like(iced.at(180, 120), '#1f8fa8'), like(iced.at(1, 1), WHITE)]).toEqual([true, true, true]);
  expect(await page.evaluate(() => document.elementFromPoint(180, 2)!.className)).toBe('card');
  const grade = get('drip-effect: A section with a gradient'), paintOf = await show(`${cssOf(grade)}${get('drip-effect CSS')}`, `${grade.split('\n')[0]}${section(CREAM, 300)}`), ground = columns(paintOf).map((x) => paintOf.at(x, 2));
  expect([like(ground[0], '#ff3d6e', 10), like(ground[4], '#ff9a3d', 10)]).toEqual([true, true]);
  expect(Array.from({ length: 60 }, (_, i) => paintOf.at(i * 10 + 5, 90)).filter((c) => !like(c, CREAM, 10)).length, 'it drips over the next section').toBeGreaterThan(8);

  // Blobs: behind a picture, around an icon, as light, and twice.
  const egg = asUrl(get('blob-generator SVG')), line = asUrl(get('blob-generator, line SVG')), warm = (c: number[]) => c[0] > 200 && c[1] < 170;
  const stack = await show(`${get('blob-generator: Behind a picture').replace('blob.svg', egg)}.with-blob{width:300px;margin:80px}img{display:block;width:100%}`, `<div class="with-blob"><img src="${photo}"></div>`), peeks = Array.from({ length: 30 }, (_, i) => stack.at(60 + i * 10, 70));
  expect([like(stack.at(230, 170), '#1f8fa8'), peeks.some(warm)]).toEqual([true, true]);
  const icon = await show(get('blob-generator: Around an icon').replace('blob.svg', egg), '<div class="icon">A</div>');
  expect(warm(icon.at(36, 58))).toBe(true);
  expect(await page.locator('.icon').evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el); const a = el.getBoundingClientRect(), b = r.getBoundingClientRect(); return [a.width, a.height, Math.abs(a.left + a.right - b.left - b.right) < 2, Math.abs(a.top + a.bottom - b.top - b.bottom) < 3]; })).toEqual([72, 72, true, true]);
  await show(get('blob-generator: As a soft light'), `<img class="light" src="${egg}"><button style="width:200px;height:80px;margin:100px">Card</button>`);
  expect(await page.evaluate(() => document.elementFromPoint(150, 140)!.tagName)).toBe('BUTTON');
  await show(`${get('blob-generator: Line and color apart')}.pair{width:240px}img{width:100%}`, `<div class="pair"><img src="${egg}"><img src="${line}"></div>`);
  expect(await page.locator('.pair').evaluate((el) => { const [a, b] = [...el.children].map((c) => c.getBoundingClientRect()); return [el.getBoundingClientRect().height === a.height, Math.round(((b.left - a.left) / a.width) * 100), Math.round(((b.top - a.top) / a.height) * 100)]; })).toEqual([true, 5, -4]);

  // The line around a photo: there on every side, about as wide as the padding.
  const framed = get('blob-image-mask: A photo in a blob with a line around it'), round = await show(`${get('blob-image-mask CSS')}${cssOf(framed.replace(/\/\*.*\*\/\n/, ''))}`, htmlOf(framed).replace('me.jpg', photo));
  const widths = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; let n = 0; for (let r = 40; r < 183; r += 0.5) { const x = 130 + Math.cos(t) * r, y = 130 + Math.sin(t) * r; if (Math.min(x, y) >= 0 && like(round.at(x, y), '#ff8a5c', 40)) n += 0.5; } return n; });
  expect([Math.min(...widths) >= 3, Math.max(...widths) <= 16], widths.join()).toEqual([true, true]);

  // The one that turns: twice every second here, so that a half of it is told from the whole.
  const turns = get('animated-blob: A blob that turns');
  await show(cssOf(turns), htmlOf(turns) || turns.split('\n')[0]);
  const tilt = await page.evaluate(() => { document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 3000; }); return ['.blob', '.blob > span'].map((s) => { const m = new DOMMatrix(getComputedStyle(document.querySelector(s)!).transform); return Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI); }); });
  expect(tilt, 'the words turn back by as much').toEqual([90, -90]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

  // The eight numbers go clockwise from the top left, widths first.
  await show(`div{width:200px;height:200px;${get('css-blob: border-radius with eight numbers')}}`, '<div></div>');
  expect(await page.locator('div').evaluate((el) => { const s = getComputedStyle(el); return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius]; })).toEqual(['60% 55%', '40% 30%', '55% 70%', '45%']);
});

test('shape pages: a slant has one angle on every screen, and the class for Tailwind is the same shape', async ({ page }) => {
  const sheet = async (css: string, classes: string[]) => (await compile(`@import "tailwindcss";\n${css}`, { loadStylesheet: async () => ({ path: '', base: '', content: readFileSync('node_modules/tailwindcss/index.css', 'utf8') }) })).build(classes);
  for (const angle of [2, 4, 9]) for (const edges of ['both', 'top', 'bottom'] as const) for (const [rises, parallel] of [[true, true], [false, false]]) {
    const s = { ...SLANT, angle, edges, rises, parallel, colour: '#3B5BFF' }, rule = slantRule(s), what = `${angle} ${edges} ${rises}`, seen: number[][] = [];
    for (const [css, name] of [[asClass('slanted', rule), 'CSS'], [await sheet(asUtility('slanted', rule), ['slanted']), 'Tailwind']] as const) for (const w of [390, 1200]) {
      await page.setViewportSize({ width: w, height: 700 });
      await page.setContent(`<!doctype html><style>${css}</style><style>body{margin:0;background:#fff}</style><section class="slanted" style="height:560px;box-sizing:border-box"></section>`);
      const look = await shot(page), blue = (x: number) => { let from = -1, to = -1; for (let y = 0; y < 700; y++) if (like(look.at(x, y), '#3B5BFF', 90)) { if (from < 0) from = y; to = y + 1; } return [from, to]; }, [l, r] = [blue(1), blue(w - 2)];
      const angles = [0, 1].map((k) => (Math.atan((r[k] - l[k]) / (w - 3)) * 180) / Math.PI), want = [edges === 'bottom' ? 0 : rises ? -angle : angle, edges === 'top' ? 0 : (edges === 'both' && !parallel ? !rises : rises) ? -angle : angle];
      expect(angles.every((a, i) => Math.abs(a - want[i]) < 0.3), `${what}, ${name}, ${w}: ${angles.map((a) => a.toFixed(2))}, not ${want}`).toBe(true);
      seen.push([...l, ...r]);
    }
    expect(seen[2], what).toEqual(seen[0]);
    expect(seen[3], what).toEqual(seen[1]);
  }
});

test('shape pages: a blob of border-radius is the same in CSS and in Tailwind, still and on the move', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Tailwind writes the same CSS for every browser');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const { id: way } of WAYS) for (const { set } of RADIUS_LOOKS.slice(0, 4)) {
    const b: RadiusBlob = { at: set, way, seconds: 9, colour: '#7C5CFF', second: '#19C3B2' }, { classes, css } = radiusTailwind(b);
    const sheet = (await compile(`@import "tailwindcss";\n${css}`, { loadStylesheet: async () => ({ path: '', base: '', content: readFileSync('node_modules/tailwindcss/index.css', 'utf8') }) })).build(classes.split(' '));
    const looks: string[][] = [];
    for (const [text, of] of [[radiusCss(b), 'blob'], [sheet, classes]]) {
      await page.setContent(`<!doctype html><style>${text}</style><div class="${of}" style="width:200px"></div>`);
      looks.push(await page.locator('div').evaluate((el) => {
        const read = () => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return [s.borderTopLeftRadius, s.borderBottomRightRadius, s.transform, s.backgroundImage.replace(/ (?:0|100)%/g, ''), String(r.width === r.height || s.transform !== 'none')]; };
        const [a] = el.getAnimations();
        if (!a) return [...read(), 'still'];
        const { duration, iterations } = a.effect!.getComputedTiming(), at = (ms: number) => { a.pause(); a.currentTime = ms; return read(); };
        return [...at(0), ...at(3100), String(duration), String(iterations)];
      }));
    }
    expect(looks[1], `${way} ${radiusOf(set)}`).toEqual(looks[0]);
    expect(looks[0].includes('still')).toBe(way === 'still');
  }
});

test('shape pages: the four points of a blob can be pulled, by hand and by key', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, 'css-blob');
  const now = async () => (await code(page)).match(/border-radius: ([^;]+);/)![1], drawn = () => maker(page).locator('[data-blob]').evaluate((el) => (el as HTMLElement).style.borderRadius);
  expect(await now()).toBe(radiusOf(RADIUS_LOOKS[0].set));
  const knob = maker(page).locator('[data-knob=top]'), box = (await knob.boundingBox())!, blob = (await maker(page).locator('[data-blob]').boundingBox())!, y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(blob.x + blob.width * 0.7, y + 30, { steps: 5 });
  await expect.poll(now).toBe(radiusOf({ ...RADIUS_LOOKS[0].set, top: 70 }));
  await page.mouse.move(blob.x + blob.width * 1.4, y, { steps: 3 }); // past the corner it stays in the corner
  await page.mouse.up();
  await expect.poll(now).toBe(radiusOf({ ...RADIUS_LOOKS[0].set, top: 100 }));
  await page.mouse.move(blob.x, y); // let go
  expect(await now()).toBe(radiusOf({ ...RADIUS_LOOKS[0].set, top: 100 }));
  await expect(maker(page).getByRole('slider', { name: 'Top', exact: true })).toHaveValue('100');
  await maker(page).getByRole('slider', { name: 'Left', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(now).toBe(radiusOf({ ...RADIUS_LOOKS[0].set, top: 100, left: 31 }));
  expect((await drawn()).replace(/\s/g, '')).toBe((await now()).replace(/\s/g, ''));
  await press(page, 'Leaf');
  await expect(maker(page).getByRole('button', { name: 'Leaf', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Changes');
  expect(await code(page)).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s+\.blob \{ animation: blob-changes 16s ease-in-out infinite; \}/);
  expect(errors).toEqual([]);
});

test('shape pages: they move, stop when asked, and stand still for those who want less motion', async ({ page }) => {
  const moving = (where: Locator) => where.evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
  const flows = async () => { const path = maker(page).getByRole('img', { name: /, a blob$/ }).locator('path').first(), box = () => path.evaluate((p) => { const b = (p as SVGPathElement).getBBox(); return b.x + b.y; }), a = await box(); await page.waitForTimeout(600); return (await box()) !== a; };
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 'wave-animation');
  await expect.poll(() => moving(maker(page))).toBe(6); // three layers, on a computer and on a phone
  await press(page, 'Pause');
  await expect.poll(() => moving(maker(page))).toBe(0);
  await open(page, 'animated-blob');
  expect(await flows()).toBe(true);
  await press(page, 'Pause');
  await expect.poll(flows).toBe(false);
  await open(page, 'css-blob');
  await press(page, 'Turns');
  await expect.poll(() => moving(page.locator('[data-blob]'))).toBe(1);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const slug of ['wave-animation', 'animated-blob']) {
    await open(page, slug);
    await expect(maker(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), slug).toBe(0);
  }
  await expect.poll(flows).toBe(false);
  // Somebody who presses Play wants to see it. The samples further down have a button each.
  await press(page, 'Play');
  await expect.poll(flows).toBe(true);
  await page.locator('div').filter({ has: page.locator('.turning-blob') }).filter({ has: page.getByRole('button', { name: 'Play' }) }).last().getByRole('button', { name: 'Play' }).click();
  await expect.poll(() => moving(page.locator('.turning-blob'))).toBeGreaterThan(0);
  await open(page, 'drip-effect');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => moving(page.getByRole('main'))).toBeGreaterThan(0);
  await expect.poll(() => moving(page.getByRole('main')), { timeout: 8000 }).toBe(0); // once, and it is over
});

test('shape pages: for those who want less motion they stand still before their script is there, too', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const slug of ['wave-animation', 'animated-blob']) {
    const go = await holdScripts(page), picture = maker(page).getByRole('img').first();
    await page.goto(at(slug), { waitUntil: 'commit' });
    await expect(maker(page).getByRole('button', { name: 'Pause', exact: true }), `${slug}: no script yet`).toBeVisible();
    // SVG has a clock of its own, which CSS knows nothing of.
    const still = () => picture.evaluate((svg: SVGSVGElement) => svg.animationsPaused() && svg.getAnimations({ subtree: true }).every((a) => a.playState === 'paused'));
    await expect.poll(still, slug).toBe(true);
    go();
    await expect(maker(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    expect(await still(), slug).toBe(true);
    await press(page, 'Play');
    await expect.poll(still, slug).toBe(false);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  }
});

test('shape pages: a photo of your own is cut on the page, and stays there', async ({ page }) => {
  const errors = pageErrors(page), sent: string[] = [];
  await open(page, 'blob-image-mask');
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  await maker(page).locator('input[type=file]').setInputFiles({ name: 'me.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#C81D4E"/></svg>') });
  await expect(maker(page).getByText(/^me, \d+×\d+\. It never leaves your device\.$/)).toBeVisible();
  await expect(maker(page).getByRole('button', { name: 'Another photo' })).toBeVisible();
  const read = (data: Buffer) => page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
    return { size: [c.width, c.height], corner: g.getImageData(2, c.height - 3, 1, 1).data[3], middle: [...g.getImageData(c.width / 2, c.height / 2, 1, 1).data] };
  }, data.toString('base64'));
  const save = async (words: string) => { const [file] = await Promise.all([page.waitForEvent('download'), press(page, words)]); return { name: file.suggestedFilename(), png: await read(Buffer.concat(await (await file.createReadStream()).toArray())) }; };
  expect(await save('Download the cut-out')).toEqual({ name: 'blob.png', png: { size: [1200, 1200], corner: 0, middle: [0xC8, 0x1D, 0x4E, 255] } });
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/blob:|data:image|me\.svg/);
  expect(await code(page)).not.toMatch(/blob:|me\.svg/);
  await maker(page).locator('input[type=file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') });
  await expect(maker(page).getByRole('alert')).toBeVisible();
  // The pictures without a photo, at the sizes that are named in the words.
  await open(page, 'drip-effect');
  const drips = await save('Download PNG');
  expect([drips.name, drips.png.size, drips.png.corner]).toEqual(['drip-divider.png', [2880, 520], 0]);
  await open(page, 'layered-waves');
  expect(await save('Download PNG')).toMatchObject({ name: 'layered-waves-1920x1080.png', png: { size: [1920, 1080], corner: 255 } });
  expect([errors, sent.filter((u) => !/insights|_vercel/.test(u))]).toEqual([[], []]);
});

test('shape pages: fit a small phone, and axe finds nothing on any of them, light or dark', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'axe reads the same page in every browser');
  test.slow();
  for (const { slug } of SHAPE_PAGES) for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize(colorScheme === 'light' ? { width: 320, height: 640 } : { width: 1280, height: 900 });
    await page.goto(at(slug));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), slug).toBeLessThanOrEqual(0);
    expect((await axe(page)).violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(' '))]), `${slug}, ${colorScheme}`).toEqual([]);
  }
});
