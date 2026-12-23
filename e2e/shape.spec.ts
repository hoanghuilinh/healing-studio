import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { compile } from 'tailwindcss';
import { axe } from './axe';
import { pageErrors } from './errors';
import { hexToRgb } from '../src/engine/color';
import { SIDE, blobsOf } from '../src/tools/shape/blob';
import { outputOf, type Format } from '../src/tools/shape/code';
import type { Line, Point } from '../src/tools/shape/path';
import { BLOBS, DEFAULTS, DIVIDERS, EDGES, FILLS, PICTURES, isSettings, type BlobLook, type Divider, type Settings } from '../src/tools/shape/settings';
import { linesOf, twice, type Edge } from '../src/tools/shape/wave';

// Waves, layered pictures and blobs: the lines they are made of, the code that is given for them in every
// browser, and the tool itself.

const divider = (more: Partial<Divider>): Settings => ({ ...DEFAULTS, kind: 'divider', divider: { ...DEFAULTS.divider, ...more } });
const blob = (more: Partial<BlobLook>): Settings => ({ ...DEFAULTS, kind: 'blob', blob: { ...DEFAULTS.blob, ...more } });
const codeOf = (s: Settings, format: Format) => outputOf(s, format).code!;

/* ---------- lines ---------- */

/** Points along a line, `n` for each curve. */
function along(l: Line, n = 8): Point[] {
  const out: Point[] = [l.from];
  for (const piece of l.to) {
    const p = out[out.length - 1];
    if (piece.length === 1) { out.push(piece[0]); continue; }
    const [a, b, q] = piece;
    for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; out.push([0, 1].map((i) => u ** 3 * p[i] + 3 * u * u * t * a[i] + 3 * u * t * t * b[i] + t ** 3 * q[i]) as Point); }
  }
  return out;
}

test('waves: every edge goes from one side to the other, stays in its box, and can go on with itself', () => {
  const off: string[] = [], w = 1440, h = 200;
  for (const { id, most } of EDGES) for (const count of new Set([1, 2, 3, Math.ceil(most / 2), most].filter((n) => n <= most))) for (const uneven of [0, 0.5, 1]) for (const layers of [1, 3, 10]) for (let seed = 1; seed < 6; seed++) for (const mirror of [false, true]) {
    const e: Edge = { edge: id, count, uneven, layers, seed, mirror }, lines = linesOf(e, w, h), what = JSON.stringify(e);
    if (lines.length !== layers) off.push(`${what}: ${lines.length} layers`);
    for (const line of lines) {
      const ps = along(line), first = ps[0], last = ps[ps.length - 1];
      if (Math.abs(first[0]) > 0.01 || Math.abs(last[0] - w) > 0.01) off.push(`${what}: from ${first[0]} to ${last[0]}`);
      if (ps.some(([, y]) => !(y >= -0.01 && y <= h + 0.01))) off.push(`${what}: out of its box`);
      if (ps.some(([x], i) => i && x < ps[i - 1][0] - 0.01)) off.push(`${what}: turns back`);
      if (id === 'slant' || id === 'steps') continue;
      if (Math.abs(first[1] - last[1]) > 0.01) off.push(`${what}: ends ${last[1] - first[1]} lower than it began`);
      const long = along(twice(line, w)), again = long.slice(-ps.length);
      if (again.some(([x, y], i) => Math.abs(x - w - ps[i][0]) > 0.01 || Math.abs(y - ps[i][1]) > 0.01)) off.push(`${what}: is another one the second time`);
    }
  }
  expect(off.slice(0, 5)).toEqual([]);
});

