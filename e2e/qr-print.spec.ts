import { expect, test } from '@playwright/test';
import { stepsOf } from '../src/lib/path-steps';
import { epsOf, pdfOf, type Bitmap } from '../src/lib/print-files';
import { drawingOf } from '../src/tools/qr-code/drawing';
import { COLOURINGS, LOOKS } from '../src/tools/qr-code/looks';
import { pageOf } from '../src/tools/qr-code/print-code';
import { DEFAULTS, type Settings } from '../src/tools/qr-code/settings';
import { SIGNS, signOf } from '../src/tools/qr-code/signs';
import { imageTag, svgOf } from '../src/tools/qr-code/svg';
import { pageErrors, refusals } from './errors';
import { drawnPrint, openEps, openPdf, type PrintFile } from './print-file';
import { open, press, save } from './qr-maker';
import { png } from './qr-scanner';
import { pixelsIn, readPixels } from './read-qr';

// The PDF and the EPS for print shops: the outlines in them, their colors, and where one gets them.

const LINK = 'https://garden-cafe.example/menu', set = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULTS, words: { link: LINK }, ...more }), bytes = async (blob: Blob) => Buffer.from(await blob.arrayBuffer()), CM = 72 / 2.54;
/** How far two pictures of the same size are from each other: on average, and how many of 100 pixels are clearly another color. */
function apart(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  expect(a.length).toBe(b.length);
  let sum = 0, other = 0;
  for (let i = 0; i < a.length; i += 4) { const v = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += v; if (v > 90) other++; }
  return { mean: sum / (a.length / 4), other: (other / (a.length / 4)) * 100 };
}

test('qr print: an outline is the same in the four words of a printer', async ({ page }) => {
  await page.goto('/robots.txt');
  const code = drawingOf(LINK, set())!.code.size, looks = LOOKS.map((l) => { const d = drawingOf(LINK, set(l.set))!; return [l.name, d.body + d.marks, code] as const; });
  const all: (readonly [name: string, path: string, wide: number])[] = [
    ...looks, ...SIGNS.map(({ id }) => [id, (signOf(id) ?? []).join(''), 18] as const),
    ['lines, there and away', 'M10 10H50V40h-20v20H10zm50 0l30 10 0 40-20-10zM5 70 95 70 95 90 5 95', 100],
    ['curves', 'M10 50C10 10 50 10 50 50S90 90 90 50V95H10zM10 5q20 40 40 0t40 0v10H10z', 100], ['the same, away', 'm10 50c0-40 40-40 40 0s40 40 40 0v45h-80zM10 5q20 40 40 0', 100],
    ['a handle that has no curve before it', 'M10 10S50 90 90 10M10 60T90 60 90 90', 100],
    ['arcs, with their flags in a row', 'M20 20a10 10 0 0110-10h40a10 10 0 0110 10v20a10 10 0 01-10 10H30a10 10 0 01-10-10zM30 80a15 8 30 1 0 40 0A15 8 30 1 0 30 80zM75 90A10 10 0 0 1 95 90', 100],
    ['an arc that is too small', 'M10 50A5 5 0 0 1 90 50L50 90z', 100], ['numbers without a gap', 'M.5.5 99.5.5l-1e1 5e1-50-.5z', 100],
  ];
  expect(all.flatMap(([, path]) => stepsOf(path)).filter(([letter, ...v]) => !'MLCZ'.includes(letter) || !v.every(Number.isFinite))).toEqual([]);
  const worst = await page.evaluate((all) => all.map(({ name, path, steps, wide }) => {
    const draw = (d: string, rule: CanvasFillRule) => { const c = document.createElement('canvas'); c.width = c.height = 1200; const g = c.getContext('2d', { willReadFrequently: true })!; g.scale(1200 / wide, 1200 / wide); g.fill(new Path2D(d), rule); return g.getImageData(0, 0, 1200, 1200).data; };
    // How much of the shape is elsewhere, in 100 of it.
    return { name, off: Math.max(...(['nonzero', 'evenodd'] as const).map((rule) => { const a = draw(path, rule), b = draw(steps, rule); let off = 0, whole = 0; for (let i = 3; i < a.length; i += 4) { off += Math.abs(a[i] - b[i]); whole += a[i]; } return (off / whole) * 100; })) };
  }), all.filter(([, path]) => path).map(([name, path, wide]) => ({ name, path, steps: stepsOf(path).map(([l, ...v]) => l + v.join(' ')).join(''), wide })));
  expect(worst.length).toBeGreaterThan(30);
  // The browser makes short lines of both, so along a curve a pixel may be a little lighter or darker: the larger the picture, the less that is.
  expect(worst.filter((w) => !(w.off < 1))).toEqual([]);
});

