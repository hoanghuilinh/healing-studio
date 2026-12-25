import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { readHeif } from '../src/lib/heic/read';
import { toned } from '../src/tools/image-compressor/bright';
import { cleanWebp } from '../src/tools/image-compressor/clean';
import { joined, withNotes } from '../src/tools/image-compressor/notes';
import { p3 } from '../src/tools/image-compressor/p3';
import { chunk } from '../src/tools/image-compressor/png-write';
import { apart, meansOf, ordinary, profileIn, reaches, strongIn } from '../src/tools/image-compressor/profile';
import { between, bring, camera, colorsAt, type Given, list, MIME, open, pictures, ready, save, says, starts, told } from './compressor';
import { pageErrors } from './errors';
import { BRIGHT, heifFile, squares } from './heif-file';
import { P3, profile, SRGB } from './icc';

const icc = profile(), file = (path: string) => new Uint8Array(readFileSync(path)), same = (a: Uint8Array | undefined, b: Uint8Array) => !!a && Buffer.compare(a, b) === 0;
const photo = (kind: 'hvc1' | 'av01', brand = 'heic') => { const b = heifFile({ width: 360, height: 240, columns: 3, tiles: squares(kind), nclx: [12, 13, 6, true], icc }); b.write(brand, 8, 'latin1'); return new Uint8Array(b); };

test('a color profile: found in every kind of file, and the file without it', async () => {
  for (const path of ['public/compress/photo-cat.jpg', 'public/compress/kind-icon.png', 'public/tools/sample-desktop.webp']) {
    // The browser that made the last of these put a profile of its own in.
    const plain = path.endsWith('webp') ? cleanWebp(file(path), true) : file(path), found = await profileIn(withNotes(plain, { icc }));
    expect(await profileIn(plain), path).toBeNull();
    expect(same(found?.icc, icc), path).toBe(true);
    expect(same(found?.bare, plain), path).toBe(true);
  }
  // A long one lies in a JPG in several pieces, which say themselves which comes first.
  const cat = file('public/compress/photo-cat.jpg'), piece = (n: number, d: Uint8Array) => joined([Uint8Array.of(255, 0xe2, 0, 16 + d.length), Buffer.from('ICC_PROFILE\0', 'latin1'), Uint8Array.of(n, 3), d]);
  const three = await profileIn(joined([cat.subarray(0, 2), piece(2, Uint8Array.of(3, 4)), piece(1, Uint8Array.of(1, 2)), piece(3, Uint8Array.of(5)), cat.subarray(2)]));
  expect([...three!.icc]).toEqual([1, 2, 3, 4, 5]);
  expect(same(three!.bare, cat)).toBe(true);
  // Well-known colors, said by their numbers, count for more.
  const icon = withNotes(file('public/compress/kind-icon.png'), { icc });
  expect(await profileIn(joined([icon.subarray(0, 33), chunk({ type: 'cICP', data: Uint8Array.of(12, 13, 0, 1) }), icon.subarray(33)]))).toBeNull();

  // A photo of an iPhone has to be opened for its numbers. An AVIF file stays as it is, with the profile under a name nobody looks for.
  expect(await profileIn(photo('hvc1'))).toEqual({ icc });
  const avif = photo('av01', 'avif'), { bare } = (await profileIn(avif))!;
  expect([bare!.length, same(readHeif(avif).icc, icc), readHeif(bare!).icc]).toEqual([avif.length, true, undefined]);
  // Beside the profile stand numbers that say the same. A browser would go by those then, and turn the colors a second time.
  expect(readHeif(bare!)).toMatchObject({ primaries: 1, transfer: 13, matrix: 6, full: true });
  // Where there are only the numbers for the colors of a phone, a profile says the same in every kind of file. Those for HDR screens are light and no colors.
  const byNumbers = (kind: 'hvc1' | 'av01', nclx: [number, number, number, boolean]) => profileIn(new Uint8Array(heifFile({ width: 128, height: 128, columns: 1, tiles: [squares(kind)[0]], nclx, brand: kind === 'av01' ? 'avif' : 'heic' })));
  const said = await byNumbers('av01', [12, 13, 6, true]);
  expect([same(said!.icc, p3()), readHeif(said!.bare!)]).toEqual([true, expect.objectContaining({ primaries: 1, transfer: 13, matrix: 6 })]);
  expect(await byNumbers('hvc1', [12, 13, 6, true])).toEqual({ icc: p3() });
  for (const [primaries, transfer] of [[1, 13], [2, 2], [12, 16], [9, 16], [9, 18]]) expect(await byNumbers('av01', [primaries, transfer, 6, true]), `${primaries} ${transfer}`).toBeNull();
  expect(readHeif(bare!).tiles.map((t) => t.data.length)).toEqual(readHeif(avif).tiles.map((t) => t.data.length));
  for (const none of ['', 'GIF89a', '<svg xmlns="http://www.w3.org/2000/svg"/>']) expect(await profileIn(Buffer.from(none))).toBeNull();
});