test('blobs: each fills its square, and none crosses itself, also on its way into the next', () => {
  const crosses = (ps: Point[]) => {
    const side = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), n = ps.length - 1;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { const [a, b, c, d] = [ps[i], ps[i + 1], ps[j], ps[j + 1]]; if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true; }
    return false;
  };
  const between = (a: Line, b: Line, t: number): Line => { const m = (p: Point, q: Point): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return { from: m(a.from, b.from), to: a.to.map((piece, i) => piece.map((p, k) => m(p, b.to[i][k]))) }; };
  const off: string[] = [], all = [...BLOBS.map((b) => b.set), ...[3, 5, 8, 12].flatMap((points) => [0, 0.5, 1].flatMap((uneven) => [1, 2, 3, 4, 5].map((seed) => ({ points, uneven, seed }))))];
  for (const set of all) {
    const turns = blobsOf(set, 4), what = JSON.stringify(set);
    expect(turns[0], what).toEqual(blobsOf(set)[0]); // it starts as the one that stands still
    turns.forEach((l, i) => {
      const ps = along(l, 24), box = [0, 1].map((k) => [Math.min(...ps.map((p) => p[k])), Math.max(...ps.map((p) => p[k]))]), sides = box.map(([a, b]) => b - a);
      if (Math.abs(Math.max(...sides) - SIDE) > 1 || box.some(([a, b]) => a < -1 || b > SIDE + 1)) off.push(`${what}, ${i}: ${box}`);
      for (const t of [0, 0.25, 0.5, 0.75]) if (crosses(along(between(l, turns[(i + 1) % 4], t)))) off.push(`${what}, ${i}: crosses itself at ${t}`);
    });
  }
  expect(off).toEqual([]);
});

test('waves and blobs: settings from outside are looked at', () => {
  const all: Settings[] = [...DIVIDERS.map((d) => divider(d.set)), ...PICTURES.map((p) => ({ ...DEFAULTS, picture: { ...DEFAULTS.picture, ...p.set } })), ...BLOBS.map((b) => blob(b.set))];
  expect(all.every((s) => isSettings(JSON.parse(JSON.stringify(s))))).toBe(true);
  const { divider: d, picture: p, blob: b } = DEFAULTS;
  for (const broken of [null, {}, { ...DEFAULTS, kind: 'other' }, { ...DEFAULTS, divider: { ...d, count: 1e9 } }, { ...DEFAULTS, divider: { ...d, layers: 2.5 } }, { ...DEFAULTS, divider: { ...d, above: 'red;} body{display:none' } }, { ...DEFAULTS, picture: { ...p, colours: ['#FFFFFF'] } }, { ...DEFAULTS, picture: { ...p, tall: NaN } }, { ...DEFAULTS, blob: { ...b, points: 2 } }, { ...DEFAULTS, blob: { ...b, fill: 'video' } }]) expect(isSettings(broken), JSON.stringify(broken)).toBe(false);
});

/* ---------- the code, in this browser ---------- */

interface Shot { w: number; k: number; at: (x: number, y: number) => number[] }
/** What is on screen, in pixels of the device: `k` of them to one of the page. */
async function shot(page: Page, scale: 'css' | 'device' = 'css'): Promise<Shot> {
  const png = (await page.screenshot({ scale })).toString('base64'), wide = page.viewportSize()!.width;
  const [w, bytes] = await page.evaluate(async (src) => {
    const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d')!; x.drawImage(i, 0, 0);
    const { data } = x.getImageData(0, 0, c.width, c.height);
    let s = ''; for (let k = 0; k < data.length; k += 0x8000) s += String.fromCharCode(...data.subarray(k, k + 0x8000));
    return [c.width, btoa(s)] as const;
  }, png);
  const data = Buffer.from(bytes, 'base64');
  return { w, k: w / wide, at: (x, y) => { const i = (Math.round(y) * w + Math.round(x)) * 4; return [data[i], data[i + 1], data[i + 2]]; } };
}
const far = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const rgb = (hex: string) => hexToRgb(hex).map((v) => v * 255);
const asUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const PAPER = '#FFF4E6', NIGHT = '#1D1147', TALL = 240;
/** Two sections with every ready divider between them, one page under the other. `way`: which code draws it. */
async function sections(page: Page, way: 'html' | 'moving' | 'css' | 'tailwind' | 'svg', start = 60) {
  const css: string[] = [], cases = await Promise.all(DIVIDERS.map(async ({ set }, i) => {
    const s = divider({ ...set, above: PAPER, below: NIGHT, moves: way === 'moving' });
    let body: string, name = '';
    if (way === 'svg') body = `<div style="height:${start}px;background:${PAPER}"></div><img style="display:block;width:100%;height:clamp(${set.height * 0.4}px,${set.height / 14.4}vw,${set.height}px)" src="${asUrl(codeOf(s, 'svg'))}"><div style="height:${TALL}px;background:${NIGHT}"></div>`;
    else if (way === 'html' || way === 'moving') {
      const code = codeOf(s, 'html'), style = code.match(/<style>([\s\S]*)<\/style>/)![1];
      name = code.match(/class="([\w-]+)"/)![1];
      css.push(style.replaceAll(name, `c${i}`));
      body = `<div style="height:${start}px;background:${PAPER}"></div>${code.replace(/<style>[\s\S]*<\/style>/, '').replaceAll(name, `c${i}`)}<div style="height:${TALL}px;background:${NIGHT}"></div>`;
    } else {
      let code = codeOf(s, way);
      if (way === 'tailwind') { name = code.match(/@utility ([\w-]+)/)![1]; code = (await compile(`${code}\n@tailwind utilities;`)).build([name]); } else name = code.match(/^\.([\w-]+)/)![1];
      css.push(code.replaceAll(name, `c${i}`));
      const edge = `clamp(${set.height * 0.4}px,${set.height / 14.4}vw,${set.height}px)`, on = (up: boolean) => (up === set.hangs ? `class="c${i}"` : '');
      body = `<div ${on(true)} style="${set.hangs ? '' : `padding-bottom:${edge};`}min-height:${start}px;box-sizing:content-box;background:${PAPER}"></div><div ${on(false)} style="${set.hangs ? `padding-top:${edge};` : ''}min-height:${TALL}px;box-sizing:content-box;background:${NIGHT}"></div>`;
    }
    return `<div style="position:absolute;left:0;right:0;top:${i * TALL}px;height:${TALL}px;overflow:hidden">${body}</div>`;
  }));
  await page.setViewportSize({ width: 720, height: TALL * DIVIDERS.length });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setContent(`<!doctype html><style>body{margin:0;background:#0f0}${css.join('\n')}</style><body>${cases.join('')}`);
  await expect.poll(() => page.evaluate(() => [...document.images].every((i) => i.complete))).toBe(true);
}

