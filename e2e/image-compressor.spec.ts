import { readFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { deflate } from '../src/lib/deflate';
import { aboutOf } from '../src/tools/image-compressor/about';
import { jpegAt, wholeOf } from '../src/tools/image-compressor/quality';
import { changeText, isSettings, SIDE, sizeText } from '../src/tools/image-compressor/settings';
import { htmlOf, loadsOf, needOf, pickOf, readWidths, waysFor, widthsFor } from '../src/tools/image-compressor/widths';
import { axe } from './axe';
import { between, bring, canvas, chips, type Given, give, hidden, list, MIME, open, pictures, ready, save, says, starts, TOLD, told } from './compressor';
import { pageErrors } from './errors';
import { BRIGHT, CAT } from './heif-file';
import { shareSheet, shared } from './share-sheet';
import { far, shot } from './shot';
import { unzip } from './unzip';

test('words: sizes and changes as people say them, and settings from outside are looked at', () => {
  expect([0, 999, 1000, 9949, 9950, 84_400, 999_499, 999_500, 1_240_000, 9_949_999, 12_600_000].map(sizeText)).toEqual(['0 B', '999 B', '1.0 KB', '9.9 KB', '10 KB', '84 KB', '999 KB', '1.0 MB', '1.2 MB', '9.9 MB', '13 MB']);
  expect([[1000, 130], [1000, 1], [1000, 1000], [1000, 1004], [1000, 1400], [1000, 12_000]].map(([a, b]) => changeText(a, b))).toEqual(['87% smaller', '99% smaller', 'same size', 'same size', '40% larger', '12 times as large']);
  const good = { how: 'same', look: 75, most: 200, as: 'same', side: 0, ground: '#FFFFFF', keep: false };
  for (const more of [{}, { widths: [640, 1280], shown: 0 }, { shown: 700 }]) expect(isSettings({ ...good, ...more })).toBe(true);
  for (const bad of [null, [], { ...good, how: 'toString' }, { ...good, look: 200 }, { ...good, look: '75' }, { ...good, most: 0 }, { ...good, as: 'exe' }, { ...good, side: 3 }, { ...good, ground: ['#FFFFFF'] }, { ...good, ground: 'url(x)' }, { ...good, keep: 1 }, { ...good, widths: [] }, { ...good, widths: '640' }, { ...good, widths: [640, 3] }, { ...good, widths: Array(9).fill(640) }, { ...good, shown: 3 }]) expect(isSettings(bad), JSON.stringify(bad)).toBe(false);
});

test('several widths: picked for the screens people have, typed ones looked at, and the HTML that goes with them', () => {
  expect([0, 1200, 800, 400, 200].map(widthsFor)).toEqual([[830, 1180, 1370, 1920, 2560], [830, 1200, 1320, 1800, 2400], [830, 1090, 1290, 1600], [400, 600, 800], [200, 300, 400]]);
  for (const shown of [0, 16, 100, 333, 700, 1000, 1600, 8000]) {
    const ways = waysFor(shown), widths = widthsFor(shown);
    ways.forEach((w, i) => { expect(w).toEqual([...new Set(w)].sort((a, b) => a - b)); expect(w).toHaveLength(i + 1); if (i) expect(loadsOf(w, shown)).toBeLessThan(loadsOf(ways[i - 1], shown)); });
    expect(widths.at(-1), `${shown}`).toBe(shown ? Math.min(2560, Math.ceil(shown / 5) * 10) : 2560);
    // In tens, the steps are too far apart for a picture the size of an icon.
    if (shown !== 16) expect(loadsOf(widths, shown), `${shown}`).toBeLessThan(1.12);
  }
  // No other three do better: all of them are tried, in tens.
  let least = Infinity;
  for (let a = 100; a < 800; a += 10) for (let b = a + 10; b < 800; b += 10) least = Math.min(least, loadsOf([a, b, 800], 400));
  expect(loadsOf(waysFor(400)[2], 400)).toBeCloseTo(least, 9);
  expect([1, 829, 830, 831, 9000].map((need) => pickOf([830, 1180], need))).toEqual([830, 830, 830, 1180, 1180]);
  expect([needOf(0, 390, 3), needOf(800, 390, 3), needOf(200, 390, 3), needOf(800, 1536, 1.25)]).toEqual([1170, 1170, 600, 1000]);

  expect(readWidths('640, 1280 and 1920px', SIDE)).toEqual([640, 1280, 1920]);
  expect(readWidths('900;300 300\n3', SIDE)).toEqual([300, 900]);
  expect(readWidths('100 200 300 400 500 600 700 800 900 1000', SIDE)).toHaveLength(8);
  for (const none of ['', 'wide', '3', '99999', '-']) expect(readWidths(none, SIDE), none).toBeNull();

  const file = (width: number) => ({ name: `a-${width}.webp`, width, height: width * 0.75 });
  expect(htmlOf([file(400), file(800)], 400)).toBe('<img\n  srcset="\n    a-400.webp 400w,\n    a-800.webp 800w\n  "\n  sizes="(min-width: 400px) 400px, 100vw"\n  src="a-800.webp"\n  width="400" height="300"\n  alt="What there is to see"\n  loading="lazy"\n>');
  expect(htmlOf([file(400), file(800)], 0, true)).toMatch(/sizes="100vw"\n {2}src="a-800\.webp"\n {2}width="800" height="600"[^]*fetchpriority="high"\n>$/);
  // A picture that is narrower than its place, and one that has a single file.
  expect(htmlOf([file(300), file(400)], 800)).toContain('sizes="(min-width: 400px) 400px, 100vw"');
  expect(htmlOf([file(400)], 800)).not.toMatch(/srcset|sizes/);
});

test('packing: whatever goes in comes out again, and smaller than from zlib', () => {
  let seed = 3;
  const chance = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) >> 16) / 32768, words = readFileSync('src/data/tools.ts');
  const rows = Buffer.alloc(120_000, 0).map((_, i) => (i % 400 ? Math.round(Math.sin(i / 40) * 20 + (Math.floor(i / 400) % 7)) & 255 : 1));
  for (const [name, data] of Object.entries({ nothing: Buffer.alloc(0), one: Buffer.from([7]), three: Buffer.from('aaa'), zeros: Buffer.alloc(300_000), noise: Buffer.alloc(70_000).map(() => chance() * 256), words, rows, both: Buffer.concat([words, Buffer.alloc(40_000).map(() => chance() * 256), words]) })) {
    const packed = deflate(data);
    expect(Buffer.compare(inflateSync(packed), data), name).toBe(0);
    if (data.length > 1000) expect(packed.length, name).toBeLessThanOrEqual(deflateSync(data, { level: 9 }).length + 60);
  }
});

