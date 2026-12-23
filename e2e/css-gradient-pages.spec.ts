import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { compile } from 'tailwindcss';
import { axe } from './axe';
import { pageErrors, refusals } from './errors';
import { settled } from './settled';
import { contrast, hexToRgb, rgbToHex } from '../src/engine/color';
import { gradientPageBySlug, GRADIENT_PAGES } from '../src/data/css-gradient-pages';
import { BORDER_LOOKS, BUTTON_LOOKS, MOTION_LOOKS, OVERLAY_LOOKS, TAILWIND_LOOKS, TEXT_LOOKS } from '../src/data/gradient-looks';
import { HOVERS, buttonCss } from '../src/tools/css-gradient/button';
import { CLASS, PAGE, USES, cssOf } from '../src/tools/css-gradient/code';
import { converted } from '../src/tools/css-gradient/convert-class';
import { solidFor, standing, worst } from '../src/tools/css-gradient/gradient';
import { MOTIONS, motionCss } from '../src/tools/css-gradient/motion';
import { DEFAULTS } from '../src/tools/css-gradient/settings';
import { MODES, SIDES, classesFour, imageOf, toolGradient, type Named } from '../src/tools/css-gradient/tailwind';

// The pages under /tools/css-gradient: each makes one kind of gradient right there. What they give is
// what the tool gives, what they say about contrast and browsers is so, and the way into the tool
// brings the work along.

const at = (slug: string) => `/tools/css-gradient/${slug}`;
const maker = (page: Page) => page.locator('main .bg-card').first();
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
const listens = (page: Page) => page.waitForFunction(() => Object.keys(document.querySelector('[data-code]') ?? {}).some((k) => k.startsWith('__react')));
const press = (page: Page, name: string) => maker(page).getByRole('button', { name, exact: true }).click();
const code = (page: Page) => maker(page).locator('[data-code]').innerText();
/** The code in the tool itself. */
const theirs = (page: Page) => page.getByRole('region', { name: / code$/ }).innerText();
/** One pixel of the screen, or several. */
async function seen(page: Page, places: [number, number][]): Promise<number[][]> {
  const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
  return page.evaluate(async ([src, all]) => {
    const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d')!; x.drawImage(i, 0, 0);
    return (all as [number, number][]).map(([a, b]) => [...x.getImageData(a, b, 1, 1).data.slice(0, 3)]);
  }, [shot, places] as const);
}
const far = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

