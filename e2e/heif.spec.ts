import { inflateSync } from 'node:zlib';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { pngOf, wayOf, type Pixels, type Planes } from '../src/lib/heic/png';
import { asFilm, codecOf, coloursIn, readHeif, Unread, type Heif, type Step } from '../src/lib/heic/read';
import { between, bring, camera, canvas, give, hidden, list, open, save, says, starts, TOLD } from './compressor';
import { pageErrors } from './errors';
import { COLORS, heic, heifFile, opens, photo, squares } from './heif-file';

/* ---------- what stands in the file ---------- */

test('a HEIC file: its squares, how they are turned and what their colors mean', () => {
  const plain = readHeif(photo('hvc1', { nclx: undefined, exif: camera(6) }));
  expect(plain).toMatchObject({ width: 360, height: 240, columns: 3, steps: [], alpha: undefined, times: false });
  expect(plain.tiles.map((t) => [t.kind, t.width, t.height, t.data.length])).toEqual(squares('hvc1').map((s) => ['hvc1', 128, 128, s.data.length]));
  expect(plain.tiles.every((t, i) => Buffer.compare(t.data, squares('hvc1')[i].data) === 0)).toBe(true);
  // Nothing in the boxes says what the colors are, so it is read among the bits of a square. A box counts for more, and a profile goes along as it is.
  const { setup } = plain.tiles[0], said = { primaries: 1, transfer: 13, matrix: 6, full: true };
  expect(coloursIn(setup)).toEqual(said);
  expect(plain).toMatchObject(said);
  expect(readHeif(photo('hvc1', { nclx: [12, 13, 1, false] }))).toMatchObject({ primaries: 12, transfer: 13, matrix: 1, full: false });
  expect([...readHeif(photo('hvc1', { icc: Uint8Array.of(1, 2, 3) })).icc!]).toEqual([1, 2, 3]);
  expect(coloursIn(new Uint8Array(40))).toEqual({ primaries: 2, transfer: 2, matrix: 2, full: false });
  expect([plain.tiles[0], readHeif(photo('av01')).tiles[0], { kind: 'hvc1' as const, setup: asFilm(setup)! }].map(codecOf)).toEqual(['hvc1.3.E.L30', 'av01.0.00M.08', 'hvc1.1.E.L30']);
  expect(asFilm(asFilm(setup)!)).toBeNull();

  const cut = { x: 8, y: 20, width: 200, height: 300 }, steps = [{ turn: 1 }, { mirror: 1 as const }, cut];
  for (const idat of [true, false]) expect(readHeif(photo('hvc1', { steps, idat })).steps).toEqual([{ turn: 1 }, { mirror: 'left' }, cut]);
  expect(readHeif(photo('hvc1', { steps: [{ mirror: 0 }, { turn: 3 }] })).steps).toEqual([{ mirror: 'top' }, { turn: 3 }]);
  // A cut that reaches out of the picture is none.
  expect(readHeif(photo('hvc1', { steps: [{ x: 300, y: 0, width: 200, height: 200 }] })).steps).toEqual([]);
  const seen = readHeif(photo('hvc1', { alpha: squares('hvc1'), times: true }));
  expect([seen.alpha?.tiles.length, seen.alpha?.width, seen.times]).toEqual([6, 360, true]);
  // The second picture of an iPhone, for bright screens, is not what makes this one see-through.
  expect(readHeif(photo('hvc1', { light: squares('hvc1') })).alpha).toBeUndefined();
  expect(readHeif(heifFile({ width: 128, height: 120, columns: 1, tiles: squares('hvc1').slice(0, 1) }))).toMatchObject({ width: 128, height: 120, columns: 1 });
});