/** Presses one of the pictures in the list and saves what came of it. */
async function saveOf(page: Page, name: string) {
  await list(page).getByRole('button', { name: new RegExp(`^${name.replace(/[.()]/g, '\\$&')} `) }).click();
  return save(page, (await list(page).count()) > 1 ? `Download ${name}` : 'Download');
}

test('lossless: not one pixel changes, in each kind of file', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, { how: 'exact' });
  const made = await pictures(page), names = ['photo.jpg', 'photo.png', 'board.png', 'grays.png', 'logo.png', 'screen.png'];
  await bring(page, names.map((n) => made(n)));
  for (const n of names) {
    const { name, data } = await saveOf(page, n), was = made(n).buffer;
    expect(name).toBe(n);
    expect(starts(data)).toBe(n.split('.')[1]);
    expect(data.length, n).toBeLessThan(was.length);
    expect(await between(page, was, data), n).toMatchObject({ same: true, worst: 0 });
    await expect(says(page)).toHaveText(n === 'photo.png' ? /smaller\. As a JPG it would be far smaller\.$/ : /smaller\. Not one pixel has changed\.$/);
  }
  // Two colors take one bit for each pixel, and a board of them hardly anything.
  expect((await saveOf(page, 'board.png')).data.length).toBeLessThan(400);
  expect(errors).toEqual([]);
});

