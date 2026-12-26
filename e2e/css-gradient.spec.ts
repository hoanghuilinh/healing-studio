import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { compile } from 'tailwindcss';
import { axe } from './axe';
import { pageErrors } from './errors';
import { paste } from './paste';
import { contrast, hexToRgb } from '../src/engine/color';
import { classesOf, imagesOf, svgOf, utilityOf } from '../src/tools/css-gradient/code';
import { closed, colourAt, deepen, fit, inOrder, inSteps, isClosed, isGradient, placeOf, seenOn, standing, turned, widestGap, withStop, worst, type Gradient } from '../src/tools/css-gradient/gradient';
import { lostOf, readGradient } from '../src/tools/css-gradient/read-css';
import { READY, SHADES, made, surprise } from '../src/tools/css-gradient/ready';
import { DEFAULTS, isSettings, outputOf, pictureLink, type Settings } from '../src/tools/css-gradient/settings';

// CSS gradients: what the tool counts with is what browsers draw, the code it gives is that gradient in
// every notation, and it reads the ones people bring. Then the tool itself, by mouse, keys and thumb.

const READY_ONES = [...READY, ...SHADES].flatMap((g) => g.list.map((r) => ({ name: r.name, g: r.set })));
/** What the ready ones do not have: hard edges, colours that let more or less through, a grey end, odd centres. */
const ODD: { name: string; g: Gradient }[] = [
  { name: 'hard edges', g: made('#FF0000@20 #FF0000@40 #0000FF@40 #0000FF@60 #00FF00@60', { blend: 'srgb', angle: 90 }) },
  { name: 'classic with clear ends', g: made('#FF0000/50@0 #0000FF/80@60 #0000FF/0@100', { blend: 'srgb', angle: 45 }) },
  { name: 'clear in another color', g: made('#7C3AED/0 #F59E0B', { angle: 20 }) },
  { name: 'less and less solid', g: made('#1234FF #FFA000/85 #FFA000/20 #00AF61/5', { blend: 'oklab', angle: 90 }) },
  { name: 'white, round the wheel', g: made('#FFFFFF #F59E0B #18181B', { angle: 200 }) },
  { name: 'soft, round the wheel', g: made('#7C3AED #22C55E', { soft: true }) },
  { name: 'a circle off center', g: made('#0D7DD4 #38E3B5 #F7F9D2', { shape: 'radial', circle: true, x: 10, y: 85 }) },
  { name: 'an ellipse off center', g: made('#4B1BB5/85 #F45FB0/45', { shape: 'radial', x: 80, y: 30, blend: 'oklab' }) },
  { name: 'turned about a corner', g: made('#F12848 #FCB52C #38E3B5', { shape: 'conic', angle: 210, x: 15, y: 90 }) },
  { name: 'eight colors', g: made('#F12848 #FCB52C #DEEF3B #00AF61 #38E3B5 #0D7DD4 #7920F1 #DA1191', { angle: 77 }) },
];
const ALL = [...READY_ONES, ...ODD];

const W = 96, H = 64, PER = 12;
/** Draws CSS backgrounds or SVGs in a grid and gives the colour at a pixel of each. */
async function drawn(page: Page, items: string[]): Promise<(i: number, x: number, y: number) => number[]> {
  await page.setViewportSize({ width: W * PER, height: H * Math.ceil(items.length / PER) });
  await page.setContent(`<body style="margin:0;background:#fff;display:grid;grid-template-columns:repeat(${PER},${W}px);grid-auto-rows:${H}px">${items.map((b) => (b.startsWith('<svg') ? b.replace('<svg', '<svg style="display:block" preserveAspectRatio="none"') : `<div style="background:${b}"></div>`)).join('')}</body>`);
  const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
  const [width, bytes] = await page.evaluate(async (src) => {
    const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d')!; x.drawImage(i, 0, 0);
    const { data } = x.getImageData(0, 0, c.width, c.height);
    let s = ''; for (let k = 0; k < data.length; k += 0x8000) s += String.fromCharCode(...data.subarray(k, k + 0x8000));
    return [c.width, btoa(s)] as const;
  }, shot);
  const data = Buffer.from(bytes, 'base64');
  return (i, x, y) => { const at = (((Math.floor(i / PER) * H + y) * width) + (i % PER) * W + x) * 4; return [data[at], data[at + 1], data[at + 2]]; };
}
const POINTS = [4, 20, 34, 47, 61, 78, 92].flatMap((x) => [3, 18, 31, 47, 61].map((y) => [x, y] as const));
const far = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
/** Not beside an edge: a pixel there is part one colour, part the other. */
const calm = (g: Gradient, x: number, y: number) => {
  const at = placeOf(g, x + 0.5, y + 0.5, W, H), edges = inOrder(g.stops).filter((s, i, all) => all[i - 1]?.at === s.at || all[i + 1]?.at === s.at).map((s) => s.at);
  return [...edges, ...(g.shape === 'conic' && !isClosed(g) ? [0, 100] : [])].every((e) => Math.abs(at - e) > 3);
};