test('section dividers: HTML, moving HTML, a CSS class, Tailwind and SVG draw the same edge', async ({ page }) => {
  const shots: Record<string, Shot> = {}, off: string[] = [];
  for (const way of ['svg', 'html', 'moving', 'css', 'tailwind'] as const) { await sections(page, way); shots[way] = await shot(page); }
  for (const [i, { name }] of DIVIDERS.entries()) for (const [way, up] of [['html', 1], ['moving', 1], ['css', 0], ['tailwind', 0]] as const) {
    // One pixel higher in the HTML, which reaches over both sections. What differs is only the edge itself.
    let other = 0, all = 0;
    for (let y = 40; y < 200; y += 3) for (let x = 2; x < 720; x += 3) { all++; if (far(shots.svg.at(x, i * TALL + y), shots[way].at(x, i * TALL + y - up)) > 60) other++; }
    if (other / all > 0.012) off.push(`${name} as ${way}: ${((other / all) * 100).toFixed(1)}% of it is another color`);
  }
  expect(off).toEqual([]);
});

// Where a height ends between two pixels, a thin line in the wrong colour used to be the mark of such dividers.
test('section dividers: no thin line between the sections, wherever their edges fall', async ({ page }) => {
  const off: string[] = [], hidden = (c: number[]) => far(c, [0, 255, 0]) < 90; // the page behind the sections
  for (const way of ['html', 'moving', 'css'] as const) for (const start of [60.4, 47.7]) {
    await sections(page, way, start);
    const s = await shot(page, 'device');
    for (const [i, { name, set }] of DIVIDERS.entries()) {
      const want = rgb(set.hangs ? PAPER : NIGHT), edge = Math.max(set.height * 0.4, set.height / 2), at = (i * TALL + start + (set.hangs ? 0 : edge - (way === 'css' ? 0 : 2))) * s.k, on = set.hangs ? -1 : 1;
      let line = '';
      for (let x = 1; x < s.w - 1 && !line; x += 3) for (let k = -4; k <= 6; k++) {
        const y = Math.round(at) + k * on, c = s.at(x, y), same = (n: number) => far(s.at(x, n), want) < 8;
        // Its own colour on both sides of it, or inside the section: another one there is a line.
        if (hidden(c) || (far(c, want) > 24 && same(y - on) && same(y - 2 * on) && same(y + 3 * on))) { line = `${name} as ${way}, from ${start}: ${c} at ${x},${y - i * TALL * s.k}`; break; }
      }
      if (line) off.push(line);
    }
  }
  expect(off).toEqual([]);
});

