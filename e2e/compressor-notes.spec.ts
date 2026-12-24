import { utimesSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { aboutOf } from '../src/tools/image-compressor/about';
import { cleanAvif } from '../src/tools/image-compressor/clean';
import { dayAndCamera, lean } from '../src/tools/image-compressor/exif';
import { keptOf, notesIn, saysOnly, withNotes } from '../src/tools/image-compressor/notes';
import { between, bring, camera, canvas, chips, hidden, MORE, open, pictures, ready, save, starts, TOLD, told } from './compressor';
import { heic, heifFile, opens, squares, type Square, type Wanted } from './heif-file';
import { daysIn } from './unzip';

// What a file says beside its picture, as a phone writes it: what of it stays in the smaller file, and what does not.

const XML = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:Description xmp:CreatorTool="Pictures 4.2"><dc:creator><rdf:Seq><rdf:li>Jane Doe</rdf:li></rdf:Seq></dc:creator></rdf:Description></x:xmpmeta>';
const ALL = [...TOLD, ...MORE], [, DAY, CAMERA] = TOLD, WAYS = [[true, 'Everything'], ['date', 'Date and camera'], [false, 'Nothing']] as const;
const bare = Uint8Array.of(0xff, 0xd8, 0xff, 0xd9), of = (exif?: Uint8Array) => aboutOf(withNotes(bare, { exif })), holds = (data: Uint8Array, word: string) => Buffer.from(data).includes(word);
/** Words that belong to somebody: none of them may be left behind, also not where no reader looks. */
const OWN = ['Jane', 'SN-4711', '+07:00', 'only its maker', 'a small copy', 'Pictures 4.2'];

test('the notes of a camera: only the day and the camera stay, and how the picture has to be turned', () => {
  for (const little of [false, true]) {
    const all = camera(6, { little, all: true }), left = dayAndCamera(all)!;
    expect(of(all)).toEqual({ facts: ALL, moves: false, turn: 6 });
    expect(of(left)).toEqual({ facts: [DAY, CAMERA], moves: false, turn: 6 });
    expect(OWN.filter((word) => !holds(all, word))).toEqual([]);
    expect(OWN.filter((word) => holds(left, word))).toEqual([]);
    expect(left.length).toBeLessThan(140);
    // Doing it again changes nothing, so the file is known as one that is done.
    expect([...dayAndCamera(left)!]).toEqual([...left]);
    expect([all, left].map((exif) => saysOnly(withNotes(bare, { exif }), { exif: left }))).toEqual([false, true]);
  }
  // Nothing to keep: no notes at all, rather than empty ones.
  expect(dayAndCamera(Uint8Array.of(77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0))).toBeUndefined();
  // Whatever is wrong with them, nothing breaks.
  const whole = camera(6, { all: true });
  let seed = 5;
  const any = (n: number) => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) % n;
  for (let i = 0; i < 3000; i++) { const b = Uint8Array.from(whole.subarray(0, i & 1 ? whole.length : any(whole.length))); for (let k = any(6); k; k--) b[any(b.length)] = any(256); for (const made of [dayAndCamera(b), lean(b)]) if (made) of(made); of(b); }
});

test('notes that are too long for a JPG: all of them but the longest go along', () => {
  // One piece of a JPG holds 65,533 bytes. Some phones write three times as many into a HEIC.
  const exif = camera(6, { all: true, room: 190_000 }), file = heifFile({ width: 128, height: 128, columns: 1, tiles: squares('hvc1').slice(0, 1), exif, xmp: XML });
  expect(aboutOf(file).facts).toEqual(ALL);
  const kept = keptOf(file, true, 'jpg');
  expect(of(kept.exif).facts).toEqual(ALL.filter((f) => f.kind !== 'small'));
  expect(kept.exif!.length).toBeLessThan(400);
  expect(Buffer.from(kept.xmp!).toString()).toBe(XML);
  // The other kinds have room for all of it.
  for (const to of ['png', 'webp']) expect(Buffer.compare(keptOf(file, true, to).exif!, exif), to).toBe(0);
  expect(keptOf(file, false, 'jpg')).toEqual({});
});