test('css gradient: it counts with the colors that browsers draw, and older browsers get the same ones', async ({ page }) => {
  expect(new Set(ALL.map(({ name }) => name)).size).toBe(ALL.length);
  const now = await drawn(page, ALL.map(({ g }) => imagesOf(g).now)), any = await drawn(page, ALL.map(({ g }) => imagesOf(g).any));
  const flat = ALL.filter(({ g }) => g.shape !== 'conic'), svg = await drawn(page, flat.map(({ g }, i) => svgOf(g, W, H)!.replace('id="g"', `id="g${i}"`).replace('#g)', `#g${i})`))), off: string[] = [];
  ALL.forEach(({ name, g }, i) => {
    const seen = POINTS.filter(([x, y]) => calm(g, x, y)), counted = ([x, y]: readonly [number, number]) => hexToRgb(seenOn(colourAt(g, placeOf(g, x + 0.5, y + 0.5, W, H)), '#FFFFFF')).map((v) => v * 255);
    const worstOf = (of: (p: readonly [number, number]) => number) => Math.max(...seen.map(of)), k = flat.findIndex((f) => f.name === name);
    const [mine, old, vector] = [worstOf((p) => far(now(i, ...p), counted(p))), worstOf((p) => far(now(i, ...p), any(i, ...p))), k < 0 ? 0 : worstOf((p) => far(now(i, ...p), svg(k, ...p)))];
    // The code for old browsers has as few colours as keep it within 4 steps of 255.
    if (mine > 4 || old > 7 || vector > 5) off.push(`${name}: counted ${mine.toFixed(1)}, old browsers ${old}, SVG ${vector}`);
  });
  expect(off).toEqual([]);
  expect(Math.max(...ALL.map(({ g }) => inSteps(g, 4).length))).toBeLessThan(26);
  // Beside white, black or grey the vivid blend is the even one, which all browsers draw alike. Anywhere else a grey takes steps.
  expect(imagesOf(made('#FFFFFF #F59E0B #18181B')).now).toBe('linear-gradient(135deg in oklab, #ffffff, #f59e0b, #18181b)');
  expect(imagesOf(made('#7920F1 #F59E0B #FFFFFF')).now).not.toContain(' in ');
  expect(classesOf(made('#FFFFFF #F59E0B', { angle: 90 }), 'background')).toBe('bg-linear-to-r from-[#ffffff] to-[#f59e0b]');
});

test('css gradient: Tailwind makes the same gradient, from its own classes and from ours', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Tailwind writes the same CSS for every browser');
  const own = ALL.filter(({ g }) => classesOf(g, 'background')), ours = ALL.filter(({ g }) => !classesOf(g, 'background'));
  expect([own.length, ours.length].every((n) => n > 8)).toBe(true);
  const tailwind = async (source: string, names: string[]) => (await compile(source, { loadStylesheet: async () => ({ path: '', base: '', content: readFileSync('node_modules/tailwindcss/index.css', 'utf8') }) })).build(names);
  const lists = own.map(({ g }) => classesOf(g, 'background')!), sheet = await tailwind('@import "tailwindcss";', lists.flatMap((l) => l.split(' ')));
  for (const name of new Set(lists.flatMap((l) => l.split(' ')))) expect(sheet.replaceAll('\\', ''), name).toContain(`.${name}`);
  const set = (g: Gradient): Settings => ({ ...DEFAULTS, main: g });
  const sheets = await Promise.all(ours.map(({ g }, i) => tailwind(utilityOf(g, set(g)).replace('@utility gradient ', `@utility gradient-${i} `), [`gradient-${i}`])));
  const image = async (css: string, names: string[]) => {
    await page.setContent(`<style>${css}</style>${names.map((n) => `<div class="${n}"></div>`).join('')}`);
    return page.locator('div').evaluateAll((all) => all.map((d) => getComputedStyle(d).backgroundImage));
  };
  const got = [...await image(sheet, lists), ...await image(sheets.join('\n'), ours.map((_, i) => `gradient-${i}`))], all = [...own, ...ours];
  const [a, b] = [await drawn(page, got.map((v) => v.replaceAll('"', "'"))), await drawn(page, all.map(({ g }) => imagesOf(g).now))];
  const off = all.map(({ name }, i) => [name, Math.max(...POINTS.map((p) => far(a(i, ...p), b(i, ...p))))] as const).filter(([, d]) => d > 2);
  expect(off).toEqual([]);
});