test('looks the same: far smaller, the same picture, and each kind of file under its own name', async ({ page }) => {
  await open(page);
  const made = await pictures(page), photos = ['photo.jpg', 'photo.png', 'photo.webp'];
  await bring(page, [made('photo.jpg', 'Holiday.JPEG'), made('photo.png'), made('photo.webp'), made('screen.png')]);
  const size = async () => (await list(page).getByRole('button', { name: /smaller$/ }).allTextContents()).length;
  expect(await size()).toBe(4);
  for (const [as, ends] of [['Same', ['JPEG', 'png', 'webp']], ['JPG', ['JPEG', 'jpg', 'jpg']], ['PNG', ['png', 'png', 'png']], ['WebP', ['webp', 'webp', 'webp']]] as const) {
    await chips(page, 'Save as').getByRole('button', { name: as, exact: true }).click();
    await ready(page);
    const all = unzip((await save(page, 'Download all')).data), names = [...all.keys()];
    expect(names).toHaveLength(4);
    for (const [i, from] of photos.entries()) {
      const name = names[i], data = all.get(name)!, what = `${from} as ${as}`;
      expect(name.split('.').pop(), what).toBe(ends[i]);
      expect(starts(data), what).toBe(ends[i].toLowerCase().replace('jpeg', 'jpg'));
      const far = await between(page, made(from).buffer, data);
      expect(far, what).toMatchObject({ size: [400, 300], same: true });
      expect(far.mean, what).toBeGreaterThan(0);
      expect(far.mean, what).toBeLessThan(4.5);
    }
  }
  // Three photos of one name and a kind each: none is written over another.
  expect(new Set(unzip((await save(page, 'Download all')).data).keys())).toEqual(new Set(['Holiday.webp', 'photo.webp', 'photo 2.webp', 'screen.webp']));
  await chips(page, 'Save as').getByRole('button', { name: 'Best', exact: true }).click();
  await ready(page);
  const best = [...unzip((await save(page, 'Download all')).data).values()].reduce((n, d) => n + d.length, 0);
  expect(best).toBeLessThan(photos.reduce((n, p) => n + made(p).buffer.length, 0) * 0.5);
});

test('what was made here is not taken from again: each kind of file comes back as it was', async ({ page }) => {
  await open(page);
  const made = await pictures(page), clear = async () => { for (const name of await list(page).getByRole('button', { name: /^Remove / }).all().then((all) => Promise.all(all.map((b) => b.getAttribute('aria-label'))))) await page.getByRole('button', { name: name!, exact: true }).click(); };
  for (const [how, as] of [['Looks the same', 'JPG'], ['Looks the same', 'PNG'], ['Looks the same', 'WebP'], ['Smaller', 'JPG']]) {
    await chips(page, 'Quality').getByRole('button', { name: how, exact: true }).click();
    await chips(page, 'Save as').getByRole('button', { name: as, exact: true }).click();
    await bring(page, [made('photo.png'), made('screen.png')]);
    const once = unzip((await save(page, 'Download all')).data), files = [...once].map(([name, buffer]): Given => ({ name, mimeType: MIME[name.split('.').pop()!], buffer }));
    await clear();
    await bring(page, files);
    for (const { name, buffer } of files) {
      const { data } = await saveOf(page, name);
      expect(Buffer.compare(data, buffer), `${name}, ${how}`).toBe(0);
      await expect(says(page)).toHaveText(/^Same size\. (It is as small as it gets this way|As a JPG it would be far smaller)\.$/);
    }
    await clear();
  }
});

/** How many pixels of a JPG share one color, across. */
const across = (jpg: Buffer) => { for (let i = 2; i < jpg.length; i += 2 + jpg.readUInt16BE(i + 2)) if (jpg[i + 1] >= 0xc0 && jpg[i + 1] <= 0xc2) return jpg[i + 11] >> 4; return 0; };

test('colors: half as sharp as the light where nobody sees it, and sharp where it would show', async ({ page }) => {
  await open(page, { as: 'jpg' });
  const made = await pictures(page);
  await bring(page, [made('photo.png'), made('offer.png')]);
  const photo = (await saveOf(page, 'photo.png')).data, offer = (await saveOf(page, 'offer.png')).data;
  expect([starts(photo), across(photo)]).toEqual(['jpg', 2]);
  expect([starts(offer), across(offer)]).toEqual(['jpg', 1]);
  // A WebP has no other colors than such halved ones: for the words it is not the best, however small.
  await chips(page, 'Save as').getByRole('button', { name: 'Best' }).click();
  await ready(page);
  expect(['offer.jpg', 'offer.png']).toContain((await saveOf(page, 'offer.png')).name);
});