/** With everything in it that a phone and a program write down. */
const photo = (kind: Square['kind'], name: string, more: Partial<Wanted> = {}) => heic(kind, name, { exif: camera(6, { all: true }), xmp: XML, ...more });

test('a photo of an iPhone: what stays is what was picked, and it takes no more room than it needs', async ({ page }) => {
  await open(page, { keep: true });
  const { yes: kind } = await opens(page);
  test.skip(!kind, 'This browser has no decoder for either');
  // Its notes stand before the picture, and there is a second picture with notes of its own.
  const from = photo(kind!, 'IMG_0001.HEIC', { light: squares(kind!) }), light = { kind: 'light', text: '' };
  expect(aboutOf(from.buffer).facts).toEqual([...ALL, light]);
  await bring(page, [from]);
  for (const as of ['JPG', 'PNG', 'WebP']) {
    await chips(page, 'Save as').getByRole('button', { name: as, exact: true }).click();
    const long: number[] = [];
    for (const [keep, name] of WAYS) {
      await chips(page, 'What stays in the file').getByRole('button', { name, exact: true }).click();
      await ready(page);
      const { data } = await save(page), what = `${as}, ${name}`, facts = keep === true ? ALL : keep ? [DAY, CAMERA] : [];
      expect(starts(data), what).toBe(as.toLowerCase());
      // It is upright already, so the notes no longer turn it.
      expect(aboutOf(data), what).toEqual({ facts, moves: false, turn: 1 });
      expect(OWN.filter((word) => holds(data, word)), what).toEqual(keep === true ? OWN : []);
      expect(holds(data, 'The second picture'), what).toBe(false);
      // Said on the page is what stands in the file.
      const said = hidden(page).locator('dl');
      await expect(said, what).toHaveCount(keep === false ? 1 : 2);
      for (const { text } of [...facts].filter((f) => f.text)) await expect(said.last(), what).toContainText(text);
      if (!keep) await expect(hidden(page).getByRole('heading', { name: 'Still in the smaller file' }), what).toHaveCount(0);
      await expect(said.first(), what).toContainText('A second picture, for bright HDR screens');
      if (keep === 'date') await expect(said.first(), what).toContainText(TOLD[0].text);
      long.push(data.length);
    }
    const [all, day, none] = long;
    expect([day - none > 0, day - none < 250, all - none > 0, all - none < 1600], `${as}: ${long}`).toEqual([true, true, true, true]);
  }
});

test('up to a file size, with all it says: the picture keeps its pixels', async ({ page }) => {
  await open(page, { how: 'size', most: 12, keep: true });
  const { yes: kind } = await opens(page);
  test.skip(!kind, 'This browser has no decoder for either');
  await bring(page, [photo(kind!, 'IMG_0001.HEIC')]);
  const { data } = await save(page);
  expect(data.length).toBeLessThanOrEqual(12_000);
  expect(aboutOf(data).facts).toEqual(ALL);
  await expect(canvas(page).getByText('360×240')).toBeVisible();
});