test('css gradient: it reads the ones people bring, of any age', () => {
  const now = (text: string) => { const r = readGradient(text); return 'gradient' in r ? imagesOf(r.gradient).now : `! ${r.problem}`; };
  for (const [text, css] of [
    ['background: linear-gradient(90deg, #7C3AED 0%, #F59E0B 100%);', 'linear-gradient(90deg, #7c3aed, #f59e0b)'],
    ['linear-gradient(red, blue)', 'linear-gradient(180deg, #ff0000, #0000ff)'],
    ['linear-gradient(to top, #f00, #0f0 30%, #00f)', 'linear-gradient(0deg, #ff0000 0%, #00ff00 30%, #0000ff 100%)'],
    ['linear-gradient(45deg, rgb(255 0 0 / 50%), rgba(0,0,255,.8) 60%, transparent)', 'linear-gradient(45deg, rgb(255 0 0 / 50%) 0%, rgb(0 0 255 / 80%) 60%, rgb(0 0 255 / 0%) 100%)'],
    ['linear-gradient(0.25turn, hsl(200 90% 60%), gold)', 'linear-gradient(90deg, #3db8f5, #ffd700)'],
    ['linear-gradient(90deg, red 20% 40%, blue 40% 60%, lime 60%)', 'linear-gradient(90deg, #ff0000 20%, #ff0000 40%, #0000ff 40%, #0000ff 60%, #00ff00 60%)'],
    ['linear-gradient(90deg, red -50%, blue 150%)', 'linear-gradient(90deg, #bf0040, #4000bf)'],
    ['linear-gradient(90deg, red 30%, blue 10%, lime)', 'linear-gradient(90deg, #ff0000 30%, #0000ff 30%, #00ff00 100%)'],
    ['linear-gradient(in oklab 135deg, #7c3aed, #f59e0b)', 'linear-gradient(135deg in oklab, #7c3aed, #f59e0b)'],
    ['linear-gradient(135deg in oklch, #7c3aed, #f59e0b)', 'linear-gradient(135deg in oklch, #7c3aed, #f59e0b)'],
    // New kinds of colours blend in OKLab when nothing else is said.
    ['linear-gradient(90deg, oklch(0.7 0.2 30), oklch(0.6 0.15 250))', 'linear-gradient(90deg in oklab, #ff614d, #2784d5)'],
    // Before 2013 angles started at the right and went the other way, and sides were where it came from.
    ['-webkit-linear-gradient(left, red, blue)', 'linear-gradient(90deg, #ff0000, #0000ff)'],
    ['-webkit-linear-gradient(30deg, red, blue)', 'linear-gradient(60deg, #ff0000, #0000ff)'],
    // The newest way of writing it counts.
    ['background: -moz-linear-gradient(left, #fff, #000); background: linear-gradient(to right, #fff, #ff0000)', 'linear-gradient(90deg, #ffffff, #ff0000)'],
    ['radial-gradient(circle at 20% 80%, red, blue 40%, lime)', 'radial-gradient(circle at 20% 80%, #ff0000 0%, #0000ff 40%, #00ff00 100%)'],
    ['radial-gradient(at bottom, red, blue)', 'radial-gradient(at 50% 100%, #ff0000, #0000ff)'],
    ['conic-gradient(from 45deg at 30% 30%, red, lime 90deg, blue 0.5turn, red)', 'conic-gradient(from 45deg at 30% 30%, #ff0000 0%, #00ff00 25%, #0000ff 50%, #ff0000 100%)'],
    ['bg-linear-65/oklch from-[#7c3aed] from-10% to-[#f59e0b] to-90%', 'linear-gradient(65deg in oklch, #7c3aed 10%, #f59e0b 90%)'],
    ['bg-linear-to-t from-black/80 to-transparent', 'linear-gradient(0deg in oklab, rgb(0 0 0 / 80%), rgb(0 0 0 / 0%))'],
    ['<div class="h-14 hover:bg-linear-to-l bg-conic/oklch from-red-500 hover:from-lime-500 to-blue-500">', 'conic-gradient(in oklch, #fb2c36, #2b7fff)'],
    ['bg-linear-to-br/decreasing from-[#ff0000] to-[#0000ff]', 'linear-gradient(135deg in oklch, #ff0000, #0000ff)'],
    // From its documentation. Hex colours blend the classic way there, those of its own palette in OKLab.
    ['bg-radial-[at_50%_75%] from-sky-200 via-blue-400 to-indigo-900 to-90%', 'radial-gradient(at 50% 75% in oklab, #b8e6fe 0%, #51a2ff 45%, #312c85 90%)'],
    ['bg-radial-[at_25%_25%] from-white to-[#18181b] to-75%', 'radial-gradient(at 25% 25%, #ffffff 0%, #18181b 75%)'],
    ['bg-linear-[25deg,red_5%,yellow_60%,lime_90%,teal]', 'linear-gradient(25deg, #ff0000 5%, #ffff00 60%, #00ff00 90%, #008080 100%)'],
    ['-bg-linear-45 from-[#ff0000] to-[#0000ff]', 'linear-gradient(315deg in oklab, #ff0000, #0000ff)'],
    ['bg-[linear-gradient(to_right,#7c3aed_0%,#f59e0b_100%)]', 'linear-gradient(90deg, #7c3aed, #f59e0b)'],
    // Version 3 of Tailwind blended the classic way.
    ['bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500', 'linear-gradient(90deg, #615fff, #ad46ff, #f6339a)'],
  ]) expect(now(text), text).toBe(css);
  for (const [text, says] of [
    ['linear-gradient(90deg, red 20px, blue 80px)', /Places in px/], ['repeating-linear-gradient(45deg, red, blue 20%)', /does not repeat/],
    ['radial-gradient(ellipse 80% 50% at 50% -20%, red, blue)', /outside the box.*A size of its own/], ['linear-gradient(90deg, #000,#111,#222,#333,#444,#555,#f66,#777,#888,#999,#aaa)', /11 colors. The 8/],
    ['linear-gradient(red, blue), linear-gradient(lime, gold)', /There are 2 gradients/], ['bg-gradient-to-r from-indigo-500 to-pink-500', /colors of Tailwind 4/],
    ['bg-conic/longer from-red-500 to-red-500', /the long way round/],
  ] as const) { const r = readGradient(text); expect('notes' in r && r.notes.join(' '), text).toMatch(says); expect('gradient' in r && isGradient(r.gradient), text).toBe(true); }
  const corner = readGradient('linear-gradient(to bottom right, red, blue)');
  expect('notes' in corner && [corner.corner, corner.notes, lostOf(corner).join()]).toEqual([true, [], 'It went from corner to corner. It is 135° now, which is the same in a square.']);
  for (const [text, says] of [['hello', /no gradient/], ['linear-gradient(to nowhere, red, blue)', /not a direction/], ['linear-gradient(90deg, var(--a), blue)', /a variable/], ['linear-gradient(90deg, redd, blue)', /"redd" is not a color/], ['from-nope-500 to-blue-500', /not a color of Tailwind/], ['bg-linear-to-r from-(--brand) to-blue-500', /a variable/], ['linear-gradient()', /no colors/]] as const) {
    const r = readGradient(text); expect('problem' in r && r.problem, text).toMatch(says);
  }
  // Its own code comes back as it was, but for the soft ones of more colours than fit.
  for (const { name, g } of ALL) for (const format of ['css', 'tailwind'] as const) {
    const again = readGradient(outputOf({ ...DEFAULTS, main: g }, format).code), css = imagesOf(g).now;
    if (css.match(/#|rgb\(/g)!.length <= 8) expect('gradient' in again && imagesOf(again.gradient).now, `${name}, ${format}`).toBe(css);
    else expect('notes' in again && again.notes.join(' '), `${name}, ${format}`).toMatch(/^It had \d+ colors/);
  }
});

test('css gradient: words can be made to read on it, and a shade to carry them', () => {
  for (const { name, g } of ALL.filter(({ g }) => g.stops.every((s) => s.alpha === 100))) for (const words of ['#FFFFFF', '#17141F']) {
    const next = fit(g, words, 4.5);
    expect(worst(next, words), `${name}, ${words}`).toBeGreaterThanOrEqual(4.5);
    if (worst(g, words) >= 4.5) expect(next, name).toEqual(g); // nothing to do
  }
  for (const { name, set } of SHADES[0].list) expect(standing(set).ratio, name).toBeGreaterThanOrEqual(4.5);
  const at = (g: Gradient) => { const { x, y } = standing(g); return [x, y]; };
  const [below, above, left] = SHADES[0].list.map((r) => r.set);
  expect([at(below), at(above), at(left)]).toEqual([[0, 2], [0, 0], [0, 2]]);
  const weak = made('#000000/30@0 #000000/0@70', { angle: 0, soft: true }), dark = deepen(weak);
  expect(standing(weak).ratio).toBeLessThan(4.5);
  expect(dark.stops.map((s) => s.alpha)).toEqual([54, 0]); // the least that is enough on white
  expect(contrast('#FFFFFF', seenOn(deepen(made('#FFC0BA/20 #FFC0BA/0')).stops[0], '#FFFFFF'))).toBeGreaterThanOrEqual(4.5); // solid is not enough there: darker too
});

test('css gradient: colors are added, turned round and closed without a jump, and what is stored is checked', () => {
  const g = made('#7920F1@0 #DA1191@80'), one = { ...g, stops: withStop(g, 40) };
  for (const at of [0, 20, 40, 60, 80, 100]) expect(far(hexToRgb(colourAt(one, at).hex), hexToRgb(colourAt(g, at).hex)), `${at}`).toBeLessThan(0.02);
  expect(widestGap(g)).toBe(40);
  expect(widestGap(made('#7920F1@0 #DA1191@30'))).toBe(65);
  expect(turned(g)).toEqual([{ hex: '#DA1191', alpha: 100, at: 20 }, { hex: '#7920F1', alpha: 100, at: 100 }]);
  const wheel = { ...made('#F12848 #FCB52C #38E3B5', { shape: 'conic' }) }, whole = { ...wheel, stops: closed(wheel) };
  expect([isClosed(wheel), isClosed(whole), whole.stops.map((s) => s.at)]).toEqual([false, true, [0, 33.3, 66.7, 100]]);
  for (const { name, g: set } of ALL) expect(isSettings({ ...DEFAULTS, main: set, shade: set }), name).toBe(true);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 200; i++) expect(isGradient(surprise(g, rnd))).toBe(true);
  for (const bad of [null, 3, {}, { ...DEFAULTS, use: 'x' }, { ...DEFAULTS, main: null }, { ...DEFAULTS, line: 90 }, { ...DEFAULTS, words: 'x'.repeat(99) }, { ...DEFAULTS, main: { ...g, stops: [g.stops[0]] } }, { ...DEFAULTS, main: { ...g, stops: [{ hex: 'red', alpha: 100, at: 0 }, g.stops[1]] } }, { ...DEFAULTS, main: { ...g, angle: NaN } }]) expect(isSettings(bad)).toBe(false);
  expect(pictureLink(ODD[1].g)).toBeNull(); // the gradient tool has no clear colours
  expect(pictureLink(g)).toContain('/tools/gradient#d=');
});

/* ---------- the tool ---------- */

const code = (page: Page) => page.getByRole('region', { name: / code$/ }).innerText();
const use = (page: Page, name: string) => page.getByRole('group', { name: 'Use it for' }).getByRole('button', { name, exact: true }).click();
const bar = (page: Page) => page.getByRole('group', { name: 'Colors along the gradient' });
const picker = (page: Page) => page.getByRole('dialog', { name: 'Edit color' });
async function open(page: Page, desktop = true) {
  if (desktop) await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tools/css-gradient');
  await expect(bar(page)).toBeVisible();
}

test('css gradient: colors by mouse and by keys, on the bar and in the list', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page);
  expect(await code(page)).toContain('background: linear-gradient(135deg in oklch, #7920f1, #da1191);');
  const box = (await bar(page).boundingBox())!, at = (share: number) => [box.x + box.width * share, box.y + box.height / 2] as const;
  // A press between two colours puts one there and opens it.
  await page.mouse.click(...at(0.4));
  await expect(bar(page).getByRole('slider')).toHaveCount(3);
  await expect(picker(page)).toBeVisible();
  await picker(page).getByRole('textbox').fill('#22C55E');
  expect(await code(page)).toContain('#7920f1 0%, #22c55e 40%, #da1191 100%');
  await page.keyboard.press('Escape');
  await expect(picker(page)).toBeHidden();
  const middle = bar(page).getByRole('slider', { name: '#22C55E' });
  await middle.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await expect(middle).toHaveAttribute('aria-valuetext', '51%');
  // Pulling moves it and opens nothing.
  await page.mouse.move(...at(0.51)); await page.mouse.down(); await page.mouse.move(...at(0.6), { steps: 4 }); await page.mouse.move(...at(0.7), { steps: 4 }); await page.mouse.up();
  await expect(middle).toHaveAttribute('aria-valuetext', '70%');
  await expect(picker(page)).toBeHidden();
  // After that Enter opens it, and how solid it is can be set there.
  await middle.focus();
  await page.keyboard.press('Enter');
  await expect(picker(page)).toBeVisible();
  await picker(page).getByRole('slider', { name: 'Opacity' }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowLeft');
  expect(await code(page)).toContain('rgb(34 197 94 / 70%) 70%');
  await page.keyboard.press('Escape');
  await expect(picker(page)).toBeHidden();
  // The list says the same, takes a place as a number and lets a colour go.
  const list = page.getByRole('region', { name: 'Colors', exact: true });
  await expect(list.getByRole('listitem')).toHaveCount(3);
  await list.getByRole('spinbutton', { name: 'Place of #22C55E' }).fill('25');
  expect(await code(page)).toContain('rgb(34 197 94 / 70%) 25%');
  await list.getByRole('button', { name: 'Remove #22C55E' }).click();
  await expect(bar(page).getByRole('slider')).toHaveCount(2);
  await expect(list.getByRole('button', { name: /^Remove/ }).first()).toBeDisabled(); // two is the least
  await page.waitForTimeout(450); // a step of its own for Undo
  await list.getByRole('button', { name: 'Reverse' }).click();
  expect(await code(page)).toContain('#da1191, #7920f1');
  await page.getByRole('button', { name: /^Undo/ }).click();
  expect(await code(page)).toContain('#7920f1, #da1191');
  // Eight is the most.
  for (let i = 0; i < 6; i++) await list.getByRole('button', { name: 'Add a color' }).click();
  await expect(list.getByRole('button', { name: 'Add a color' })).toBeDisabled();
  await page.mouse.click(...at(0.33));
  await expect(bar(page).getByRole('slider')).toHaveCount(8);
  expect(errors).toEqual([]);
});