test('a plain part of a JPG keeps its color, however small the file: on a page of that color no box shows around the picture', async ({ page }) => {
  let seed = 3;
  const next = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) >> 16) & 255, all = 16, tile = 32, wide = all * tile, colors = Array.from({ length: all * all }, () => [next(), next(), next()]);
  const strip = (y: number, rows: number) => { const d = new Uint8Array(wide * rows * 4).fill(255); for (let j = 0, at = 0; j < rows; j++) for (let x = 0; x < wide; x++, at += 4) d.set(colors[Math.floor((y + j) / tile) * all + Math.floor(x / tile)], at); return d; };
  for (const quality of [20, 45, 60, 75, 80, 90, 95]) {
    const file = Buffer.from(jpegAt(wholeOf(wide, wide, strip), quality));
    const seen = await page.evaluate(async ({ b64, all, tile, wide }) => {
      const i = new Image(), g = Object.assign(document.createElement('canvas'), { width: wide, height: wide }).getContext('2d', { willReadFrequently: true })!;
      i.src = `data:image/jpeg;base64,${b64}`; await i.decode(); g.drawImage(i, 0, 0);
      const { data } = g.getImageData(0, 0, wide, wide);
      return Array.from({ length: all * all }, (_, n) => { const at = ((Math.floor(n / all) + 0.5) * tile * wide + ((n % all) + 0.5) * tile) * 4; return [...data.slice(at, at + 3)]; });
    }, { b64: file.toString('base64'), all, tile, wide });
    expect(Math.max(...seen.map((c, n) => Math.max(...c.map((v, k) => Math.abs(v - colors[n][k]))))), `at ${quality}`).toBeLessThanOrEqual(1);
  }
});