test('an AVIF stays the file it is, only what it says is taken out', async ({ page }) => {
  // One square: Firefox does not open those that are put together from several.
  const from = { ...photo('av01', 'photo.avif', { brand: 'avif', width: 128, height: 128, columns: 1, tiles: squares('av01').slice(0, 1) }), mimeType: 'image/avif' }, about = aboutOf(from.buffer);
  expect(about.facts).toEqual(ALL);
  for (const [keep, facts] of [['date', [DAY, CAMERA]], [false, []]] as const) {
    const made = cleanAvif(from.buffer, about.turn, keptOf(from.buffer, keep, 'avif').exif);
    expect([made.length, aboutOf(made)]).toEqual([from.buffer.length, { facts, moves: false, turn: 6 }]);
    expect(OWN.filter((word) => holds(made, word))).toEqual([]);
    expect(notesIn(made).xmp && Buffer.from(notesIn(made).xmp!).toString().trim()).toBe('<x:xmpmeta xmlns:x="adobe:ns:meta/"/>');
  }
  await open(page);
  test.skip(!(await page.evaluate((b64) => { const i = new Image(); i.src = `data:image/avif;base64,${b64}`; return i.decode().then(() => true, () => false); }, from.buffer.toString('base64'))), 'This browser does not open it');
  await bring(page, [from]);
  await expect(canvas(page)).toContainText('Browsers cannot write this kind of file.');
  await expect(hidden(page).getByRole('heading', { name: 'Taken out' })).toBeVisible();
  await expect(hidden(page).getByRole('heading', { name: 'Still in the smaller file' })).toHaveCount(0);
  const { name, data } = await save(page);
  expect([name, data.length, aboutOf(data).facts]).toEqual(['photo.avif', from.buffer.length, []]);
  // Its picture is the same, to the last pixel.
  const shown = await page.evaluate(async (files) => { const all = await Promise.all(files.map(async (b64) => { const i = new Image(), c = document.createElement('canvas'), g = c.getContext('2d')!; i.src = `data:image/avif;base64,${b64}`; await i.decode(); c.width = i.naturalWidth; c.height = i.naturalHeight; g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); })); return { size: [all[0].width, all[0].height], same: all[0].data.every((v, i) => v === all[1].data[i]) }; }, [from.buffer, data].map((b) => b.toString('base64')));
  expect(shown).toEqual({ size: [128, 128], same: true });
});

test('a photo that is pressed twice with its day and camera: the second time it stays as it is', async ({ page }) => {
  await open(page, { keep: 'date' });
  const made = await pictures(page), jpg = made('photo.jpg'), exif = camera(1, { all: true });
  await bring(page, [{ ...jpg, buffer: Buffer.from(withNotes(jpg.buffer, { exif })) }]);
  const once = await save(page);
  expect(aboutOf(once.data).facts).toEqual([DAY, CAMERA]);
  await open(page, { keep: 'date' });
  await bring(page, [{ ...jpg, buffer: once.data }]);
  const again = await save(page);
  expect(Buffer.compare(once.data, again.data)).toBe(0);
  // Without them, all but the notes is still the same picture.
  await chips(page, 'What stays in the file').getByRole('button', { name: 'Nothing', exact: true }).click();
  await ready(page);
  const none = await save(page);
  expect([aboutOf(none.data).facts, (await between(page, once.data, none.data)).worst]).toEqual([[], 0]);
});

test('several as a ZIP: each has the day it was taken, or else that of its original, unless nothing is to stay', async ({ page }, info) => {
  await open(page, { keep: 'date' });
  const made = await pictures(page), photo = made('photo.jpg'), files = [{ ...photo, name: 'a.jpg' }, { ...made('screen.png'), name: 'b.png' }, told(photo, 1, 'c.jpg')], days = [new Date(2026, 6, 18, 19, 42, 10), new Date(2019, 0, 2, 3, 4, 6), new Date(2027, 0, 1)];
  const paths = files.map(({ name, buffer }, i) => { const path = info.outputPath(name); writeFileSync(path, buffer); utimesSync(path, days[i], days[i]); return path; });
  await page.locator('input[type=file]').setInputFiles(paths);
  await ready(page);
  const said = async () => [...daysIn((await save(page, 'Download all')).data)];
  // The last one was sent around, and its file is from another day than the photo in it.
  expect(await said()).toEqual([['a.jpg', '2026-07-18 19:42:10'], ['b.png', '2019-01-02 03:04:06'], ['c.jpg', '2026-07-18 19:42:00']]);
  // The day a photo was taken is one of the things that are to go.
  await chips(page, 'What stays in the file').getByRole('button', { name: 'Nothing', exact: true }).click();
  await ready(page);
  expect(await said()).toEqual(files.map(({ name }) => [name, '2026-01-01 00:00:00']));
});