test('what the numbers of a profile come to on an ordinary screen, and the other way around', () => {
  const p3Of = meansOf(icc)!, close = (is: number[], by: number[], far: number, what = '') => is.forEach((n, i) => expect(Math.abs(n - by[i]), `${what} ${is} for ${by}`).toBeLessThan(far));
  // As CSS has it: color(display-p3 1 0 0) is rgb(109.3% -22.7% -15%).
  close(p3Of(255, 0, 0), [278.7, -57.8, -38.3], 0.3);
  close(p3Of(200, 100, 50), [214.9, 92.6, 30.9], 0.3);
  for (const v of [0, 1, 9, 80, 200, 255]) close(p3Of(v, v, v), [v, v, v], 0.2);
  for (const c of [[255, 0, 0], [12, 200, 90], [77, 1, 255]] as [number, number, number][]) close(meansOf(profile(SRGB))!(...c), [...c], 0.6);
  // How bright: as a power, and as a list.
  const list = (n: number, power: number) => Array.from({ length: n }, (_, i) => Math.round(65535 * (i / (n - 1)) ** power));
  close(meansOf(profile(P3, list(1024, 1.8)))!(120, 60, 200), meansOf(profile(P3, 1.8))!(120, 60, 200), 0.6);
  close(meansOf(profile(P3, [0, 65535]))!(188, 188, 188), [222.9, 222.9, 222.9], 0.1);

  for (const means of [p3Of, meansOf(profile(P3, 1.8))!]) for (const hex of ['#ff8800', '#00ff00', '#3366cc', '#ffffff', '#000000', '#7f7f7f', '#ff0000'])
    close(means(...[1, 3, 5].map((at) => parseInt(means.numbers(hex).slice(at, at + 2), 16)) as [number, number, number]), [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)), 6.6, hex);
  expect(p3Of.numbers('#ffffff')).toBe('#ffffff');

  expect([profile(), profile(P3, 1.8), profile(SRGB)].map((p) => reaches(meansOf(p)!))).toEqual([true, true, false]);
  // The one that is made for files without any.
  for (const c of [[255, 0, 0], [0, 255, 0], [0, 0, 255], [200, 100, 50], [9, 9, 9], [255, 255, 255]] as [number, number, number][]) close(meansOf(p3())!(...c), p3Of(...c), 0.1);
  const dots = (many: number, color: number[]) => Uint8ClampedArray.from({ length: 16_000 }, (_, i) => [...(i >> 2 < many ? color : [90, 120, 60]), 255][i & 3]);
  expect([[0, [255, 0, 0]], [2, [255, 0, 0]], [3, [255, 0, 0]], [3900, [200, 100, 50]]].map(([many, color]) => strongIn(p3Of, dots(many as number, color as number[])))).toEqual([false, false, true, false]);
  expect(apart(p3Of, dots(0, []), Uint8ClampedArray.from(dots(0, []), (_, i) => [...p3Of(90, 120, 60), 255][i & 3]))).toBeLessThan(0.5);
  expect(apart(p3Of, dots(4000, [255, 0, 0]), dots(4000, [255, 0, 0]))).toBeLessThan(0.1);
  expect(apart(p3Of, dots(4000, [200, 100, 50]), dots(4000, [200, 100, 50]))).toBeGreaterThan(10);
});