test('up to a file size: no picture is larger, and it is as good as it gets', async ({ page }) => {
  await open(page, { how: 'size', most: 20, as: 'jpg' });
  const made = await pictures(page);
  await bring(page, [made('photo.png')]);
  await expect(list(page).getByRole('button', { name: /^photo\.png/ })).toContainText('KB');
  for (const as of ['JPG', 'WebP', 'PNG']) {
    await chips(page, 'Save as').getByRole('button', { name: as, exact: true }).click();
    await ready(page);
    const { data } = await save(page);
    expect(data.length, as).toBeLessThanOrEqual(20_000);
    expect(data.length, as).toBeGreaterThan(9000);
    // Too much for a PNG: it becomes a smaller picture, and says so.
    if (as === 'PNG') { await expect(says(page)).toContainText(/Made \d+×\d+ to fit\. A JPG keeps more of it\.$/); await canvas(page).getByRole('button', { name: 'Make it a JPG' }).click(); await ready(page); expect(starts((await save(page)).data)).toBe('jpg'); await canvas(page).getByRole('button', { name: 'Back to PNG' }).click(); }
    else expect((await between(page, made('photo.png').buffer, data)).size, as).toEqual([400, 300]);
  }
  await chips(page, 'File sizes people ask for').getByRole('button', { name: '50 KB' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Each at most' })).toHaveValue('50');
});

test('the longest side: smaller pictures stay as they are', async ({ page }) => {
  await open(page, { side: 200 });
  const made = await pictures(page);
  await bring(page, [made('photo.jpg'), made('logo.png')]);
  for (const n of ['photo.jpg', 'logo.png']) {
    const { data } = await saveOf(page, n);
    expect(await between(page, data, data), n).toMatchObject({ size: [200, 150] });
    await expect(canvas(page)).toContainText('200×150');
  }
  await page.getByRole('spinbutton', { name: 'At most', exact: true }).fill('900');
  await page.keyboard.press('Enter');
  await ready(page);
  await expect(canvas(page)).toContainText('400×300');
});

test('an AVIF, which no browser writes: it stays as long as it may, then a photo is a JPG and a drawing a PNG', async ({ page }) => {
  // The lamps are squares of even colors.
  const cat: Given = { name: 'cat.avif', mimeType: 'image/avif', buffer: CAT }, lamps: Given = { name: 'lamps.avif', mimeType: 'image/avif', buffer: BRIGHT.buffer };
  await open(page);
  await bring(page, [cat]);
  expect((await save(page)).name).toBe('cat.avif');
  for (const [set, name, most] of [[{ side: 96 }, 'cat.jpg', 2500], [{ how: 'size', most: 10 }, 'cat.avif', CAT.length], [{ how: 'exact', side: 96 }, 'cat.png', 40_000]] as const) {
    await open(page, set);
    await bring(page, [cat]);
    const made = await save(page);
    expect([made.name, made.data.length <= most], JSON.stringify(set)).toEqual([name, true]);
  }
  await open(page, { side: 100 });
  await bring(page, [lamps]);
  expect((await save(page)).name).toBe('lamps.png');
  // Files that belong together are of one kind, also the one that is as wide as the picture.
  await open(page, { widths: [72, 144], shown: 72 });
  await bring(page, [cat]);
  expect([...unzip((await save(page)).data).keys()].sort()).toEqual(['cat-144.jpg', 'cat-72.jpg', 'pictures.html']);
});

test('several widths at once: each file as wide as it says, one kind for all of a picture, and the HTML in the tool and in the ZIP', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, { as: 'best' });
  const large = await pictures(page, 1200, 900), small = await pictures(page), panel = page.getByRole('region', { name: 'File', exact: true });
  await bring(page, [large('photo.jpg', 'Living Room.jpg'), small('screen.png', 'small.png')]);
  await panel.getByRole('checkbox', { name: /^Several widths, for a website/ }).check();
  await expect(chips(page, 'Longest side')).toHaveCount(0);
  await expect(chips(page, 'How wide it gets on your page').getByRole('button', { pressed: true })).toHaveText('Full width');
  await chips(page, 'How wide it gets on your page').getByRole('button', { name: '400 px' }).click();
  const widths = panel.getByRole('textbox', { name: 'Widths of the files in pixels' }), of = chips(page, 'Width of the file');
  await expect(widths).toHaveValue('400, 600, 800');
  await ready(page);
  await expect(of.getByRole('button')).toHaveText([/^400 px, /, /^600 px, /, /^800 px, /]);
  // Each can be looked at by itself. The widest comes first.
  await expect(of.getByRole('button', { pressed: true })).toHaveText(/^800 px/);
  await expect(canvas(page)).toContainText('800×600');
  await of.getByRole('button', { name: /^400 px/ }).click();
  await expect(canvas(page)).toContainText('400×300');
  // Other widths are typed, and what is no width is left out.
  await widths.fill('500 px, 300, 2');
  await widths.press('Enter');
  await expect(widths).toHaveValue('300, 500');
  await ready(page);
  await expect(list(page).first()).toContainText(/2 files, \d+ KB/);
  const code = panel.getByRole('region', { name: 'HTML' }), html = (await code.textContent())!;
  expect(html).toMatch(/srcset="\s+living-room-300\.(jpg|webp) 300w,\s+living-room-500\.\1 500w\s+"\s+sizes="\(min-width: 400px\) 400px, 100vw"\s+src="living-room-500\.\1"\s+width="400" height="300"/);

  const { name, data } = await save(page, 'Download all'), files = unzip(data);
  expect(name).toBe('pictures.zip');
  // The small picture has 400 pixels, and is not blown up.
  const parts = [...files.keys()].map((n) => /^(.+)-(\d+)\.(jpg|png|webp)$/.exec(n)!).filter(Boolean);
  expect(parts.map((p) => `${p[1]} ${p[2]}`)).toEqual(['living-room 300', 'living-room 500', 'small 300', 'small 400']);
  expect(new Set(parts.map((p) => `${p[1]} ${p[3]}`)).size).toBe(2);
  for (const [n, , w, ext] of parts) { const f = files.get(n)!; expect(starts(f), n).toBe(ext); expect((await between(page, f, f)).size, n).toEqual([Number(w), Number(w) * 0.75]); }
  expect(files.get('pictures.html')!.toString()).toContain(html);
  expect(errors).toEqual([]);

  // The page in the ZIP, in this browser: it takes the file that was said, and names it.
  await page.route('http://files.test/**', (r) => { const n = r.request().url().split('/').pop()!, f = files.get(n); return f ? r.fulfill({ contentType: n.endsWith('html') ? 'text/html' : MIME[n.split('.').pop()!], body: f }) : r.fulfill({ status: 404 }); });
  await page.setViewportSize({ width: 250, height: 700 });
  await page.goto('http://files.test/pictures.html');
  const sharp = await page.evaluate(() => devicePixelRatio), took = pickOf([300, 500], needOf(400, 250, sharp));
  await expect(page.locator('section').first().locator('b')).toHaveText(new RegExp(`^living-room-${took}\\.`));
  await expect(page.locator('section').first().locator('pre')).toHaveText(html);
});