/** A soft ball on nothing, wider than high: what somebody may put in the middle. */
const BALL = (() => {
  const width = 60, height = 40, rgb = new Uint8Array(width * height * 3), alpha = new Uint8Array(width * height), data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const i = y * width + x, c = [220 - x, 60 + y * 2, 180]; rgb.set(c, i * 3); alpha[i] = Math.round(255 * Math.min(1, Math.max(0, (19 - Math.hypot(x - 29.5, y - 19.5)) / 5))); data.set([...c, alpha[i]], i * 4); }
  return { bitmap: { width, height, rgb, alpha } satisfies Omit<Bitmap, 'box'>, file: png({ data, width, height }) };
})();

test('qr print: a PDF and an EPS look like the SVG, and are as wide as they should be', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/robots.txt');
  const cases: [string, Settings][] = [
    ...LOOKS.map((l): [string, Settings] => [l.name, set(l.set)]), ['a blend', set(COLOURINGS.find((c) => c.name === 'Aurora')!.set)], ['a blend from the middle', set({ ink: '#1D4ED8', second: '#DB2777', blend: 'radial' })],
    ['a sign', set({ sign: 'food', share: 0.26 })], ['on a plate', set({ sign: 'heart', badge: '#FFFFFF', ground: '#FDE68A', ink: '#7C2D12' })], ['marks of their own', set({ marks: '#DB2777', margin: 2 })],
    ['see-through', set({ ground: '#FACC15', veil: 0.7 })], ['nothing behind it', set({ clear: true })], ['black', set({ ink: '#000000' })], ['a picture', set({ sign: 'own', share: 0.3 })], ['a picture on a plate', set({ sign: 'own', badge: '#FACC15', share: 0.3, corners: 1 })],
  ], found: string[] = [];
  for (const [name, s] of cases) {
    const own = s.sign === 'own', d = drawingOf(LINK, s, own ? 1.5 : 1)!, sheet = pageOf(d, s, 5, 'Mã QR. Opens garden-cafe.example', own ? BALL.bitmap : undefined);
    const svg = svgOf(d, s, { sign: signOf(s.sign), own: own ? { ratio: 1.5, tag: imageTag(`data:image/png;base64,${BALL.file.toString('base64')}`) } : undefined, width: 600 }), drawn = await pixelsIn(page, Buffer.from(svg), 'image/svg+xml', 600);
    const pdf = openPdf(await bytes(await pdfOf(sheet))), files: [string, PrintFile][] = [['PDF', pdf]];
    // An EPS has no word for what can be seen through.
    if (!own && !s.veil) files.push(['EPS', openEps(await bytes(epsOf(sheet)))]);
    expect(pdf.title).toBe('Mã QR. Opens garden-cafe.example');
    for (const [kind, file] of files) {
      expect([file.wide, file.high].map((v) => +(v / CM).toFixed(3)), `${name}, ${kind}`).toEqual([5, 5]);
      const got = await drawnPrint(page, file, 600), { mean, other } = apart(got.data, drawn.data);
      if (mean > 1.2 || other > 0.05) found.push(`${name}, ${kind}: ${mean.toFixed(2)} apart, ${other.toFixed(2)} of 100 another color`);
      if (name === 'Classic' && readPixels(got.data, 600) !== LINK) found.push(`${name}, ${kind}: not read`);
    }
  }
  expect(found).toEqual([]);
});