test('the light of a picture for HDR screens, brought down to what every screen can show', () => {
  const one = (...c: number[]) => [...toned(Uint8ClampedArray.of(...c, 77), 9)];
  BRIGHT.numbers.forEach((c, i) => { const made = one(...c); expect(made[3]).toBe(77); made.slice(0, 3).forEach((v, k) => expect(Math.abs(v - BRIGHT.colors[i][k]), `${made} for ${BRIGHT.colors[i]}`).toBeLessThanOrEqual(3)); });
  // From black to white without a step back, and from 1,000 nits on it is white. What is gray stays gray, whichever lights the numbers are for.
  const grays = Array.from({ length: 256 }, (_, v) => one(v, v, v));
  grays.forEach(([r, g, b], v) => { expect(Math.max(r, g, b) - Math.min(r, g, b), `${v}`).toBeLessThanOrEqual(1); if (v) expect(g, `${v}`).toBeGreaterThanOrEqual(grays[v - 1][1]); });
  expect([grays[0][1], grays[192][1], grays[255][1]]).toEqual([0, 255, 255]);
  for (const primaries of [1, 2, 9, 12]) expect([...toned(Uint8ClampedArray.of(148, 148, 148, 255), primaries)].map((v) => Math.abs(v - 188) < 3), `${primaries}`).toEqual([true, true, true, false]);
});

test('profiles of another kind, and damaged ones: none, and no error', async () => {
  const other = (at: number, word: string) => { const b = Uint8Array.from(icc); b.set(Buffer.from(word, 'latin1'), at); return b; }, table = (tag: string) => Buffer.from(icc).indexOf(tag);
  for (const odd of [other(16, 'GRAY'), other(16, 'CMYK'), other(20, 'Lab '), other(table('rXYZ'), 'A2B0'), other(table('gTRC'), 'none'), other(table('para'), 'mft2'), new Uint8Array(0)]) expect(meansOf(odd)).toBeNull();
  let seed = 5, read = 0;
  const any = (n: number) => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) % n;
  for (let i = 0; i < 3000; i++) {
    const b = Uint8Array.from(i < icc.length ? icc.subarray(0, i) : icc);
    if (i >= icc.length) for (let n = 1 + any(4); n; n--) b[any(b.length)] = any(256);
    const means = meansOf(b);
    if (means) { read++; expect([...means(9, 99, 199), ...means(0, 0, 0)].every(Number.isFinite)).toBe(true); expect(means.numbers('#ff8800')).toMatch(/^#[0-9a-f]{6}$/); }
  }
  expect(read).toBeGreaterThan(1000);
  // A file that breaks off anywhere: whoever asks has an answer, or hears that there is none.
  for (const whole of [withNotes(file('public/compress/photo-cat.jpg'), { icc }), withNotes(file('public/compress/kind-icon.png'), { icc }), withNotes(file('public/tools/sample-desktop.webp'), { icc }), photo('av01', 'avif')])
    for (let long = 0; long < 1200; long += 7) await profileIn(whole.subarray(0, long)).catch((e) => expect(e).toBeInstanceOf(Error));
});

/* ---------- in the tool ---------- */

/** A meadow: green, with flowers in red. Under the profile of a phone both are stronger than sRGB can show. The files say nothing about their colors yet. */
const meadow = (page: Page) => page.evaluate(() => {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
  c.width = 400; c.height = 300;
  g.fillStyle = 'rgb(60 168 52)'; g.fillRect(0, 0, 400, 300);
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 3 ? 'rgb(236 42 60)' : 'rgb(250 200 40)'; g.beginPath(); g.arc((i * 97) % 400, (i * 61) % 300, 10 + (i % 5) * 4, 0, 7); g.fill(); }
  return ['png', 'jpeg', 'webp'].map((as) => c.toDataURL(`image/${as}`, 0.95).split(',')[1]);
}).then((all) => Promise.all((['png', 'jpg', 'webp'] as const).map(async (as, i) => ({ as, plain: await bared(Buffer.from(all[i], 'base64')) }))));
/** A file that says nothing about its colors. Some browsers put a profile in, or a short word for it: that goes out with one of ours. */
const bared = async (b: Buffer) => Buffer.from((await profileIn(dye(b)))!.bare!);
const given = (name: string, data: Uint8Array): Given => ({ name, mimeType: MIME[name.split('.').pop()!] ?? '', buffer: Buffer.from(data) }), dye = (b: Buffer, by = icc) => withNotes(new Uint8Array(b), { icc: by });
/** One of several pictures in the tool, as it comes out. */
async function out(page: Page, name: string, i = 0) {
  await list(page).nth(i).getByRole('button').first().click();
  const { data } = await save(page, new RegExp(`^Download( ${name.replace('.', '\\.')})?$`));
  return { data, said: await profileIn(new Uint8Array(data)) };
}