test('what a photo says about itself: shown, taken out, or kept; and it stays upright', async ({ page }) => {
  await open(page);
  const made = await pictures(page), photo = told(made('photo.jpg'), 6);
  expect(aboutOf(photo.buffer)).toEqual({ facts: TOLD, moves: false, turn: 6 });
  await bring(page, [photo]);
  await expect(canvas(page)).toContainText('300×400');
  for (const { text } of TOLD) await expect(hidden(page)).toContainText(text);
  await expect(hidden(page).getByRole('heading', { name: 'Taken out' })).toBeVisible();
  for (const how of ['Looks the same', 'Lossless']) for (const as of ['Same', 'JPG', 'PNG', 'WebP']) {
    await chips(page, 'Quality').getByRole('button', { name: how, exact: true }).click();
    await chips(page, 'Save as').getByRole('button', { name: as, exact: true }).click();
    for (const [keep, facts] of [['Everything', TOLD], ['Date and camera', TOLD.slice(1)], ['Nothing', []]] as const) {
      await chips(page, 'What stays in the file').getByRole('button', { name: keep, exact: true }).click();
      await ready(page);
      const { data } = await save(page), what = `${how}, ${as}, ${keep}`;
      expect(aboutOf(data).facts, what).toEqual(facts);
      await expect(hidden(page).getByRole('heading', { name: 'Still in the smaller file' }), what).toHaveCount(facts.length ? 1 : 0);
      const far = await between(page, photo.buffer, data);
      expect(far, what).toMatchObject({ size: [300, 400], same: true });
      expect(far.mean, what).toBeLessThan(how === 'Lossless' ? 1 : 4.5);
    }
  }
});

test('what cannot be made smaller says why, and does not keep the others from it', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page);
  const made = await pictures(page), frame = (index: number) => Buffer.from(`21f904000a0000002c000000000100010000020244${index ? '' : ''}0100`.replace('0244', index ? '024c' : '0244'), 'hex');
  const moves = Buffer.concat([Buffer.from('47494638396101000100800000000000ffffff', 'hex'), frame(0), frame(1), Buffer.from('3b', 'hex')]);
  const half = (g: Given, name: string): Given => ({ ...g, name, buffer: g.buffer.subarray(0, Math.round(g.buffer.length / 2)) });
  await bring(page, [
    half(made('photo.png'), 'cut.png'), half(made('photo.webp'), 'cut.webp'), { name: 'words.png', mimeType: 'image/png', buffer: Buffer.from('These are words') },
    { name: 'moves.gif', mimeType: 'image/gif', buffer: moves }, made('screen.png'), { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') },
  ], 5);
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: '1 of 6 files are no pictures' })).toBeVisible();
  const look = (name: string) => list(page).getByRole('button', { name: new RegExp(`^${name}`) }).click();
  for (const [name, why] of [['cut.png', 'This file is damaged: its end is missing.'], ['cut.webp', 'This file is damaged: its end is missing.'], ['words.png', /could not be opened/]] as const) {
    await look(name);
    await expect(says(page), name).toHaveText(why);
    await expect(canvas(page).getByRole('button', { name: `Download ${name}` })).toBeDisabled();
  }
  await look('moves.gif');
  await expect(says(page)).toHaveText('Same size. It moves, so its pictures stay as they are.');
  const all = unzip((await save(page, 'Download all')).data);
  expect([...all.keys()]).toEqual(['moves.gif', 'screen.png']);
  expect(Buffer.compare(all.get('moves.gif')!, moves)).toBe(0);
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: 'Downloaded 2 pictures. 3 could not be made smaller and are not in it' })).toBeVisible();
  for (const name of ['cut.png', 'cut.webp', 'words.png', 'moves.gif', 'screen.png']) await page.getByRole('button', { name: `Remove ${name}` }).click();
  await expect(page.getByRole('button', { name: 'Try it with a sample' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('what moves goes on moving, unless a kind of file is asked for that cannot: that gets its first picture', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page);
  const made = await pictures(page), photo = made('photo.webp'), n = (size: number, v: number) => { const b = Buffer.alloc(size); b.writeUIntLE(v, 0, size); return b; };
  const other = Buffer.from(await page.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 400, height: 300 }), g = c.getContext('2d')!; g.fillStyle = '#2255cc'; g.fillRect(0, 0, 400, 300); return c.toDataURL('image/webp', 0.8).split(',')[1]; }), 'base64');
  // Two files put into one that shows them in turn.
  const box = (name: string, ...parts: Buffer[]) => { const data = Buffer.concat(parts); return Buffer.concat([Buffer.from(name, 'latin1'), n(4, data.length), data, Buffer.alloc(data.length % 2)]); };
  const picture = (file: Buffer) => { for (let at = 12; at < file.length;) { const size = file.readUInt32LE(at + 4), next = at + 8 + size + (size % 2); if (/^VP8[ L]$/.test(file.toString('latin1', at, at + 4))) return file.subarray(at, next); at = next; } throw new Error('no picture'); };
  const size = Buffer.concat([n(3, 399), n(3, 299)]), body = Buffer.concat([Buffer.from('WEBP'), box('VP8X', n(4, 2), size), box('ANIM', n(4, 0), n(2, 0)), ...[photo.buffer, other].map((f) => box('ANMF', n(6, 0), size, n(3, 100), n(1, 0), picture(f)))]);
  const moves: Given = { name: 'moves.webp', mimeType: 'image/webp', buffer: Buffer.concat([Buffer.from('RIFF'), n(4, body.length), body]) }, kind = chips(page, 'Save as');
  await bring(page, [moves]);
  for (const as of ['Same', 'Best', 'WebP']) {
    await kind.getByRole('button', { name: as, exact: true }).click();
    await ready(page);
    await expect(says(page), as).toHaveText('Same size. It moves, so its pictures stay as they are.');
  }
  for (const as of ['JPG', 'PNG']) {
    await kind.getByRole('button', { name: as, exact: true }).click();
    await ready(page);
    await expect(says(page), as).toContainText(`This is the first of its pictures: a ${as} does not move.`);
    const { name, data } = await save(page);
    expect([name, starts(data)]).toEqual([`moves.${as.toLowerCase()}`, as.toLowerCase()]);
    expect((await between(page, photo.buffer, data)).mean, as).toBeLessThan(5);
  }
  expect(errors).toEqual([]);
});

