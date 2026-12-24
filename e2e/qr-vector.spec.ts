import { expect, test, type Page } from '@playwright/test';
import { MAIL, MAIL_CODE } from '../src/data/qr-sample';
import { codeOf, encode, type Code } from '../src/tools/qr-code/encode';
import { factsOf } from '../src/tools/qr-code/facts';
import { mapOf, put, readCodes, type Pixels, type Point } from '../src/tools/qr-code/read';
import { tracedOf } from '../src/tools/qr-code/trace';
import { ROOM, drawnAnew } from '../src/tools/qr-code/traced';
import { WIDE, sayWide } from '../src/tools/qr-code/sizes';
import { pageErrors, refusals } from './errors';
import { photo, type Shot } from './photo';
import { open } from './qr-maker';
import { drawnPrint, openEps, openPdf } from './print-file';
import { choose, codes, give, outside, picture, png, scanner, status } from './qr-scanner';
import { pixelsIn } from './read-qr';

// The page that turns a picture of a code into a drawing of the very same one. Its reader: qr-read.spec.ts; what is in a PDF: qr-print.spec.ts.

const HERE = 'qr-code-to-vector', LINK = 'https://garden-cafe.example/menu', CM = 72 / 2.54;
/** Not as we would make it: a level that wastes room, and a pattern of somebody else's choice. */
const ODD = encode(LINK, 'L', { raise: false, mask: 5 })!;

/** Read, measured and drawn as the worker of the page does it. */
function traced(pixels: Pixels) {
  const [read] = readCodes(pixels), code = codeOf(read.data, read.version, read.level, read.mask);
  return { code, traced: tracedOf(pixels, code, factsOf(pixels, read, code)) };
}
/** The same picture in a mirror, and with light and dark changed for each other. */
const flipped = ({ data, width, height }: Pixels): Pixels => { const out = new Uint8ClampedArray(data.length); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) out.set(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4), (y * width + width - 1 - x) * 4); return { data: out, width, height }; };
const turned = ({ data, width, height }: Pixels): Pixels => ({ data: data.map((v, i) => (i % 4 === 3 ? v : 255 - v)), width, height });
/** Which squares are dark in a picture of a code that lies straight in it, `room` squares from its edges. */
const squaresOf = ({ data, width }: Pixels, size: number, room: number) => Uint8Array.from({ length: size * size }, (_, i) => { const at = (n: number) => Math.floor(((n + room + 0.5) * width) / (size + room * 2)), k = (at(Math.floor(i / size)) * width + at(i % size)) * 4; return +(data[k] + data[k + 1] + data[k + 2] < 384); });

test('qr vector: the same squares, whatever the picture is like', () => {
  const plain: Shot = { px: 5, blur: 0.4, turned: [12, -16, 8] }, same = drawnAnew(ODD), cases: [string, Pixels, Partial<{ mirrored: boolean; hidden: boolean }>?][] = [
    ['a photo', photo(ODD, plain)], ['small and blurred', photo(ODD, { px: 2.6, blur: 0.5 })], ['on its side', photo(ODD, { ...plain, turned: [6, 10, 95] })], ['in a shadow', photo(ODD, { ...plain, shade: 0.35 })],
    ['light on dark', turned(photo(ODD, plain))], ['in a mirror', flipped(photo(ODD, plain)), { mirrored: true }], ['with something on it', photo(ODD, { px: 8, blur: 0.1, noise: 0, cover: [0.5, 0.5, 0.58, 0.58] }), { hidden: true }],
  ];
  for (const [what, pixels, { mirrored = false, hidden = false } = {}] of cases) {
    const { code, traced: t } = traced(pixels);
    expect([code.level, code.mask, code.size], what).toEqual(['L', 5, ODD.size]);
    expect([t.body, t.marks, t.mirrored], what).toEqual([same.body, same.marks, mirrored]);
    // Along the edge of a shadow, and in a blur, a square may look like something else.
    if (!/shadow|blurred/.test(what)) expect(t.mended > 0, `${what}: ${t.mended} put right`).toBe(hidden);
  }
  // The picture beside it is laid flat: every square of the code stands where it stands in the drawing.
  for (const [what, pixels] of cases.filter(([w]) => !/blurred|light|something|shadow/.test(w))) {
    const { traced: { flat } } = traced(pixels);
    if (typeof flat === 'string') throw new Error('no pixels');
    const seen = squaresOf({ data: flat.data, width: flat.side, height: flat.side }, ODD.size, ROOM);
    expect(seen.reduce((n, v, i) => n + +(v !== ODD.dark[i]), 0), what).toBeLessThan(ODD.size * ODD.size * 0.01);
  }
});