test('blobs: the CSS and the SVG are the same shape, still and halfway through', async ({ page }) => {
  const photo = asUrl('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#C2306B"/></svg>');
  // Except for an outline that moves: in CSS that is a picture, with a clock of its own.
  const cases = [BLOBS[6], BLOBS[10]].flatMap((b) => FILLS.flatMap((f) => (f.id === 'outline' ? [false] : [false, true]).map((moves) => ({ name: `${b.name}, ${f.label}${moves ? ', moving' : ''}`, moves, s: blob({ ...b.set, fill: f.id, moves, colour: '#C2306B', second: '#2A114B', line: 24 }) }))));
  await page.setViewportSize({ width: 640, height: cases.length * 200 });
  await page.setContent(`<!doctype html><style>body{margin:0;background:#fff}img,i{display:block}${cases.map(({ s }, i) => codeOf(s, 'css').replace(/\.blob\b/g, `.b${i}`).replace(/(@keyframes|animation:) blob\b/g, `$1 b${i}`)).join('\n')}</style><body>${cases.map(({ s }, i) => `<div style="position:absolute;top:${i * 200 + 10}px;display:flex;gap:20px">${s.blob.fill === 'photo' ? `<img class="b${i}" style="width:180px" src="${photo}">` : `<i class="b${i}" style="width:180px"></i>`}<span style="width:180px;height:180px">${codeOf(s, 'svg').replace('width="600" height="600"', 'width="180" height="180"').replaceAll(`blob-${s.blob.seed}`, `blob-${i}`)}</span></div>`).join('')}`);
  // Both at the same moment, a good way into the second shape.
  await page.evaluate(() => { document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 5600; }); document.querySelectorAll('svg').forEach((s) => { s.pauseAnimations(); s.setCurrentTime(5.6); }); });
  await page.waitForTimeout(200);
  const s = await shot(page), off: string[] = [];
  cases.forEach(({ name }, i) => {
    let other = 0, ink = 0;
    for (let y = 0; y < 180; y += 2) for (let x = 0; x < 180; x += 2) { const a = s.at(x, i * 200 + 10 + y), b = s.at(x + 200, i * 200 + 10 + y); if (far(a, [255, 255, 255]) > 60) ink++; if (far(a, b) > 70) other++; }
    if (ink < 300 || other > ink * 0.045) off.push(`${name}: ${other} of ${ink}`);
  });
  expect(off).toEqual([]);
});

/* ---------- the tool ---------- */

const press = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true }).click();
const code = (page: Page) => page.getByRole('region', { name: / code$/ }).innerText();
const shape = (page: Page, name: string) => page.getByRole('complementary', { name: 'Shapes' }).getByRole('button', { name, exact: true });
async function open(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tools/shape');
  await expect(page.getByRole('heading', { level: 1, name: 'Waves and blobs' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'HTML code' })).toBeVisible();
}
async function paint(page: Page, field: string, hex: string) {
  await page.getByRole('button', { name: new RegExp(`^${field} color`) }).click();
  const picker = page.getByRole('dialog', { name: 'Edit color' });
  await picker.getByRole('textbox').fill(hex);
  await page.keyboard.press('Escape');
  await expect(picker).toBeHidden();
}
async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
/** The size of a picture, and its colours at places given as parts of it: red, green, blue and how solid. */
const read = (page: Page, data: Buffer, places: [number, number][]) => page.evaluate(async ([b64, at]) => {
  const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
  const c = document.createElement('canvas'), w = c.width = img.naturalWidth, h = c.height = img.naturalHeight, g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  return { w, h, at: at.map(([x, y]) => [...g.getImageData(Math.floor(x * w), Math.floor(y * h), 1, 1).data]) };
}, [data.toString('base64'), places] as const);