test('a screenshot that is to be a JPG: how small it would be as a PNG, and one press to have that', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page, { as: 'jpg' });
  const made = await pictures(page), look = (name: string) => list(page).getByRole('button', { name: new RegExp(`^${name}`) }).click(), better = canvas(page).getByRole('button', { name: /^As a PNG: / });
  await bring(page, [made('photo.png'), made('screen.png')]);
  await look('screen.png');
  await expect(says(page)).toContainText('As a PNG it would be smaller still.');
  const size = (await better.textContent())!.replace('As a PNG: ', ''), jpg = (await save(page, 'Download screen.png')).data;
  await better.click();
  await expect(says(page)).not.toContainText('smaller still');
  await expect(list(page).filter({ hasText: 'screen.png' })).toContainText(size);
  const png = await save(page, 'Download screen.png');
  expect([png.name, starts(png.data), starts(jpg)]).toEqual(['screen.png', 'png', 'jpg']);
  expect(png.data.length).toBeLessThan(jpg.length * 0.8);
  await canvas(page).getByRole('button', { name: 'Back to JPG' }).click();
  await expect(better).toBeVisible();
  // A photo is right as a JPG.
  await look('photo.png');
  await expect(says(page)).toContainText('you cannot tell them apart');
  await expect(better).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('before and after: an edge to pull, by mouse and keys, and a closer look', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, { as: 'jpg', ground: '#2255CC' });
  await bring(page, [(await pictures(page, 1600, 1200))('logo.png')]);
  const edge = page.getByRole('slider', { name: /^The edge between/ }), box = async () => (await canvas(page).getByRole('img', { name: 'As it came' }).boundingBox())!;
  const at = async (x: number, y: number) => { const b = await box(), s = await shot(page); return s.at(b.x + b.width * x, b.y + b.height * y); };
  /** The new one is a JPG and has a ground of its own; the old one shows that there is nothing. */
  const blue = (c: number[]) => far(c, [0x22, 0x55, 0xcc]) < 6;
  await expect.poll(async () => blue(await at(0.95, 0.1))).toBe(true);
  expect(blue(await at(0.45, 0.1))).toBe(false);
  expect(blue(await at(0.55, 0.1))).toBe(true);
  await edge.focus();
  for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowLeft');
  await expect(edge).toHaveAttribute('aria-valuetext', 'The one as it is now covers 70 of 100');
  expect(blue(await at(0.35, 0.1))).toBe(true);
  const b = await box();
  await page.mouse.move(b.x + b.width * 0.3, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.8, b.y + b.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Number(await edge.inputValue())).toBeGreaterThan(75);
  expect(blue(await at(0.7, 0.1))).toBe(false);

  // Beside the edge a press looks closer, at the place that was pressed; then it can be moved.
  const zoom = chips(page, 'Zoom'), large = page.getByRole('region', { name: /^The picture, larger/ });
  await page.mouse.click(b.x + b.width * 0.25, b.y + b.height * 0.25);
  await expect(zoom.getByRole('button', { name: '100%' })).toHaveAttribute('aria-pressed', 'true');
  const place = () => large.evaluate((el) => [el.scrollLeft, el.scrollTop, el.scrollWidth, el.scrollHeight].map(Math.round));
  const [x, y, w, h] = await place();
  expect([w, h]).toEqual([1600, 1200]);
  expect(x).toBeLessThan(400);
  const l = (await large.boundingBox())!;
  await page.mouse.move(l.x + 200, l.y + 200);
  await page.mouse.down();
  await page.mouse.move(l.x + 100, l.y + 120, { steps: 5 });
  await page.mouse.up();
  const moved = await place();
  expect([moved[0] - x, moved[1] - y].map((d, i) => Math.abs(d - [100, 80][i]) <= 1)).toEqual([true, true]);
  await expect(zoom.getByRole('button', { name: '100%' })).toHaveAttribute('aria-pressed', 'true');
  await zoom.getByRole('button', { name: '200%' }).click();
  await expect.poll(async () => (await place())[2]).toBe(3200);
  await zoom.getByRole('button', { name: 'Fit' }).click();
  await expect(large).toHaveCount(0);
});