test('css gradient: direction and center are pulled on the picture, and by keys', async ({ page }) => {
  await open(page);
  const ring = page.getByRole('slider', { name: 'Direction', exact: true }), stage = (await page.locator('[data-gradient]').boundingBox())!, middle = [stage.x + stage.width / 2, stage.y + stage.height / 2];
  const from = (await ring.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await page.mouse.down();
  await page.mouse.move(middle[0] + 150, middle[1] + 4, { steps: 5 }); await page.mouse.up(); // about to the right: exactly to the right
  await expect(ring).toHaveAttribute('aria-valuetext', '90°');
  expect(await code(page)).toContain('linear-gradient(90deg in oklch');
  await ring.focus();
  await page.keyboard.press('ArrowRight');
  await expect(ring).toHaveAttribute('aria-valuetext', '91°');
  await page.getByRole('group', { name: 'Direction' }).getByRole('button', { name: 'Down', exact: true }).click();
  expect(await code(page)).toContain('linear-gradient(180deg in oklch');
  await page.getByRole('group', { name: 'Shape' }).getByRole('button', { name: 'Radial' }).click();
  const centre = page.getByRole('slider', { name: 'Center', exact: true }), box = (await centre.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(stage.x + stage.width * 0.25, stage.y + stage.height * 0.2, { steps: 5 }); await page.mouse.up();
  await expect(centre).toHaveAttribute('aria-valuetext', '25% across, 20% down');
  expect(await code(page)).toContain('radial-gradient(at 25% 20% in oklch, #7920f1, #da1191)');
  // SVG has no conic gradients: it is not offered for one.
  await expect(page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'SVG' })).toBeVisible();
  await page.getByRole('group', { name: 'Shape' }).getByRole('button', { name: 'Conic' }).click();
  await expect(page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'SVG' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close the circle' }).click();
  expect(await code(page)).toContain('#7920f1, #da1191, #7920f1)');
  await expect(page.getByRole('button', { name: 'Close the circle' })).toHaveCount(0);
});

test('css gradient: the code for each use does on an empty page what the preview shows', async ({ page }) => {
  await open(page);
  await use(page, 'Text');
  const reads = page.getByRole('region', { name: 'Words', exact: true });
  await expect(reads).toContainText('On a dark page: may not read');
  await reads.getByRole('button', { name: 'Lighten it for dark pages' }).click();
  await expect(reads).toContainText('On a dark page: reads');
  const text = await code(page);
  await use(page, 'Border');
  const border = await code(page);
  await page.getByRole('checkbox', { name: /^See-through inside/ }).check();
  const hollow = await code(page);
  await use(page, 'Overlay');
  const overlay = await code(page);
  expect(overlay).toContain('pointer-events: none');

  await page.setViewportSize({ width: 600, height: 400 });
  await page.setContent(`<style>body{margin:0;background:#fff} .box{width:300px;height:100px;box-sizing:border-box}
    ${[text, border, hollow.replaceAll('gradient-border', 'hollow'), overlay].join('\n')}</style>
    <h1 style="margin:0;font:700 60px sans-serif"><span class="gradient-text">Glow</span></h1><div class="box gradient-border"></div><div style="background:#0f0"><div class="box hollow"></div></div>`);
  const pixels = async () => {
    const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
    return page.evaluate(async (src) => {
      const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode();
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d')!; x.drawImage(i, 0, 0);
      const of = (px: number, py: number) => [...x.getImageData(px, py, 1, 1).data.slice(0, 3)];
      const words = x.getImageData(0, 0, 300, 60).data; let coloured = 0, dark = 0;
      for (let k = 0; k < words.length; k += 4) { const [r, g, b] = words.slice(k, k + 3); if (Math.max(r, g, b) - Math.min(r, g, b) > 80) coloured++; if (r + g + b < 120) dark++; }
      const top = document.querySelector('.gradient-border')!.getBoundingClientRect().top, low = document.querySelector('.hollow')!.getBoundingClientRect().top;
      return { coloured, dark, edge: of(1, top + 50), inside: of(150, top + 50), corner: of(0, top), hollowEdge: of(1, low + 50), hollowInside: of(150, low + 50), hollowCorner: of(0, low) };
    }, shot);
  };
  const p = await pixels();
  expect(p.coloured).toBeGreaterThan(400);
  expect(p.dark).toBe(0);
  expect(p.inside).toEqual([255, 255, 255]);
  expect(p.corner).toEqual([255, 255, 255]); // round, with a gradient
  expect(far(p.edge, [121, 32, 241])).toBeLessThan(120);
  expect(p.hollowInside).toEqual([0, 255, 0]);
  expect(p.hollowCorner).toEqual([0, 255, 0]);
  expect(far(p.hollowEdge, [121, 32, 241])).toBeLessThan(120);
  // On paper backgrounds are left out: the words are still there.
  await page.emulateMedia({ media: 'print' });
  const print = await pixels();
  expect([print.coloured, print.dark > 400]).toEqual([0, true]);
});

test('css gradient: a shade over a photo, one of your own too, with words where it is strongest', async ({ page }) => {
  await open(page);
  await use(page, 'Overlay');
  const words = page.getByText('Make it glow', { exact: true }), stage = (await page.locator('[data-gradient]').boundingBox())!, high = async () => ((await words.boundingBox())!.y - stage.y) / stage.height;
  expect(await high()).toBeGreaterThan(0.7);
  await page.getByRole('button', { name: 'From above' }).click();
  await expect.poll(high).toBeLessThan(0.2);
  const panel = page.getByRole('region', { name: 'Words', exact: true });
  await expect(panel).toContainText(/White text: reads .* at worst/);
  await page.getByLabel('Photo to put behind the shade').setInputFiles({ name: 'mine.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#fff"/></svg>') });
  await expect(panel).toContainText('mine, ');
  await expect(panel.getByRole('button', { name: 'Another photo' })).toBeVisible();
  // The two kinds are kept apart: the background is still what it was.
  await use(page, 'Background');
  expect(await code(page)).toContain('linear-gradient(135deg in oklch, #7920f1, #da1191)');
  await page.reload();
  await use(page, 'Overlay');
  expect(await code(page)).toContain('linear-gradient(180deg, rgb(0 0 0 / 80%)');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('mine');
});