test('section divider: shapes keep the colors, colors keep the shape, and a photo can lie behind', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page);
  await paint(page, 'Above', '#FFF4E6');
  await paint(page, 'Below', '#5B2A86');
  await page.waitForTimeout(450); // a step of its own for Undo
  expect(await code(page)).toMatch(/--above: #FFF4E6;\s+--below: #5B2A86;/);
  await expect(shape(page, 'Swell')).toHaveAttribute('aria-pressed', 'true');
  await shape(page, 'Paint').click();
  expect(await code(page)).toMatch(/class="drip-divider"[\s\S]*--above: #FFF4E6;\s+--below: #5B2A86;/);
  await expect(page.getByRole('img', { name: 'Paint between two sections of a page, on a computer and on a phone' })).toBeVisible();
  await page.getByRole('button', { name: /^Undo/ }).click();
  expect(await code(page)).toContain('class="wave-divider"');
  // A slant has no waves to count, and cannot go on for ever.
  const main = page.getByRole('main');
  await expect(main.getByRole('slider', { name: 'Waves' })).toBeVisible();
  await expect(main.getByRole('checkbox', { name: 'It moves' })).toBeVisible();
  await shape(page, 'Slant').click();
  await expect(main.getByRole('slider', { name: 'Waves' })).toHaveCount(0);
  await expect(main.getByRole('checkbox', { name: 'It moves' })).toHaveCount(0);
  await expect(main.getByRole('button', { name: 'New arrangement' })).toHaveCount(0); // it would change nothing
  await main.getByRole('button', { name: 'Swap colors' }).click();
  expect(await code(page)).toMatch(/--above: #5B2A86;\s+--below: #FFF4E6;/);
  // Over a photo: its own colour is gone from the code, and the divider lies over the section.
  await main.getByRole('checkbox', { name: 'Nothing above' }).check();
  await expect(main.getByRole('button', { name: /^Above color/ })).toBeDisabled();
  expect(await code(page)).not.toContain('--above');
  expect(await code(page)).toContain('margin: calc(-1 * var(--height)) 0 -1px;');
  await main.getByRole('checkbox', { name: 'It hangs down' }).check();
  await expect(main.getByRole('checkbox', { name: 'Nothing below' })).toBeChecked();
  await expect(main.getByRole('button', { name: /^Below color/ })).toBeDisabled();
  await expect(main.getByRole('button', { name: /^Above color/ })).toBeEnabled();
  await press(page, 'Format', 'React');
  expect(await code(page)).toMatch(/export function SlantDivider\(\{ above = '#5B2A86' \}: \{ above\?: string \}\)/);
  await press(page, 'Format', 'PNG');
  const { name, data } = await save(page), png = await read(page, data, [[0.02, 0.05], [0.98, 0.95]]);
  expect(name).toBe('slant-divider.png');
  expect([png.w, png.h]).toEqual([2880, 280]);
  // One corner is the section, the other lets through what is behind.
  expect(png.at.map((c) => c[3]).sort((a, b) => a - b)).toEqual([0, 255]);
  await page.reload();
  await press(page, 'Format', 'React');
  expect(await code(page)).toContain("export function SlantDivider({ above = '#5B2A86' }");
  expect(errors).toEqual([]);
});

test('layered background: from two to five colors, sizes, and twice the pixels', async ({ page }) => {
  await open(page);
  await press(page, 'Make a', 'Background');
  const colours = page.getByRole('region', { name: 'Colors', exact: true }), rows = colours.getByRole('listitem');
  await expect(rows).toHaveCount(3);
  await colours.getByRole('button', { name: 'Add color' }).click();
  await colours.getByRole('button', { name: 'Add color' }).click();
  await expect(rows).toHaveCount(5);
  await expect(colours.getByRole('button', { name: 'Add color' })).toHaveCount(0);
  for (let i = 0; i < 3; i++) await colours.getByRole('button', { name: 'Remove behind color' }).click();
  await expect(rows).toHaveCount(2);
  await expect(colours.getByRole('button', { name: /^Remove/ })).toHaveCount(0);
  await press(page, 'Ready colors', 'Lagoon');
  await expect(rows).toHaveCount(3);
  await press(page, 'Size', 'Phone');
  await press(page, 'Pixels', '2160×3840');
  const { name, data } = await save(page), png = await read(page, data, [[0.5, 0.01], [0.5, 0.99]]);
  expect(name).toBe('layered-waves-2160x3840.png');
  expect([png.w, png.h]).toEqual([2160, 3840]);
  expect(png.at).toEqual([[0xE3, 0xF8, 0xF5, 255], [0x0F, 0x36, 0x40, 255]]);
  await colours.getByRole('button', { name: 'Front to back' }).click();
  await press(page, 'Format', 'SVG');
  const svg = await code(page);
  expect(svg).toContain('viewBox="0 0 1080 1920"');
  expect(svg).toMatch(/<rect [^>]*fill="#0F3640"[\s\S]*fill="#E3F8F5"[^>]*>\s*<\/svg>/);
  // Shuffle takes another shape and other colors.
  await page.getByRole('banner').getByRole('button', { name: 'Shuffle' }).click();
  expect(await code(page)).not.toContain('fill="#0F3640"/>\n<path');
  await expect(rows).not.toHaveCount(0);
});

test('blob: a photo of your own, cut out; its picture first, the shape as a mask', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page);
  await press(page, 'Make a', 'Blob');
  await expect(page.getByRole('region', { name: 'SVG code' })).toContainText('linearGradient');
  await press(page, 'Fill', 'Photo');
  await expect(page.getByRole('group', { name: 'Format', exact: true }).getByRole('button', { name: 'PNG' })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('input[type=file]').setInputFiles({ name: 'red.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#C81D4E"/></svg>') });
  await expect(page.getByText(/^red, \d+×\d+\. It never leaves your device\.$/)).toBeVisible();
  const { name, data } = await save(page), png = await read(page, data, [[0.01, 0.99], [0.5, 0.5]]);
  expect(name).toBe('blob.png');
  expect([png.w, png.h]).toEqual([1200, 1200]);
  expect(png.at[0][3]).toBe(0);
  expect(png.at[1]).toEqual([0xC8, 0x1D, 0x4E, 255]);
  await press(page, 'Format', 'CSS');
  expect(await code(page)).toMatch(/aspect-ratio: 1;\s+object-fit: cover;[\s\S]*mask: var\(--shape\)/);
  // The photo stays on this page: neither the draft nor a link has it.
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toMatch(/blob:|data:image|red/);
  expect(errors).toEqual([]);
});