test('qr vector: the picture it begins with is read as the page says', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page, HERE);
  const file = await (await page.request.get(MAIL.src)).body(), { w, h, data, width, height } = await pixelsIn(page, file, 'image/jpeg'), [read, ...more] = readCodes({ data, width, height }), corners = read.corners.map(([x, y]): Point => [x / width, y / height]);
  expect([w, h, more.length]).toEqual([MAIL.width, MAIL.height, 0]);
  expect([read.text, read.version, read.level, read.mask, read.inverted]).toEqual([MAIL_CODE.text, MAIL_CODE.version, MAIL_CODE.level, MAIL_CODE.mask, MAIL_CODE.inverted]);
  corners.forEach((p, i) => p.forEach((v, k) => expect(Math.abs(v - MAIL_CODE.corners[i][k]), `corner ${i}`).toBeLessThan(0.02)));
  // The page shows the file itself as the flat picture: the code lies straight in it, with the same room around it as in the drawing.
  const place = mapOf([[-ROOM, -ROOM], [29 + ROOM, -ROOM], [29 + ROOM, 29 + ROOM], [-ROOM, 29 + ROOM]], [[0, 0], [1, 0], [1, 1], [0, 1]])!;
  corners.forEach((p, i) => { const [x, y] = put(place, ...([[0, 0], [29, 0], [29, 29], [0, 29]] as Point[])[i]); expect(Math.hypot(p[0] - x, p[1] - y)).toBeLessThan(0.025); });
  await expect(status(page)).toHaveText('A sample, as small as pictures come by mail. Choose a picture to draw yours.');
  const said = await codes(page).innerText();
  await choose(page, { name: 'mail.jpg', mimeType: 'image/jpeg', buffer: file });
  await expect(status(page)).toHaveText('1 QR code in this picture');
  expect(await codes(page).innerText()).toBe(said);
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

const save = (page: Page, kind: string) => codes(page).first().getByRole('button', { name: `Download ${kind}`, exact: true }).click();
async function take(page: Page, kind: string) {
  const [file] = await Promise.all([page.waitForEvent('download'), save(page, kind)]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
/** The code in each of the four files, as our own reader finds it, and how wide the file is in centimeters. */
async function inFiles(page: Page): Promise<Record<string, { name: string; cm?: number; pixels: Pixels }>> {
  const svg = await take(page, 'SVG'), pdf = await take(page, 'PDF'), eps = await take(page, 'EPS'), image = await take(page, 'PNG'), print = openPdf(pdf.data), plain = openEps(eps.data);
  return {
    svg: { name: svg.name, cm: Number(/<svg[^>]* width="([\d.]+)cm"/.exec(svg.data.toString())![1]), pixels: await pixelsIn(page, svg.data, 'image/svg+xml', 700) },
    pdf: { name: pdf.name, cm: print.wide / CM, pixels: await drawnPrint(page, print, 700) },
    eps: { name: eps.name, cm: plain.wide / CM, pixels: await drawnPrint(page, plain, 700) },
    png: { name: image.name, pixels: await pixelsIn(page, image.data, 'image/png') },
  };
}
const same = (pixels: Pixels, code: Code, room: number) => expect(Array.from(squaresOf(pixels, code.size, room))).toEqual(Array.from(code.dark));

test('qr vector: a photo becomes the same code in four files, as wide as it says', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = pageErrors(page), refused = refusals(page);
  await open(page, HERE);
  const sent = outside(page), one = codes(page).first();
  await choose(page, { name: 'photo.png', mimeType: 'image/png', buffer: png(photo(ODD, { px: 5, blur: 0.4, turned: [14, -18, 9] })) });
  await expect(status(page)).toHaveText('1 QR code in this picture');
  await expect(one.getByRole('heading')).toHaveText(`The same ${ODD.size} × ${ODD.size} squares, with sharp edges`);
  await expect(one.getByText('Opens garden-cafe.example')).toBeVisible();
  await expect(one.getByText('Also with the same pattern and the same repair, level L.')).toBeVisible();
  for (const [kind, { name, cm, pixels }] of Object.entries(await inFiles(page))) {
    expect(name).toBe(`garden-cafe-example-qr-code.${kind}`);
    same(pixels, ODD, ROOM);
    if (cm) await expect(one.getByRole('slider', { name: 'Width on paper' }), kind).toHaveAttribute('aria-valuetext', sayWide(+cm.toFixed(3)));
  }
  // Other colors, no room, another width: all four follow.
  await one.getByRole('group', { name: 'Room around it' }).getByRole('button', { name: 'None' }).click();
  await one.getByLabel('Color of the squares, in any format').fill('#1D4ED8');
  await one.getByRole('slider', { name: 'Width on paper' }).fill(String(WIDE.indexOf(10)));
  await expect(one.getByText('Read from up to')).toBeVisible();
  const after = await inFiles(page);
  for (const [kind, { cm, pixels }] of Object.entries(after)) {
    same(pixels, ODD, 0);
    if (cm) expect(+cm.toFixed(3), kind).toBe(10);
    // In the middle of the first corner mark.
    const k = Math.floor((3.5 / ODD.size) * pixels.width) * (pixels.width + 1) * 4;
    expect(Array.from(pixels.data.slice(k, k + 3)), kind).toEqual([0x1d, 0x4e, 0xd8]);
  }
  await one.getByRole('group', { name: 'Background' }).getByRole('button', { name: 'None' }).click();
  expect((await take(page, 'SVG')).data.toString()).not.toMatch(/fill="#FFFFFF"/i);
  expect(openPdf((await take(page, 'PDF')).data).words.filter((w) => w === 'fill' || w === 'eofill')).toHaveLength(2);
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr vector: the edge between the picture and the drawing is pulled with the mouse and with keys', async ({ page }) => {
  await open(page, HERE);
  const edge = page.getByRole('slider', { name: 'The edge between your picture and the drawing' }), clip = () => codes(page).first().locator('div[style*="clip-path"]').evaluate((el) => (el as HTMLElement).style.clipPath);
  await expect(edge).toHaveAttribute('aria-valuetext', 'The drawing covers 50 of 100');
  await edge.scrollIntoViewIfNeeded();
  const box = (await codes(page).first().locator('div').first().boundingBox())!, y = box.y + box.height * 0.3;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, y, { steps: 6 });
  await page.mouse.up();
  // It follows the pointer, to a pixel or two.
  expect(Math.abs(Number(await edge.inputValue()) - 20)).toBeLessThanOrEqual(1);
  expect(await clip()).toContain(`${await edge.inputValue()}%`);
  await edge.press('Home');
  await expect(edge).toHaveAttribute('aria-valuetext', 'The drawing covers 100 of 100');
  await edge.press('ArrowRight');
  expect(await clip()).toContain('1%');
});

