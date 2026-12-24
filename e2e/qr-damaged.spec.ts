import { expect, test, type Page } from '@playwright/test';
import { DAMAGED_OF, DAMAGE_READ, GONE } from '../src/data/qr-measured';
import { DAMAGED } from '../src/data/qr-pages';
import { WORN, WORN_CODE } from '../src/data/qr-sample';
import { encode } from '../src/tools/qr-code/encode';
import { mapOf, put, readCodes, type Pixels, type Point } from '../src/tools/qr-code/read';
import { ROOM } from '../src/tools/qr-code/traced';
import { pageErrors, refusals } from './errors';
import { DAMAGE, chance, photo } from './photo';
import { drawnPrint, openEps, openPdf } from './print-file';
import { open } from './qr-maker';
import { choose, codes, frames, outside, picture, png, reads, scanner, status } from './qr-scanner';
import { pixelsIn } from './read-qr';

// The page for codes that something has happened to, and the way from one of the reading pages to the next with the same picture. The reader by itself: qr-read.spec.ts.

const HERE = 'damaged-qr-code', LINK = 'https://garden-cafe.example/menu', CODE = encode(LINK, 'M', { raise: false })!;
/** A corner of it is torn off: the mark at its top left is gone. */
const TORN = photo(CODE, { px: 6, blur: 0.3, turned: [10, -12, 7], over: (u, v) => (u + v < 11 ? [175, 165, 150] : null) });
const torn = { name: 'torn.png', mimeType: 'image/png', buffer: png(TORN) };
/** Which squares are dark in a picture of a code that lies straight in it, with the usual room around it. */
const squaresOf = ({ data, width }: Pixels, size: number) => Array.from({ length: size * size }, (_, i) => { const at = (n: number) => Math.floor(((n + ROOM + 0.5) * width) / (size + ROOM * 2)), k = (at(Math.floor(i / size)) * width + at(i % size)) * 4; return +(data[k] + data[k + 1] + data[k + 2] < 384); });

test('qr damaged: the label it begins with is read as the page says', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page, HERE);
  const file = await (await page.request.get(WORN.src)).body(), { w, h, data, width, height } = await pixelsIn(page, file, 'image/webp'), [read, ...more] = readCodes({ data, width, height }), corners = read.corners.map(([x, y]): Point => [x / width, y / height]);
  expect([w, h, more.length]).toEqual([WORN.width, WORN.height, 0]);
  expect([read.text, read.version, read.level, read.mask, read.inverted, read.gone]).toEqual([WORN_CODE.text, WORN_CODE.version, WORN_CODE.level, WORN_CODE.mask, WORN_CODE.inverted, WORN_CODE.gone]);
  corners.forEach((p, i) => p.forEach((v, k) => expect(Math.abs(v - WORN_CODE.corners[i][k]), `corner ${i}`).toBeLessThan(0.02)));
  // The page shows the file itself as the flat picture: the code lies straight in it, with the same room around it as in the drawing.
  const size = 17 + 4 * WORN_CODE.version, place = mapOf([[-ROOM, -ROOM], [size + ROOM, -ROOM], [size + ROOM, size + ROOM], [-ROOM, size + ROOM]], [[0, 0], [1, 0], [1, 1], [0, 1]])!;
  corners.forEach((p, i) => { const [x, y] = put(place, ...([[0, 0], [size, 0], [size, size], [0, size]] as Point[])[i]); expect(Math.hypot(p[0] - x, p[1] - y)).toBeLessThan(0.025); });
  await expect(status(page)).toHaveText('A sample that has been through a lot. Choose a picture to read yours.');
  const said = await codes(page).innerText(), plain = (text: string) => text.replace(/\d+ of its (\d+ squares|pieces)/g, 'some of its $1');
  await choose(page, { name: 'label.webp', mimeType: 'image/webp', buffer: file });
  await expect(status(page)).toHaveText('1 QR code in this picture');
  // Browsers open a WebP a little differently, and then not as many squares need repair.
  expect(plain(await codes(page).innerText())).toBe(plain(said));
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr damaged: the numbers in the words of the page are the measured ones', () => {
  const words = (q: string) => DAMAGED.faq.find((f) => f.q.startsWith(q))!.a, [L, M, Q, H] = GONE.map((g) => g.here);
  expect(words('How much')).toContain(`${M} of 100 squares may be gone at level M, ${Q} at level Q and ${H} at level H.`);
  expect(words('How much')).toContain(`A code of level L stands only ${L}.`);
  for (const { here, others } of GONE) expect(others / here).toBeGreaterThanOrEqual(0.5);
  for (const { here, others } of GONE) expect(others / here).toBeLessThan(0.67);
  expect(words('Can it read something wrong')).toContain(`In ${DAMAGED_OF.toLocaleString('en-US')} pictures of damaged codes it read nothing wrong.`);
  // The kinds are those of the camera, in its order, as the picture beside them shows them.
  expect(DAMAGE_READ.map((d) => d.name)).toEqual(DAMAGE.map((d) => d.name));
});