test('a damaged HEIC file: it says so, whatever is wrong with it', () => {
  const whole = photo('hvc1', { steps: [{ turn: 3 }], alpha: squares('hvc1') }), other: string[] = [];
  let read = 0, seed = 11;
  const any = (n: number) => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) % n, look = (b: Uint8Array, what: string) => {
    try { const h = readHeif(b), way = wayOf(h); for (const t of h.tiles) { codecOf(t); asFilm(t.setup); coloursIn(t.setup); } if (!(way.width > 0 && way.height > 0)) other.push(`${what}: no size`); read++; } catch (e) { if (!(e instanceof Unread)) other.push(`${what}: ${e}`); }
  };
  for (let long = 0; long < whole.length; long++) look(whole.subarray(0, long), `the first ${long} bytes`);
  expect(read, 'none of them is whole').toBe(0);
  for (let i = 0; i < 4000; i++) { const b = Uint8Array.from(whole); for (let n = 1 + any(4); n; n--) b[any(b.length)] = any(256); look(b, `damage ${i}`); }
  expect(other.slice(0, 5)).toEqual([]);
  expect(read).toBeGreaterThan(500);
  expect(() => readHeif(new Uint8Array(0))).toThrow(Unread);
});

/** A PNG as it was written: its size, its pixels one after the other, and the pieces beside them. */
function png(b: Uint8Array) {
  const v = Buffer.from(b), pieces = new Map<string, Buffer>();
  for (let at = 8; at < v.length; at += 12 + v.readUInt32BE(at)) pieces.set(v.toString('latin1', at + 4, at + 8), v.subarray(at + 8, at + 8 + v.readUInt32BE(at)));
  const head = pieces.get('IHDR')!, width = head.readUInt32BE(0), height = head.readUInt32BE(4), each = head[9] === 6 ? 4 : 3, rows = inflateSync(pieces.get('IDAT')!);
  return { width, height, pieces, at: (x: number, y: number) => [...rows.subarray(y * (width * each + 1) + 1 + x * each, y * (width * each + 1) + 1 + (x + 1) * each)] };
}
const heif = (more: Partial<Heif>): Heif => ({ width: 7, height: 5, columns: 1, tiles: [], steps: [], full: true, matrix: 6, primaries: 1, transfer: 13, times: false, ...more });

test('turned, mirrored and cut: every pixel goes where it belongs', () => {
  type Grid = number[][];
  // The same, slowly: a picture is rows of numbers, each number a pixel.
  const done = (g: Grid, s: Step): Grid => 'turn' in s ? Array.from({ length: s.turn }).reduce<Grid>((now) => now[0].map((_, x) => now.map((row) => row[now[0].length - 1 - x])), g)
    : 'mirror' in s ? (s.mirror === 'left' ? g.map((row) => [...row].reverse()) : [...g].reverse()) : g.slice(s.y, s.y + s.height).map((row) => row.slice(s.x, s.x + s.width));
  const start: Grid = Array.from({ length: 5 }, (_, y) => Array.from({ length: 7 }, (_, x) => y * 7 + x));
  const data = Uint8Array.from(start.flat().flatMap((n) => [n, 255 - n, n * 3, 255])), see = Uint8Array.from(start.flat(), (n) => n * 7);
  const cut: Step = { x: 1, y: 2, width: 3, height: 2 }, mirrors: Step[][] = [[], [{ mirror: 'left' }], [{ mirror: 'top' }]];
  for (const turn of [0, 1, 2, 3]) for (const mirror of mirrors) for (const steps of [[{ turn }, ...mirror], [...mirror, { turn }], [{ turn }, ...mirror, cut], [cut, ...mirror, { turn }], [...mirror, cut, { turn }, { turn: 1 }]] as Step[][]) {
    const wanted = steps.reduce(done, start);
    for (const alpha of [null, see]) {
      const made = png(pngOf(heif({ steps }), { is: 'rgba', width: 7, data }, alpha));
      expect([made.width, made.height], JSON.stringify(steps)).toEqual([wanted[0].length, wanted.length]);
      expect(wanted.map((row, y) => row.map((_, x) => made.at(x, y))), JSON.stringify(steps)).toEqual(wanted.map((row) => row.map((n) => [n, 255 - n, n * 3, ...(alpha ? [n * 7] : [])])));
    }
  }
});