test('qr vector: says what was wrong with the picture, and when a new code is the better one', async ({ page }) => {
  await open(page, HERE);
  const one = codes(page).first(), dark = photo(encode(LINK, 'H')!, { px: 6, blur: 0.2, cover: [0.5, 0.5, 0.6, 0.6] });
  await choose(page, { name: 'dark.png', mimeType: 'image/png', buffer: png(flipped(turned(dark))) });
  await expect(status(page)).toHaveText('1 QR code in this picture');
  await expect(one.getByText(/\d+ of them were blurred or hidden in the picture, and are put right\. It was light on dark\. Here it is dark on light, as every scanner reads it\. It was mirrored in the picture, and is turned back\./)).toBeVisible();
  // At a level that needs more squares than ours would.
  const small = encode(LINK, 'M')!.size, large = encode(LINK, 'H')!.size;
  expect(large).toBeGreaterThan(small);
  await expect(one.getByText(`the same text fits into ${small} × ${small} squares`)).toBeVisible();
  await one.getByRole('link', { name: 'Make a new one' }).click();
  await page.waitForURL(/\/tools\/qr-code#s=/);
  await expect(page.getByRole('textbox', { name: 'Link', exact: true })).toHaveValue(LINK);
});

test('qr vector: dropped and pasted, two in one picture, none, and a file that is no picture', async ({ page }) => {
  await open(page, HERE);
  await give(page, 'drop', picture(LINK));
  await expect(codes(page).getByText('Opens garden-cafe.example')).toBeVisible();
  await give(page, 'paste', picture('Hello from the clipboard'));
  await expect(codes(page).getByText('Shows a text')).toBeVisible();
  // Two beside each other: each has its own files.
  const [a, b] = [LINK, 'https://example.com/second'].map((t) => photo(encode(t, 'M')!, { px: 5, blur: 0.2, noise: 1, turned: [0, 0, 0] })), width = a.width + b.width, height = Math.max(a.height, b.height), data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (const [from, x] of [[a, 0], [b, a.width]] as const) for (let y = 0; y < from.height; y++) data.set(from.data.subarray(y * from.width * 4, (y + 1) * from.width * 4), (y * width + x) * 4);
  await choose(page, { name: 'two.png', mimeType: 'image/png', buffer: png({ data, width, height }) });
  await expect(status(page)).toHaveText('2 QR codes in this picture');
  await expect(codes(page)).toHaveCount(2);
  await expect(codes(page).nth(1).getByRole('heading')).toHaveText(/^Code 2: The same 25 × 25 squares/);
  const { name } = await (async () => { const [file] = await Promise.all([page.waitForEvent('download'), codes(page).nth(1).getByRole('button', { name: 'Download SVG' }).click()]); return { name: file.suggestedFilename() }; })();
  expect(name).toBe('example-com-qr-code.svg');
  await choose(page, { name: 'wall.png', mimeType: 'image/png', buffer: png(photo({ size: 21, dark: new Uint8Array(441) })) });
  await expect(status(page)).toHaveText('No QR code found in this picture');
  await expect(scanner(page).getByText('At least two of its three corner squares have to be in the picture, whole.')).toBeVisible();
  await choose(page, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') });
  await expect(status(page)).toHaveText('Use a PNG, JPG, HEIC, WebP, AVIF, GIF or SVG file');
});