test('css gradient: one that is there already is pasted, into the field or anywhere', async ({ page }) => {
  await open(page);
  const field = page.getByRole('textbox', { name: 'Have one already?' });
  await field.fill('linear-gradient(to bottom right, red, blue)');
  await expect.poll(() => code(page)).toContain('linear-gradient(135deg, #ff0000, #0000ff)');
  await expect(page.locator('#paste-notes')).toContainText('It went from corner to corner');
  // Half a gradient is not a mistake while somebody types: only once they are done.
  await field.fill('linear-gradient(90deg, red, blu');
  await page.waitForTimeout(200);
  await expect(page.locator('#paste-notes')).not.toContainText('not a color');
  await page.keyboard.press('Enter');
  await expect(page.locator('#paste-notes')).toContainText('"blu" is not a color that can be read.');
  expect(await code(page)).toContain('linear-gradient(135deg, #ff0000, #0000ff)');
  await page.locator('body').click({ position: { x: 700, y: 90 } });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await paste(page, 'class="bg-linear-to-r from-violet-600 to-amber-500"');
  await expect.poll(() => code(page)).toContain('linear-gradient(90deg in oklab, #7f22fe, #fe9a00)');
  await paste(page, 'just some words'); // not meant for it
  await page.waitForTimeout(200);
  expect(await code(page)).toContain('#7f22fe');
});