test('the strong colors of a phone stay, whatever the picture is made into', async ({ page }) => {
  const errors = pageErrors(page);
  for (const [as, side] of [['jpg', 0], ['webp', 0], ['png', 200], ['jpg', 200]] as const) {
    await open(page, { as, side });
    const all = await meadow(page);
    await bring(page, all.map((p) => given(`${p.as}.${p.as}`, dye(p.plain))));
    for (const [i, p] of all.entries()) {
      const { data, said } = await out(page, `${p.as}.${p.as}`, i), what = `${p.as} as ${as}, ${side}`;
      expect(starts(data), what).toBe(as);
      expect(same(said?.icc, icc), what).toBe(true);
      // The numbers are what they were. Turned into sRGB, the red alone would be 40 off.
      if (!side) expect((await between(page, p.plain, Buffer.from(said!.bare!))).mean, what).toBeLessThan(3);
      else expect(await colorAt(page, Buffer.from(said!.bare!), 196, 2), what).toEqual({ size: [200, 150], near: [60, 168, 52] });
    }
  }
  expect(errors).toEqual([]);
});

/** The size of a file, and its color at a place, in steps of 8 from that of the meadow. */
const colorAt = (page: Page, b: Buffer, x: number, y: number) => page.evaluate(async ([type, b64, x, y]) => {
  const i = new Image(), c = document.createElement('canvas'), g = c.getContext('2d')!;
  i.src = `data:${type};base64,${b64}`; await i.decode(); c.width = i.naturalWidth; c.height = i.naturalHeight; g.drawImage(i, 0, 0);
  return { size: [c.width, c.height], near: [...g.getImageData(x, y, 1, 1).data.slice(0, 3)].map((v, k) => (Math.abs(v - [60, 168, 52][k]) < 8 ? [60, 168, 52][k] : v)) };
}, [MIME[starts(b)], b.toString('base64'), x, y] as const);

test('without strong colors a picture becomes sRGB, and a profile that says nothing new is left out', async ({ page }) => {
  await open(page, { as: 'jpg' });
  const make = await pictures(page), photo = make('photo.png'), bare = await bared(photo.buffer);
  await bring(page, [given('calm.png', dye(bare))]);
  const calm = await out(page, 'calm.png');
  expect(calm.said).toBeNull();
  // As the browser shows it: what it makes of the profile is in the numbers now.
  expect((await between(page, Buffer.from(dye(bare)), calm.data)).mean).toBeLessThan(3);

  // A JPG and a PNG with the profile of sRGB: not one pixel is another, and they are smaller by it.
  for (const as of ['jpg', 'png'] as const) {
    await open(page, { how: 'exact' });
    const plain = await bared(make(`photo.${as}`).buffer), long = profile(SRGB, Array.from({ length: 1024 }, (_, i) => { const x = i / 1023; return Math.round(65535 * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); }));
    expect([long.length > 2400, ordinary(meansOf(long)!), ordinary(meansOf(icc)!)]).toEqual([true, true, false]);
    await bring(page, [given(`a.${as}`, plain), given(`b.${as}`, dye(plain, long)), given(`c.${as}`, dye(plain))]);
    const [a, b, c] = [await out(page, `a.${as}`, 0), await out(page, `b.${as}`, 1), await out(page, `c.${as}`, 2)];
    expect(Buffer.compare(a.data, b.data), as).toBe(0);
    expect([a.said, b.said, same(c.said?.icc, icc)], as).toEqual([null, null, true]);
    // Somebody who wants to keep what a file says keeps this too.
    await open(page, { how: 'exact', keep: true });
    await bring(page, [given(`b.${as}`, dye(plain, long))]);
    expect(same((await out(page, `b.${as}`)).said?.icc, long), as).toBe(true);
  }
});

test('what stands behind a logo has the color that was picked, also under a profile', async ({ page }) => {
  await open(page, { as: 'jpg', ground: '#3366CC' });
  const logo = await bared((await pictures(page))('logo.png').buffer);
  await bring(page, [given('logo.png', dye(logo))]);
  const { said } = await out(page, 'logo.png');
  // The pink of the logo is a strong one, so it stays. Under this profile other numbers say that blue.
  expect(same(said?.icc, icc)).toBe(true);
  const [r, g, b] = await page.evaluate(async (b64) => { const i = new Image(), c = document.createElement('canvas'), g = c.getContext('2d')!; i.src = `data:image/jpeg;base64,${b64}`; await i.decode(); g.drawImage(i, 0, 0); return [...g.getImageData(8, 8, 1, 1).data]; }, Buffer.from(said!.bare!).toString('base64'));
  [51, 102, 204].forEach((want, k) => expect(Math.abs(meansOf(icc)!(r, g, b)[k] - want)).toBeLessThan(5));
});