test('qr damaged: a torn code is made whole, in four files', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = pageErrors(page), refused = refusals(page);
  await open(page, HERE);
  const sent = outside(page), one = codes(page).first();
  await choose(page, torn);
  await reads(page, 'Opens garden-cafe.example');
  await expect(one.getByText('were gone or looked wrong, and are put right. One of its corner squares cannot be made out')).toBeVisible();
  await expect(one.getByRole('link', { name: 'Open link' })).toHaveAttribute('href', LINK);
  const edge = one.getByRole('slider', { name: 'The edge between your picture and the drawing' });
  await edge.press('Home');
  await expect(edge).toHaveAttribute('aria-valuetext', 'The drawing covers 100 of 100');
  const all: Record<string, Pixels> = {};
  for (const kind of ['SVG', 'PDF', 'EPS', 'PNG']) {
    const [file] = await Promise.all([page.waitForEvent('download'), one.getByRole('button', { name: `Download ${kind}`, exact: true }).click()]), data = Buffer.concat(await (await file.createReadStream()).toArray());
    expect(file.suggestedFilename()).toBe(`garden-cafe-example-qr-code.${kind.toLowerCase()}`);
    all[kind] = kind === 'PDF' ? await drawnPrint(page, openPdf(data), 700) : kind === 'EPS' ? await drawnPrint(page, openEps(data), 700) : await pixelsIn(page, data, kind === 'SVG' ? 'image/svg+xml' : 'image/png', 700);
  }
  for (const [kind, pixels] of Object.entries(all)) expect(squaresOf(pixels, CODE.size), kind).toEqual(Array.from(CODE.dark));
  // Nothing is missing from this one, and it says so.
  await choose(page, picture('Hello'));
  await reads(page, 'Shows a text');
  await expect(one.getByText('All of its 441 squares are as they should be.')).toBeVisible();
  // Two in one picture: each with a part of its own, and a frame around it in the picture.
  const row = photo(CODE, DAMAGE[2].shot(chance(3), CODE.size)), wide = row.width + TORN.width, high = Math.max(row.height, TORN.height), data = new Uint8ClampedArray(wide * high * 4).fill(255);
  for (const [p, left] of [[TORN, 0], [row, TORN.width]] as const) for (let y = 0; y < p.height; y++) data.set(p.data.subarray(y * p.width * 4, (y + 1) * p.width * 4), (y * wide + left) * 4);
  await choose(page, { name: 'two.png', mimeType: 'image/png', buffer: png({ data, width: wide, height: high }) });
  await expect(status(page)).toHaveText('2 QR codes in this picture');
  await expect(codes(page).getByRole('slider', { name: 'The edge between your picture and the drawing' })).toHaveCount(2);
  expect(await frames(page)).toHaveLength(2);
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr damaged: with too little left of it, it says what else there is to do', async ({ page }) => {
  await open(page, HERE);
  await choose(page, { ...torn, buffer: png(photo(CODE, { px: 5, over: (u) => (u < CODE.size * 0.55 ? [175, 165, 150] : null) })) });
  await expect(status(page)).toHaveText('No QR code found in this picture');
  await expect(scanner(page).getByText('At least two of its three corner squares have to be in the picture, whole.')).toBeVisible();
  await expect(scanner(page).getByText('Look for the address in print beside it')).toBeVisible();
});

/** The ways on, below the codes. */
const goOn = (page: Page, words: string) => scanner(page).getByRole('link', { name: words, exact: true });

test('qr damaged: the same picture goes along to the other pages that read codes, and is not kept', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page, HERE);
  const sent = outside(page);
  // Not with the sample: there is nothing to take along.
  await expect(goOn(page, 'Will others read it?')).toHaveCount(0);
  await choose(page, torn);
  await reads(page, 'Opens garden-cafe.example');
  await goOn(page, 'Will others read it?').click();
  await page.waitForURL('**/tools/qr-code/qr-code-checker');
  await expect(status(page)).toHaveText('1 QR code in this picture');
  await expect(codes(page).getByText('The one at the top left is hidden, or a part of it.')).toBeVisible();
  await goOn(page, 'What is in it?').click();
  await page.waitForURL('**/tools/qr-code/qr-code-scanner');
  await reads(page, 'Opens garden-cafe.example');
  await expect(codes(page).getByText('One of its corner squares could not be made out, and most other scanners give up then.')).toBeVisible();
  await goOn(page, 'As a vector file').click();
  await page.waitForURL('**/tools/qr-code/qr-code-to-vector');
  await expect(codes(page).getByRole('heading')).toHaveText(`The same ${CODE.size} × ${CODE.size} squares, with sharp edges`);
  expect(sent).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]).length)).toBeLessThan(400);
  // Going back finds it as it was, and a page that is loaded anew knows nothing of it.
  await page.goBack();
  await reads(page, 'Opens garden-cafe.example');
  await page.reload();
  await expect(status(page)).toHaveText('A sample with two codes. Choose a picture to read yours.');
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});