test('qr print: black, white and gray are black ink alone, colors are not', async () => {
  const inks = async (s: Settings) => { const d = drawingOf(LINK, s)!, { words } = openPdf(await bytes(await pdfOf(pageOf(d, s, 3, 'x')))); return [...new Set(words.flatMap((w, i) => (w === 'setgray' ? [`gray ${words[i - 1]}`] : w === 'setrgbcolor' ? ['color'] : [])))]; };
  expect(await inks(set({ ink: '#000000' }))).toEqual(['gray 1', 'gray 0']);
  expect(await inks(set({ ink: '#000000', clear: true }))).toEqual(['gray 0']);
  expect(await inks(set({ ink: '#333333', ground: '#EEEEEE' }))).toEqual(['gray .933', 'gray .2']);
  expect(await inks(set())).toEqual(['gray 1', 'color']);
});

test('qr print: the tool makes a PDF as wide as the place asks for, with your logo in it', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/qr-code');
  const pick = (part: string, name: string) => page.getByRole('group', { name: part, exact: true }).getByRole('button', { name, exact: true }).click();
  await page.getByLabel('Logo to use').waitFor({ state: 'attached' });
  await page.getByRole('textbox', { name: 'Link', exact: true }).fill(LINK);
  await page.getByLabel('Logo to use').setInputFiles({ name: 'ball.png', mimeType: 'image/png', buffer: BALL.file });
  await expect(page.getByRole('main').getByRole('img', { name: /QR code/ }).locator('svg image')).toHaveCount(1);
  await pick('Format', 'PDF');
  const take = async () => { const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]); return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) }; };
  const wide = [];
  for (const place of ['In the hand', 'On a wall']) {
    await pick('Where people scan it', place);
    const { name, data } = await take(), pdf = openPdf(data), got = await drawnPrint(page, pdf, 700);
    expect(name).toBe('garden-cafe-example-menu-qr-code.pdf');
    expect(pdf.title).toBe('QR code. Opens garden-cafe.example/menu');
    expect(Object.values(pdf.pictures).map((p) => [p.width, p.height, !!p.alpha])).toEqual([[60, 40, true]]);
    expect(readPixels(got.data, 700), place).toBe(LINK);
    wide.push(pdf.wide / CM);
  }
  expect(wide[0]).toBeGreaterThan(2);
  expect(wide[1] / wide[0]).toBeGreaterThan(5);
  // A card has files of its own.
  await page.getByRole('checkbox', { name: 'Put it on a card' }).check();
  await expect(page.getByRole('group', { name: 'Format' }).getByRole('button')).toHaveText(['PNG', 'SVG']);
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr print: the page about SVG has the two for a print shop, as wide as the file says', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, 'svg-qr-code');
  const link = await page.locator('main .bg-card').first().getByLabel('Link').first().inputValue();
  for (const [size, cm] of [[null, 5], ['30 mm', 3], ['100 mm', 10]] as const) {
    if (size) await press(page, size);
    for (const kind of ['PDF', 'EPS'] as const) {
      const { name, data } = await save(page, `Download ${kind}`), file = (kind === 'PDF' ? openPdf : openEps)(data), got = await drawnPrint(page, file, 700);
      expect(name).toMatch(new RegExp(`-qr-code\\.${kind.toLowerCase()}$`));
      expect(+(file.wide / CM).toFixed(3), `${size}, ${kind}`).toBe(cm);
      expect(readPixels(got.data, 700), `${size}, ${kind}`).toBe(link);
    }
  }
  expect(errors).toEqual([]);
});