test('up to a file size: what goes along is counted', async ({ page }) => {
  await open(page, { how: 'size', most: 12, as: 'jpg', keep: true });
  const make = await pictures(page, 900, 700), photo = told(make('photo.jpg')), notes = camera(1);
  // As a camera writes them: with a long part that only its maker can read.
  const long = Buffer.concat([notes, Buffer.alloc(7000, 7)]), webp = withNotes(new Uint8Array(await bared(make('photo.webp').buffer)), { exif: new Uint8Array(long), icc });
  await bring(page, [photo, given('photo.webp', webp), given('meadow.png', dye((await meadow(page))[0].plain))]);
  for (const [i, name] of ['photo.jpg', 'photo.webp', 'meadow.png'].entries()) {
    const { data } = await out(page, name, i);
    expect(starts(data), name).toBe('jpg');
    expect(data.length, name).toBeLessThanOrEqual(12_000);
    if (name === 'photo.webp') expect(data.includes(Buffer.alloc(7000, 7))).toBe(true);
  }
});

test('a photo of an iPhone with strong colors, as a JPG', async ({ page }) => {
  await open(page);
  const kind = await page.evaluate(async () => { for (const [kind, codec] of [['hvc1', 'hvc1.3.E.L30'], ['av01', 'av01.0.00M.08']] as const) if ((await VideoDecoder.isConfigSupported({ codec }).catch(() => null))?.supported) return kind; return null; });
  test.skip(!kind, 'This browser has no decoder for either');
  await bring(page, [given('IMG_0001.HEIC', photo(kind!)), given('IMG_0002.HEIC', heifFile({ width: 360, height: 240, columns: 3, tiles: squares(kind!), nclx: [1, 13, 6, true], icc: profile(SRGB) }))]);
  const strong = await out(page, 'IMG_0001.HEIC'), calm = await out(page, 'IMG_0002.HEIC', 1);
  expect([starts(strong.data), same(strong.said?.icc, icc), starts(calm.data), calm.said]).toEqual(['jpg', true, 'jpg', null]);
  // One has the same numbers as the other: only what they mean is another.
  expect((await between(page, Buffer.from(strong.said!.bare!), calm.data)).mean).toBeLessThan(1.5);
});

test('an AVIF that names its colors by numbers keeps the strong ones, and one with a profile as well is not turned twice', async ({ page }) => {
  await open(page, { as: 'jpg' });
  const one = (nclx: [number, number, number, boolean], more = {}) => heifFile({ width: 128, height: 128, columns: 1, tiles: [squares('av01')[0]], nclx, brand: 'avif', ...more });
  await bring(page, [given('numbers.avif', one([12, 13, 6, true])), given('both.avif', one([12, 13, 6, true], { icc })), given('plain.avif', one([1, 13, 6, true]))]);
  const numbers = await out(page, 'numbers.avif'), both = await out(page, 'both.avif', 1), plain = await out(page, 'plain.avif', 2);
  expect([same(numbers.said?.icc, p3()), same(both.said?.icc, icc), plain.said]).toEqual([true, true, null]);
  // All three hold the same numbers: only what they mean is another.
  for (const { data, said } of [numbers, both]) { expect(starts(data)).toBe('jpg'); expect((await between(page, Buffer.from(said!.bare!), plain.data)).mean).toBeLessThan(1.5); }
});

test('an AVIF for HDR screens: an ordinary JPG in every browser, also in those that show it gray or nearly black', async ({ page, browserName }) => {
  const errors = pageErrors(page);
  await open(page, { as: 'jpg' });
  await bring(page, [given('lamps.avif', BRIGHT.buffer)]);
  // Chromium shows it right: nothing is said of it there.
  await ready(page);
  if (browserName === 'chromium') await expect(says(page)).not.toContainText('HDR');
  else await expect(says(page)).toHaveText(/It is for HDR screens, and this browser does not show it right\. The new one is as it should be\.$/);
  const { data, said } = await out(page, 'lamps.avif'), { size, colors } = await colorsAt(page, data, BRIGHT.at);
  expect([starts(data), said, size]).toEqual(['jpg', null, [128, 64]]);
  colors.forEach((c, i) => c.forEach((v, k) => expect(Math.abs(v - BRIGHT.colors[i][k]), `${c} for ${BRIGHT.colors[i]}`).toBeLessThanOrEqual(5)));
  expect(errors).toEqual([]);
});