test('css gradient: copied and downloaded in each format, and sent on to the gradient tool', async ({ page, browserName }) => {
  const errors = pageErrors(page);
  await open(page);
  await page.evaluate(() => { (window as unknown as { copied: string[] }).copied = []; navigator.clipboard.writeText = async (t: string) => { (window as unknown as { copied: string[] }).copied.push(t); }; });
  const header = page.getByRole('banner'), format = page.getByRole('group', { name: 'Format' });
  for (const [name, button, file, has] of [['CSS', 'Copy CSS', 'gradient.css', /\.gradient \{/], ['Tailwind', 'Copy classes', 'gradient.txt', /^bg-linear-135\/oklch from-\[#7920f1\] to-\[#da1191\]/], ['SVG', 'Copy SVG', 'gradient.svg', /<linearGradient/], ['AI guide', 'Copy guide', 'gradient.md', /^# Gradient: background/]] as const) {
    await format.getByRole('button', { name, exact: true }).click();
    await header.getByRole('button', { name: button, exact: true }).click();
    const copied = await page.evaluate(() => (window as unknown as { copied: string[] }).copied.at(-1)!);
    expect(copied).toMatch(has);
    const [download] = await Promise.all([page.waitForEvent('download'), header.getByRole('button', { name: /^Download/ }).click()]);
    expect(download.suggestedFilename()).toBe(file);
    expect(readFileSync((await download.path())!, 'utf8')).toBe(copied);
  }
  test.skip(browserName === 'firefox', 'No WebGL in some Firefox without a screen');
  await page.getByRole('link', { name: 'Gradient generator' }).last().click();
  await expect(page).toHaveURL(/\/tools\/gradient/);
  await expect(page.getByRole('main')).toContainText(/#7920F1/i);
  await expect(page.getByRole('main')).toContainText(/#DA1191/i);
  expect(errors).toEqual([]);
});

test('css gradient: on a phone the color opens under the bar and leaves the gradient in sight', async ({ page }) => {
  for (const size of [{ width: 390, height: 664 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(size);
    await open(page, false);
    await bar(page).getByRole('slider').first().click();
    await expect(picker(page)).toBeVisible();
    // Measured once it has opened: it grows a little on the way.
    const inside = () => expect(async () => {
      const [edit, line] = [(await picker(page).boundingBox())!, (await bar(page).boundingBox())!];
      expect(edit.y).toBeGreaterThanOrEqual(line.y + line.height);
      expect(edit.y + edit.height).toBeLessThanOrEqual(size.height + 1);
      expect(edit.x).toBeGreaterThanOrEqual(0);
      expect(edit.x + edit.width).toBeLessThanOrEqual(size.width);
    }).toPass({ timeout: 5000 });
    await inside();
    await page.keyboard.press('Escape');
    await expect(picker(page)).toBeHidden();
    await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name: 'Colors' }).click();
    await page.getByRole('button', { name: /^Change #DA1191/ }).click();
    await expect(picker(page)).toBeVisible();
    await inside();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
  }
});

test('css gradient: the gradient tool hands its CSS over, also to somebody who last worked on a photo', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'No WebGL in some Firefox without a screen');
  await open(page);
  await use(page, 'Overlay');
  await page.waitForTimeout(400); // kept as a draft
  await page.goto('/tools/gradient?style=conic');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Export' });
  await dialog.getByRole('tab', { name: 'Code' }).click();
  const css = (await dialog.getByLabel('CSS code').innerText()).split('\n').at(-1)!, colours = css.match(/#[0-9A-F]{6}/gi)!.map((c) => c.toLowerCase());
  await dialog.getByRole('link', { name: 'open it in CSS gradient' }).click();
  await expect(page).toHaveURL(/\/tools\/css-gradient$/);
  await expect(page.getByRole('group', { name: 'Use it for' }).getByRole('button', { name: 'Background' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => code(page)).toContain('conic-gradient(');
  for (const c of colours) expect(await code(page)).toContain(c);
  // Once is enough: the next visit starts from the work itself.
  await page.getByRole('button', { name: 'Ember' }).click();
  await page.waitForTimeout(400);
  await page.reload();
  await expect.poll(() => code(page)).toContain('#f12848');
});

for (const theme of ['light', 'dark'] as const) {
  test(`css gradient: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    test.slow();
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const check = async (where: string) => {
      const { violations } = await axe(page);
      expect(violations.map((v) => `${where} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    };
    await open(page);
    for (const name of ['Background', 'Text', 'Border', 'Overlay']) { await use(page, name); await check(name); }
    await bar(page).getByRole('slider').first().click();
    await expect(picker(page)).toBeVisible();
    await check('a color');
    await page.keyboard.press('Escape');
    await expect(picker(page)).toBeHidden();
    await page.setViewportSize({ width: 375, height: 812 });
    for (const name of ['Gradients', 'Colors', 'Shape', 'Words', 'Export']) {
      await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
      await check(`375 ${name}`);
    }
  });
}