test('colors: out of light, blue and red as each kind of file means them', () => {
  /** What each comes to, by the books. */
  const book = (y: number, u: number, v: number, full: boolean, [r, b]: number[]) => {
    const l = full ? y : ((y - 16) * 255) / 219, k = full ? 1 : 255 / 224, cu = (u - 128) * k, cv = (v - 128) * k, red = l + 2 * (1 - r) * cv, blue = l + 2 * (1 - b) * cu;
    return [red, (l - r * red - b * blue) / (1 - r - b), blue].map((c) => Math.max(0, Math.min(255, c)));
  };
  const all = Array.from({ length: 16 * 16 * 16 }, (_, i) => [(i & 15) * 17, ((i >> 4) & 15) * 17, (i >> 8) * 17]), width = 64, height = 64, plane = (k: number) => Uint8Array.from(all, (c) => c[k]);
  let worst = 0;
  for (const [matrix, part] of [[6, [0.299, 0.114]], [5, [0.299, 0.114]], [2, [0.299, 0.114]], [1, [0.2126, 0.0722]], [9, [0.2627, 0.0593]]] as const) for (const full of [true, false]) {
    const made = png(pngOf(heif({ width, height, matrix, full }), { is: 'yuv', width, y: plane(0), u: plane(1), v: plane(2), half: [false, false] }));
    all.forEach(([y, u, v], i) => { const is = made.at(i % 64, i >> 6), by = book(y, u, v, full, [...part]); for (let c = 0; c < 3; c++) worst = Math.max(worst, Math.abs(is[c] - by[c])); });
  }
  expect(worst).toBeLessThanOrEqual(1);
  // These are green, blue and red already.
  expect(png(pngOf(heif({ width, height, matrix: 0 }), { is: 'yuv', width, y: plane(0), u: plane(1), v: plane(2), half: [false, false] })).at(5, 40)).toEqual([all[2565][2], all[2565][0], all[2565][1]]);

  // One number of color for four pixels, or for two: it belongs to their middle, and what lies between two of them is a bit of both.
  for (const half of [[true, true], [true, false]] as [boolean, boolean][]) {
    const w = 8, h = 6, cw = 4, ch = half[1] ? 3 : 6, ramp = Uint8Array.from({ length: cw * ch }, (_, i) => 100 + (i % cw) * 16), gray = new Uint8Array(cw * ch).fill(128), planes: Planes = { is: 'yuv', width: w, y: new Uint8Array(w * h).fill(120), u: gray, v: ramp, half };
    const row = Array.from({ length: w }, (_, x) => png(pngOf(heif({ width: w, height: h }), planes)).at(x, 3)[0]), by = [100, 104, 112, 120, 128, 136, 144, 148].map((v) => book(120, 128, v, true, [0.299, 0.114])[0]);
    row.forEach((v, x) => expect(Math.abs(v - by[x]), `${half} ${x}`).toBeLessThanOrEqual(1));
  }
  // What the colors are goes along: as the profile that came with them, or by their numbers when they are not those of every screen.
  const one: Pixels = { is: 'rgba', width: 1, data: Uint8Array.of(200, 100, 50, 255) }, beside = (more: Partial<Heif>) => png(pngOf(heif({ width: 1, height: 1, ...more }), one)).pieces;
  expect([...inflateSync(beside({ icc: Uint8Array.of(9, 8, 7), primaries: 12 }).get('iCCP')!.subarray(5))]).toEqual([9, 8, 7]);
  expect([...beside({ primaries: 12, transfer: 13 }).get('cICP')!]).toEqual([12, 13, 0, 1]);
  expect([...beside({ primaries: 1 }).keys()]).toEqual(['IHDR', 'IDAT', 'IEND']);
  // Held times how much there is to see of them, they are brought back.
  expect(png(pngOf(heif({ width: 1, height: 1, times: true }), { ...one, data: Uint8Array.of(100, 50, 25, 255) }, Uint8Array.of(128))).at(0, 0)).toEqual([199, 100, 50, 128]);
});

/* ---------- in the browser ---------- */