test('pictures come by dropping several and by pasting one; the sample shows what the tool does', async ({ page }) => {
  await open(page);
  const made = await pictures(page);
  await page.getByRole('button', { name: 'Try it with a sample' }).click();
  await expect(says(page)).toContainText(/^7\d% smaller\. Side by side at 100%, you cannot tell them apart\.$/, { timeout: 30_000 });
  await expect(hidden(page)).toContainText('46.5558° N, 7.9022° E');
  await give(page, 'drop', [made('photo.jpg'), made('screen.png')]);
  await expect(list(page)).toHaveCount(3);
  // What came last is looked at.
  await expect(list(page).nth(1).getByRole('button').first()).toHaveAttribute('aria-pressed', 'true');
  await give(page, 'paste', [made('logo.png')]);
  await expect(list(page)).toHaveCount(4);
  await ready(page);
  await expect(page.getByText(/^In all \d+% smaller/)).toBeVisible();
});

test('without a connection it says so, and goes on by itself once there is one', async ({ page }) => {
  await open(page);
  const made = await pictures(page);
  let away = true;
  await page.route(/\/_next\/static\/.*/, (r) => (away ? r.abort() : r.continue()));
  await page.locator('input[type=file]').setInputFiles([made('photo.jpg'), made('screen.png')]);
  await expect(says(page)).toContainText(/did not load|You are offline/);
  await expect(list(page).filter({ hasText: 'waiting…' })).toHaveCount(2);
  away = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await ready(page);
  await expect(says(page)).toContainText('smaller.');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 760 } });

  test('the share sheet gets every picture under its name', async ({ page }) => {
    await shareSheet(page);
    await open(page);
    const made = await pictures(page);
    await bring(page, [made('photo.jpg'), made('screen.png')]);
    await page.getByRole('button', { name: 'Share all pictures' }).click();
    await expect.poll(async () => (await shared(page)).map((s) => s.map((f) => `${f.name} ${f.type}`))).toEqual([['photo.jpg image/jpeg', 'screen.png image/png']]);
  });

  for (const theme of ['light', 'dark'] as const) for (const width of [375, 1280]) {
    test(`axe finds nothing, and nothing runs off the side: ${theme}, ${width}px`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
      await page.setViewportSize({ width, height: 860 });
      await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
      const look = async (what: string) => {
        expect((await axe(page)).violations.map((v) => `${what} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), what).toBe(width);
      };
      await open(page, { how: 'size', as: 'jpg', side: 300 });
      await look('empty');
      const made = await pictures(page), panels = page.getByRole('group', { name: 'Panels' });
      await bring(page, [told(made('photo.jpg'), 1, `a very long name of a picture that somebody has given it ${'x'.repeat(60)}.jpg`), made('screen.png'), { ...made('photo.png', 'cut.png'), buffer: made('photo.png').buffer.subarray(0, 900) }]);
      for (const panel of width < 1024 ? ['Pictures', 'Quality', 'File', 'Hidden'] : ['all']) {
        if (width < 1024) await panels.getByRole('button', { name: panel }).click();
        await look(panel);
      }
      await chips(page, 'Zoom').getByRole('button', { name: '200%' }).click();
      await look('closer');
      if (width < 1024) await panels.getByRole('button', { name: 'File' }).click();
      await page.getByRole('checkbox', { name: /^Several widths/ }).check();
      await chips(page, 'How wide it gets on your page').getByRole('button', { name: '400 px' }).click();
      await ready(page);
      await look('several widths');
      if (width < 1024) await panels.getByRole('button', { name: 'Pictures' }).click();
      await list(page).getByRole('button', { name: /^cut\.png/ }).click();
      await look('damaged');
    });
  }
});