test('waves and blobs move, stop, and stand still at first for people who ask for less motion', async ({ page }) => {
  await open(page);
  const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length), box = page.getByRole('checkbox', { name: 'It moves' });
  expect(await moving()).toBe(0);
  await box.check();
  await expect.poll(moving).toBe(6); // three layers on two pages
  expect(await code(page)).toMatch(/animation: wave-divider 14s linear infinite;[\s\S]*prefers-reduced-motion/);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect.poll(moving).toBe(0);
  await press(page, 'Make a', 'Blob');
  await expect(page.getByRole('button', { name: 'Pause' })).toHaveCount(0); // each keeps its own settings
  await box.check();
  const path = page.getByRole('img', { name: /, a blob$/ }).locator('path').first(), now = () => path.evaluate((p) => { const b = (p as SVGPathElement).getBBox(); return `${b.x.toFixed(1)} ${b.y.toFixed(1)}`; });
  const start = await now();
  await expect.poll(now).not.toBe(start);
  await expect(page.getByRole('region', { name: 'SVG code' })).toContainText('<animate attributeName="d"');
  // The draft comes back moving; with less motion asked for, it waits for a press.
  await page.waitForTimeout(450);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  const still = await now();
  await page.waitForTimeout(500);
  expect(await now()).toBe(still);
  await page.getByRole('button', { name: 'Play' }).click();
  await expect.poll(now).not.toBe(still);
});

test('waves and blobs: no accessibility errors, on a screen and on a phone', async ({ page }) => {
  await open(page);
  const look = async (what: string) => expect((await axe(page)).violations.map((v) => `${what}: ${v.id} ${v.nodes[0].target}`)).toEqual([]);
  await page.getByRole('checkbox', { name: 'Nothing above' }).check();
  await look('divider over a photo');
  await press(page, 'Make a', 'Background');
  await look('background');
  await press(page, 'Make a', 'Blob');
  await press(page, 'Fill', 'Outline');
  await look('blob');
  await page.setViewportSize({ width: 375, height: 740 });
  for (const tab of ['Shapes', 'Adjust', 'Colors', 'Export']) {
    await press(page, 'Panels', tab);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), tab).toBeLessThanOrEqual(0);
    await look(tab);
  }
});

test('waves and blobs: the sample in the tool is what the code draws', async ({ page }) => {
  const sample = readFileSync('src/tools/shape/stage.tsx', 'utf8');
  expect(sample).toContain("from './code'"); // both from the same layers
  await open(page);
  const drawn = await page.getByRole('img', { name: /^Swell between/ }).locator('path').first().getAttribute('d'), given = (await code(page)).match(/<path d="([^"]+)"/)![1];
  expect(drawn).toBe(given);
});