/** The browser's own Firefox gives light that is a little too bright. It opens AVIF by itself, and HEIC only when somebody has asked for it. */
const near = (browser: Browser) => (browser.browserType().name() === 'firefox' ? 24 : 8);
/** The colors in the middle of each square, of a file that the browser opens. */
const middles = (page: Page, file: { buffer: Buffer; type: string }, at: number[][]) => page.evaluate(async ([b64, type, at]) => {
  const i = new Image(), c = document.createElement('canvas'), g = c.getContext('2d')!;
  i.src = `data:${type};base64,${b64}`; await i.decode(); c.width = i.naturalWidth; c.height = i.naturalHeight; g.drawImage(i, 0, 0);
  return { size: [c.width, c.height], colors: at.map(([x, y]) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)]) };
}, [file.buffer.toString('base64'), file.type, at] as const);
const apart = (a: number[][], b: number[][]) => Math.max(...a.flatMap((c, i) => c.map((v, k) => Math.abs(v - b[i][k]))));

test('a photo of an iPhone in the image compressor: opened, compared and saved as a JPG, without what it said', async ({ page, browser }) => {
  const errors = pageErrors(page);
  await open(page);
  const { yes } = await opens(page);
  test.skip(!yes, 'This browser has no decoder for either');
  // Its notes say it has to be turned. That is about the photo as the camera saw it: the file turns it already.
  await bring(page, [heic(yes!, 'IMG_0001.HEIC', { exif: camera(6), steps: [{ turn: 3 }], light: squares(yes!) })]);
  await expect(says(page)).toHaveText(/(smaller|larger|same size)\. Side by side at 100%, you cannot tell them apart\.$/);
  await expect(canvas(page).getByText('240×360')).toBeVisible();
  for (const alt of ['As it came', 'As it is now']) await expect.poll(() => canvas(page).getByAltText(alt).evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([240, 360]);
  for (const { text } of TOLD) await expect(hidden(page).getByText(text)).toBeVisible();
  await expect(hidden(page).getByText('A second picture, for bright HDR screens')).toBeVisible();
  await expect(hidden(page).getByRole('heading', { name: 'Taken out' })).toBeVisible();
  await expect(hidden(page).getByRole('heading', { name: 'Still in the smaller file' })).toHaveCount(0);
  const made = await save(page);
  expect(made.name).toBe('IMG_0001.jpg');
  // Turned by three quarters against the clock: the squares of the lower row come first.
  const { size, colors } = await middles(page, { buffer: made.data, type: 'image/jpeg' }, [3, 0, 4, 1, 5, 2].map((_, i) => [i % 2 ? 176 : 48, 90 + Math.floor(i / 2) * 120]));
  expect(size).toEqual([240, 360]);
  expect(apart(colors, [3, 0, 4, 1, 5, 2].map((i) => COLORS[i]))).toBeLessThan(near(browser));
  expect(errors).toEqual([]);
});

test('several of them: only the one that is looked at is held open, and each is shown as it came', async ({ page }) => {
  await open(page, { as: 'png', how: 'exact' });
  const { yes } = await opens(page);
  test.skip(!yes, 'This browser has no decoder for either');
  await bring(page, [0, 1, 2, 3].map((turn) => heic(yes!, `IMG_000${turn}.heic`, { steps: [{ turn }] })));
  for (const i of [0, 3, 1, 2, 0, 3]) {
    await list(page).nth(i).getByRole('button').first().click();
    const [before, now] = [canvas(page).getByAltText('As it came'), canvas(page).getByAltText('As it is now')], url = (of: typeof now) => of.getAttribute('src');
    await expect(async () => { expect(await url(before)).not.toBe(await url(now)); expect(await before.evaluate((x: HTMLImageElement) => [x.naturalWidth, x.naturalHeight])).toEqual(i % 2 ? [240, 360] : [360, 240]); }).toPass();
  }
  // Not one pixel is lost on the way into a PNG.
  const { data } = await save(page, 'Download IMG_0003.heic'), src = await canvas(page).getByAltText('As it came').getAttribute('src');
  const opened = Buffer.from(await page.evaluate(async (u) => { const b = new Uint8Array(await (await fetch(u!)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }, src), 'base64');
  expect(await between(page, opened, data)).toMatchObject({ same: true, worst: 0 });
});

test('every other tool opens them too, also when they are called .jpg', async ({ page }) => {
  await page.goto('/tools/screenshot');
  await page.locator('input[type=file]').waitFor({ state: 'attached' });
  const { yes, no } = await opens(page);
  test.skip(!yes, 'This browser has no decoder for either');
  await give(page, 'drop', [heic(yes!)]);
  await expect(page.getByText('IMG_0001, 360×240.')).toBeVisible();
  await give(page, 'paste', [{ ...heic(yes!, 'IMG_0002.jpg', { steps: [{ turn: 1 }] }), mimeType: 'image/jpeg' }]);
  await expect(page.getByText('IMG_0002, 240×360.')).toBeVisible();
  const toast = page.locator('[data-sonner-toast]');
  // Its last square breaks off.
  await give(page, 'drop', [heic(yes!, 'IMG_0003.HEIC', { tiles: squares(yes!).map((s, i) => (i < 5 ? s : { ...s, data: s.data.subarray(0, 20) })) })]);
  await expect(toast.filter({ hasText: /damaged, or of a kind that this browser cannot open/ })).toBeVisible();
  if (!no) return;
  await give(page, 'drop', [heic(no, 'IMG_0004.HEIC')]);
  await expect(toast.filter({ hasText: /cannot open HEIC photos/ })).toBeVisible();
  await expect(page.getByText('IMG_0002, 240×360.')).toBeVisible();
});

/** Takes the place of a worker's decoder: the same frames, in the shape in which the graphics card of another device hands them out. */
function anotherDevice(as: string) {
  const Real = VideoDecoder;
  class Other {
    static isConfigSupported = (c: VideoDecoderConfig) => Real.isConfigSupported(c);
    real: VideoDecoder;
    made: Promise<void>[] = [];
    constructor({ output, error }: VideoDecoderInit) {
      this.real = new Real({ error, output: (f) => { this.made.push(this.again(f).then(output)); } });
    }
    async again(f: VideoFrame) {
      if (f.format !== 'I420') throw new Error(`Not I420 but ${f.format}`);
      const w = f.codedWidth, h = f.codedHeight, from = new Uint8Array(f.allocationSize()), at = await f.copyTo(from), how = { timestamp: f.timestamp, codedWidth: w, codedHeight: h, colorSpace: f.colorSpace };
      const all = Array.from({ length: w * h }, (_, i) => i), light = (i: number) => from[at[0].offset + Math.floor(i / w) * at[0].stride + (i % w)], color = (k: number, i: number) => from[at[k].offset + (Math.floor(i / w) >> 1) * at[k].stride + ((i % w) >> 1)];
      const even = all.filter((i) => !(i & 1)), quarter = even.filter((i) => !(Math.floor(i / w) & 1)), two = (which: number[]) => [1, 2].flatMap((k) => which.map((i) => color(k, i)));
      f.close();
      // Its rows are longer than it says, as WebKit on Linux has them at some widths: each begins a good way further into the picture than the one above it.
      if (as === 'torn') { const long = w + 32, real = all.map((i) => { const x = i % w, y = Math.floor(i / w), at = y * w + x; return at % long < w ? light(Math.floor(at / long) * w + (at % long)) : 0; }); return new VideoFrame(Uint8Array.from([...real, ...two(quarter)]), { ...how, format: 'I420' }); }
      if (as === 'stripes') return new VideoFrame(Uint8Array.from([...all.map((i) => (((i % w) + w * 100 - 32 * Math.floor(i / w)) % 100 < 50 ? 40 : 210)), ...two(quarter)]), { ...how, format: 'I420' });
      if (as === 'NV12') return new VideoFrame(Uint8Array.from([...all.map(light), ...quarter.flatMap((i) => [color(1, i), color(2, i)])]), { ...how, format: 'NV12' });
      if (as === 'I420P10') return new VideoFrame(Uint16Array.from([...all.map(light), ...two(quarter)], (v) => v * 4), { ...how, format: 'I420P10' as VideoPixelFormat });
      if (as === 'I422') return new VideoFrame(Uint8Array.from([...all.map(light), ...two(even)]), { ...how, format: 'I422' });
      if (as === 'I444') return new VideoFrame(Uint8Array.from([...all.map(light), ...two(all)]), { ...how, format: 'I444' });
      // Nothing to copy: it can only be drawn.
      const drawn = all.flatMap((i) => { const y = light(i), u = color(1, i) - 128, v = color(2, i) - 128; return [y + 1.402 * v, y - 0.344 * u - 0.714 * v, y + 1.772 * u, 255]; });
      return new VideoFrame(Uint8ClampedArray.from(drawn), { timestamp: how.timestamp, codedWidth: w, codedHeight: h, format: 'RGBA' });
    }
    get state() { return this.real.state; }
    configure(c: VideoDecoderConfig) { this.real.configure(c); }
    decode(c: EncodedVideoChunk) { this.real.decode(c); }
    async flush() { await this.real.flush(); await Promise.all(this.made); }
    close() { this.real.close(); }
  }
  Object.assign(self, { VideoDecoder: Other });
}

test('the frames of other devices: two planes, more bits, more color, or only to be drawn', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can put frames of each of these shapes together');
  const files: Record<string, Buffer> = {};
  for (const as of ['', 'NV12', 'I420P10', 'I422', 'I444', 'drawn']) {
    await page.unrouteAll();
    if (as) await page.route(/turbopack-worker/, async (r) => { const answer = await r.fetch(); await r.fulfill({ response: answer, body: `(${anotherDevice})(${JSON.stringify(as)});\n${await answer.text()}` }); });
    await open(page, { as: 'png', how: 'exact' });
    await bring(page, [heic('av01', `${as || 'own'}.heic`)]);
    files[as] = (await save(page)).data;
  }
  for (const as of ['NV12', 'I420P10']) expect(await between(page, files[''], files[as]), as).toMatchObject({ same: true, worst: 0 });
  // Here each number of color was only written down twice or four times: at the edges it lies a bit differently.
  for (const as of ['I422', 'I444', 'drawn']) { const { same, mean } = await between(page, files[''], files[as]); expect([same, mean < 0.6], `${as} ${mean}`).toEqual([true, true]); }
});

test('a browser that mixes up the rows of a photo: it says that it cannot, and hands out no torn picture. One of slanted stripes only looks like that', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can put such frames together');
  // WebKit on Linux is the one that does it. The others are not even asked.
  const userAgent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Safari/605.1.15', no = 'This HEIC photo is damaged, or of a kind that this browser cannot open.';
  for (const as of ['torn', 'stripes']) {
    const page = await (await browser.newContext({ userAgent })).newPage();
    await page.route(/turbopack-worker/, async (r) => { const answer = await r.fetch(); await r.fulfill({ response: answer, body: `(${anotherDevice})(${JSON.stringify(as)});\n${await answer.text()}` }); });
    await open(page);
    await bring(page, [heic('av01')]);
    if (as === 'torn') await expect(says(page)).toHaveText(no); else { await expect(says(page)).not.toHaveText(no); expect(starts((await save(page)).data)).toBe('jpg'); }
    await page.context().close();
  }
});

test('what a file button asks for: HEIC too, only not from an iPhone, which then hands over JPG', async ({ browser }) => {
  for (const [on, userAgent, heic] of [['computer', undefined, true], ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1', false]] as const) {
    const page = await (await browser.newContext({ userAgent })).newPage();
    // One in a tool, and one that is in its page before the script knows the device.
    for (const path of ['screenshot', 'image-compressor/compress-jpeg', 'qr-code/qr-code-scanner', 'shape/blob-image-mask']) {
      await page.goto(`/tools/${path}`);
      const asks = page.locator('input[type=file]').first();
      await expect.poll(async () => { const a = (await asks.getAttribute('accept'))!; return [a.includes('image/jpeg'), a.includes('.heic')]; }, `${path} on a ${on}`).toEqual([true, heic]);
    }
    await page.context().close();
  }
});