test('gradient pages: what is made there is what the tool has, once it is opened from there', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  const steps: [string, () => Promise<void>, RegExp][] = [
    ['gradient-text', async () => { await maker(page).getByLabel('Your words').fill('Nine lives'); await press(page, 'Lagoon'); await maker(page).getByLabel('Last color, in any format').fill('rebeccapurple'); await expect.poll(() => code(page)).toContain('#663399'); }, /background-clip: text/],
    ['gradient-border', async () => { await press(page, 'Ember'); await press(page, '4px'); await press(page, 'Round'); await maker(page).getByLabel('See-through inside').check(); }, /padding: 4px/],
    ['image-overlay', async () => { await press(page, 'On the left'); await press(page, 'AAA, 7:1'); await maker(page).getByLabel('Color of the overlay, in any format').fill('#0b1030'); }, /linear-gradient\(90deg, rgb\(11 16 48/],
  ];
  for (const [slug, make, has] of steps) {
    await open(page, slug);
    await make();
    const css = await code(page);
    expect(css, slug).toMatch(has);
    await goOn(page);
    await expect.poll(() => theirs(page), { message: slug }).toBe(css);
    if (slug === 'gradient-text') await expect(page.getByText('Nine lives', { exact: true }).first()).toBeVisible();
  }
  // The others bring their colors.
  for (const [slug, has] of [['tailwind-gradient', /linear-gradient\(90deg in oklab, #7f22fe, #f6339a\)/], ['gradient-button', /linear-gradient\(135deg in oklch, #7920f1, #da1191\)/], ['animated-gradient', /#1d1b4e, #83297e, #ec6d3d/], ['css-gradient-to-tailwind', /linear-gradient\(90deg, #7c3aed, #ec4899, #f59e0b\)/], ['color-steps', /in oklab, #0d7dd4, #fea92f\)/]] as const) {
    await open(page, slug);
    await goOn(page);
    await expect.poll(() => theirs(page), { message: slug }).toMatch(has);
  }
  expect([errors, refused]).toEqual([[], []]);
});

test('gradient pages: a browser that does not know the newer blends still gets a gradient, in all that is copied', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The same CSS for every browser');
  const g = TEXT_LOOKS[0].set, sheets: { name: string; css: string; of: string; pseudo?: string }[] = [
    ...USES.flatMap(({ id }) => [false, true].filter((h) => !h || id === 'border').map((hollow) => ({ name: `${id} ${hollow}`, css: cssOf(id === 'overlay' ? OVERLAY_LOOKS[0].set : g, { ...DEFAULTS, use: id, hollow }), of: CLASS[id], pseudo: hollow ? '::before' : undefined }))),
    ...HOVERS.map(({ id }) => ({ name: id, css: buttonCss({ g, hover: id, radius: 8 }), of: 'gradient-button' })),
    ...MOTIONS.map(({ id }) => ({ name: id, css: motionCss({ g, motion: id, seconds: 5 }), of: 'moving-gradient' })),
  ];
  for (const { name, css, of, pseudo } of sheets) for (const text of [css, css.replace(/ in okl(?:ab|ch)\b/g, ' in nolab')]) {
    await page.setContent(`<style>${text}</style><div class="${of}">Words</div>`);
    const image = await page.evaluate(([c, p]) => getComputedStyle(document.querySelector(`.${c}`)!, p || undefined).backgroundImage, [of, pseudo ?? '']);
    expect(image.match(/gradient\(/g)?.length, `${name}: ${image}`).toBe(/^border false|^border$/.test(name) && of !== 'gradient-text' ? 2 : 1);
  }
});

test('gradient pages: the classes for Tailwind are the gradient beside them, and its contrast is that of the picture', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Tailwind writes the same CSS for every browser');
  const all = ['violet-600 pink-500', 'indigo-500 fuchsia-500 orange-400', 'white black', 'blue-600 yellow-400'].flatMap((c) => MODES.flatMap(({ id: mode }) => [...SIDES.map((side) => ({ shape: 'linear', side }) as const), { shape: 'radial', side: 'r' } as const, { shape: 'conic', side: 'r' } as const].map((w): Named => ({ ...w, colours: c.split(' '), mode, text: false }))));
  const lists = all.map(classesFour), sheet = (await compile('@import "tailwindcss";', { loadStylesheet: async () => ({ path: '', base: '', content: readFileSync('node_modules/tailwindcss/index.css', 'utf8') }) })).build(lists.flatMap((l) => l.split(' ')));
  await page.setViewportSize({ width: 960, height: all.length * 4 });
  await page.setContent(`<style>${sheet}</style><style>body{margin:0;display:grid;grid-template-columns:repeat(20,48px);grid-auto-rows:40px}</style>${all.map((n, i) => `<div class="${lists[i]}"></div><div style="background:${imageOf(n)}"></div>`).join('')}`);
  const spots = [[4, 4], [20, 12], [30, 30], [44, 20], [10, 36]], look = await seen(page, all.flatMap((_, i) => [0, 1].flatMap((k) => spots.map(([x, y]): [number, number] => [((i * 2 + k) % 20) * 48 + x, Math.floor((i * 2 + k) / 20) * 40 + y]))));
  expect(all.map((n, i) => [lists[i], Math.max(...spots.map((_, s) => far(look[i * 10 + s], look[i * 10 + 5 + s])))] as const).filter(([, d]) => d > 1)).toEqual([]);
  // What is said about white words: measured on the drawn gradient, all along it.
  const flat = all.filter((n) => n.side === 'r' && n.shape === 'linear');
  await page.setContent(`<style>body{margin:0}div{height:20px}</style>${flat.map((n) => `<div style="background:${imageOf(n)}"></div>`).join('')}`);
  const line = await seen(page, flat.flatMap((_, i) => Array.from({ length: 96 }, (_, x): [number, number] => [x * 10 + 5, i * 20 + 10])));
  flat.forEach((n, i) => {
    const real = Math.min(...line.slice(i * 96, i * 96 + 96).map(([r, g, b]) => contrast('#FFFFFF', rgbToHex([r / 255, g / 255, b / 255])))), said = worst(toolGradient(n), '#FFFFFF');
    expect(Math.abs(real - said), `${n.colours} ${n.mode}: really ${real.toFixed(2)}, said ${said.toFixed(2)}`).toBeLessThan(0.35);
  });
});

test('gradient pages: the ready ones and the numbers hold what is said about them', async () => {
  for (const { name, set } of TEXT_LOOKS) expect(Math.min(worst(set, PAGE.light), worst(set, PAGE.dark)), name).toBeGreaterThanOrEqual(2.99);
  for (const { name, set } of BUTTON_LOOKS) expect(worst(set, '#FFFFFF'), name).toBeGreaterThanOrEqual(4.5);
  for (const { name, set } of OVERLAY_LOOKS) { expect(standing(set).ratio, name).toBeGreaterThanOrEqual(4.5); expect(standing(set).ratio, name).toBeLessThan(4.7); }
  expect([...BORDER_LOOKS, ...MOTION_LOOKS].every(({ set }) => set.stops.length < 4)).toBe(true);
  // As solid as a black layer must be on white, and one percent less is not enough.
  const over = (hex: string, solid: number) => rgbToHex(hexToRgb(hex).map((v) => Math.round((v * solid + 100 - solid) * 2.55) / 255) as [number, number, number]);
  for (const hex of ['#000000', '#18181B', '#4B1BB5', '#1D4ED8']) for (const need of [3, 4.5, 7]) {
    const solid = solidFor(hex, need);
    if (solid === null) { expect(contrast('#FFFFFF', hex)).toBeLessThan(need); continue; }
    expect(contrast('#FFFFFF', over(hex, solid)), `${hex} ${need}`).toBeGreaterThanOrEqual(need - 0.005);
    expect(contrast('#FFFFFF', over(hex, solid - 1)), `${hex} ${need}`).toBeLessThan(need);
  }
  const said = gradientPageBySlug('image-overlay')!.faq.find((f) => f.q.startsWith('How dark'))!.a;
  expect(said.match(/\d+%/g)).toEqual([3, 4.5, 7].map((n) => `${solidFor('#000000', n)}%`));
});

test('gradient pages: CSS becomes classes and classes become CSS', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, 'css-gradient-to-tailwind');
  const field = maker(page).getByLabel('CSS or Tailwind classes'), status = maker(page).getByRole('status').first();
  await expect(maker(page).locator('[data-code]')).toHaveText('bg-linear-to-r/srgb from-[#7c3aed] via-[#ec4899] to-[#f59e0b]');
  await press(page, 'Names of Tailwind');
  await expect(maker(page).locator('[data-code]')).toHaveText('bg-linear-to-r/srgb from-violet-600 via-pink-500 to-amber-500');
  await page.reload();
  await listens(page);
  for (const [text, first, other] of [
    // Old classes: CSS first, and the ones of today with the same names and the same corner.
    ['<div class="bg-gradient-to-br from-sky-400 via-rose-400 to-lime-400 p-4">', /background: linear-gradient\(to bottom right, #00bcff, #ff637e, #9ae600\)/, ['Tailwind', 'bg-linear-to-br/srgb from-sky-400 via-rose-400 to-lime-400']],
    ['background: linear-gradient(to top left in oklab, #000 20%, rgb(255 255 255 / 40%))', /^bg-linear-to-tl from-black from-20% to-white\/40 to-100%$/, ['One class', 'bg-[linear-gradient(to_top_left_in_oklab,#000000_20%,rgb(255_255_255_/_40%)_100%)]']],
    ['bg-linear-to-t from-black/60 to-transparent', /background: linear-gradient\(0deg, rgb\(0 0 0 \/ 60%\), rgb\(0 0 0 \/ 0%\)\)/, ['Tailwind', 'bg-linear-to-t from-black/60 to-black/0']],
    ['linear-gradient(90deg, red, orange, yellow, green)', /@utility gradient \{\n {2}background: linear-gradient\(90deg, #ff0000, #ffa500, #ffff00, #008000\);/, ['CSS', /\.gradient \{/]],
    ['h1 { background: linear-gradient(90deg in oklch, #7f22fe, #f6339a); background-clip: text; color: transparent }', /^bg-linear-to-r\/oklch from-violet-600 to-pink-500 bg-clip-text text-transparent/, ['CSS', /\.gradient-text \{/]],
    ['radial-gradient(circle at 20% 80%, #f00, transparent)', /^bg-radial-\[circle_at_20%_80%_in_srgb\] from-\[#ff0000\] to-\[#ff0000\]\/0\s*$/, ['CSS', /radial-gradient\(circle at 20% 80%/]],
  ] as const) {
    await field.fill(text);
    await expect.poll(() => code(page), { message: text }).toMatch(first);
    await press(page, other[0]);
    if (typeof other[1] === 'string') expect((await code(page)).trim(), text).toBe(other[1]); else expect(await code(page), text).toMatch(other[1]);
    await press(page, text.includes('gradient(') ? 'Tailwind' : 'CSS'); // what somebody chose stays for the next of its kind
  }
  const before = await code(page);
  await field.fill('linear-gradient(90deg, red, blu');
  await expect(status).toContainText('"blu" is not a color that can be read.');
  expect(await code(page)).toBe(before);
  expect(errors).toEqual([]);
  // Any colour of Tailwind is told by its own name, also one that a hex cannot hold.
  for (const { set } of TAILWIND_LOOKS) { const got = converted(classesFour(set)); expect('names' in got && [...new Set(Object.values(got.names).map((n) => `${n.how} ${n.name}`))].sort()).toEqual([...new Set(set.colours)].map((c) => `The same ${c}`).sort()); }
});

test('gradient pages: the steps are those of color-mix() and of the function on the page', async ({ page }) => {
  await open(page, 'color-steps');
  const list = async () => (await code(page)).trim().split('\n');
  const mine = await list();
  expect(mine).toHaveLength(7);
  // The function, as somebody would paste it.
  const js = await page.getByRole('region', { name: 'A function that mixes two colors in OKLab' }).innerText();
  expect(new Function(`${js}; return colors;`)()).toEqual(mine.map((c) => c.toLowerCase()));
  await maker(page).getByLabel('Last color, in any format').fill('#ffffff');
  await maker(page).getByRole('slider').fill('5');
  for (const blend of ['Even, OKLab', 'Vivid, OKLCH', 'Classic, sRGB']) {
    await press(page, blend);
    await press(page, 'HEX');
    const hexes = await list();
    expect(hexes).toHaveLength(5);
    await press(page, 'color-mix()');
    const mixes = [...(await code(page)).matchAll(/--step-\d: (.+);/g)].map((m) => m[1]);
    const other = await page.context().newPage();
    await other.setContent(`<body style="margin:0">${mixes.map((c) => `<div style="height:20px;background:${c}"></div>`).join('')}`);
    const drawn = await seen(other, mixes.map((_, i) => [50, i * 20 + 10]));
    await other.close();
    hexes.forEach((hex, i) => expect(far(drawn[i], hexToRgb(hex).map((v) => v * 255)), `${blend} ${hex} ${mixes[i]}`).toBeLessThanOrEqual(2));
  }
});

test('gradient pages: a button does under a real pointer what the one beside it shows', async ({ page }) => {
  await open(page, 'gradient-button');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const real = maker(page).getByRole('button', { name: 'Get started' }), shown = maker(page).locator('.is-over');
  const look = (el: HTMLElement) => { const s = getComputedStyle(el), b = getComputedStyle(el, '::before'); return [s.backgroundPosition, s.boxShadow, b.opacity, b.backgroundImage]; };
  for (const name of ['Slide', 'Deepen', 'Glow']) {
    await press(page, name);
    await maker(page).getByRole('textbox').first().hover();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    const want = await shown.evaluate(look);
    await expect.poll(() => real.evaluate(look), { message: `${name}, at rest` }).not.toEqual(want);
    if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) { await real.hover(); await expect.poll(() => real.evaluate(look), { message: `${name}, under the pointer` }).toEqual(want); }
  }
  // Words nobody can read are said to be so, and put right.
  await maker(page).getByLabel('First color, in any format').fill('#F59E0B');
  await maker(page).getByLabel('Last color, in any format').fill('#7C3AED');
  await expect(maker(page).getByRole('status').first()).toContainText('A label needs 4.5:1');
  await maker(page).getByRole('button', { name: /it enough$/ }).click();
  await expect(maker(page).getByRole('status').first()).toContainText('4.5:1 at worst.');
  await expect(maker(page).getByRole('button', { name: /it enough$/ })).toHaveCount(0);
});

test('gradient pages: it moves, stops when asked, and stands still for those who want less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 'animated-gradient');
  const sample = maker(page).locator('[data-sample]'), state = () => sample.evaluate((el) => el.getAnimations().map((a) => a.playState).join());
  for (const m of ['Back and forth', 'Round and round', 'Turning', 'Around a border']) {
    await press(page, m);
    await expect.poll(state, { message: m }).toBe('running');
  }
  await press(page, 'Pause');
  await expect.poll(state).toBe('paused');
  await press(page, 'Turning');
  await expect.poll(state).toBe('paused');
  await press(page, 'Play');
  await expect.poll(state).toBe('running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await listens(page);
  await expect(maker(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  expect(await state()).not.toContain('running');
  // Somebody who presses Play wants to see it. The code that is copied goes on asking first.
  await press(page, 'Play');
  await expect.poll(state).toBe('running');
  expect(await code(page)).toContain('@media (prefers-reduced-motion: no-preference)');
});

test('gradient pages: fit a small phone, and axe finds nothing on any of them, light or dark', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'axe reads the same page in every browser');
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const { slug } of GRADIENT_PAGES) for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize(colorScheme === 'light' ? { width: 320, height: 640 } : { width: 1280, height: 900 });
    await page.goto(at(slug));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), slug).toBeLessThanOrEqual(0);
    expect((await axe(page)).violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(' '))]), `${slug}, ${colorScheme}`).toEqual([]);
  }
});
