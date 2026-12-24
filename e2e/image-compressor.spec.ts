import { readFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { deflate } from '../src/lib/deflate';
import { aboutOf } from '../src/tools/image-compressor/about';
import { changeText, isSettings, sizeText } from '../src/tools/image-compressor/settings';
import { axe } from './axe';
import { pageErrors } from './errors';
import { shareSheet, shared } from './share-sheet';
import { far, shot } from './shot';
import { unzip } from './unzip';

interface Given { name: string; mimeType: string; buffer: Buffer }
const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
const starts = (b: Buffer) => (b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.toString('latin1', 1, 4) === 'PNG' ? 'png' : b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : b.toString('latin1', 0, 3).toLowerCase());

/** Opens the tool, with settings if there are any. */
async function open(page: Page, set: Record<string, unknown> = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((s) => localStorage.setItem('gs-image-compressor-draft-v1', s), JSON.stringify({ how: 'same', look: 75, most: 200, as: 'same', side: 0, ground: '#FFFFFF', keep: false, ...set }));
  await page.goto('/tools/image-compressor');
  await page.getByRole('button', { name: 'Choose pictures' }).first().waitFor();
}
const list = (page: Page) => page.getByRole('list', { name: 'Your pictures' }).getByRole('listitem');
const canvas = (page: Page) => page.getByRole('region', { name: 'Canvas' });
const says = (page: Page) => canvas(page).getByRole('status');
const chips = (page: Page, group: string) => page.getByRole('group', { name: group, exact: true });
const hidden = (page: Page) => page.getByRole('region', { name: 'Hidden' });
/** Brings files and waits until nothing is worked on any more. */
async function bring(page: Page, files: Given[], all = files.length) {
  const tab = page.getByRole('group', { name: 'Panels' }).getByRole('button', { name: 'Pictures' });
  if (await tab.isVisible()) await tab.click();
  await page.locator('input[type=file]').setInputFiles(files);
  await expect(list(page)).toHaveCount(all);
  await ready(page);
}
const ready = (page: Page) => expect(list(page).filter({ hasText: /working…|waiting…/ })).toHaveCount(0, { timeout: 60_000 });
async function save(page: Page, name: string | RegExp = 'Download') {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name, exact: typeof name === 'string' }).first().click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}

/** Pictures made here: each says something else about what a file has to hold. */
const pictures = (page: Page, w = 400, h = 300) => page.evaluate(async ([w, h]) => {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, out: Record<string, string> = {};
  c.width = w; c.height = h;
  const pixels = (color: (x: number, y: number) => number[]) => { const d = g.createImageData(w, h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) d.data.set(color(x, y), i); g.putImageData(d, 0, 0); };
  let seed = 7;
  const chance = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) >> 16) / 32768, keep = (name: string, type = 'image/png', quality = 0.95) => { out[name] = c.toDataURL(type, quality).split(',')[1]; };
  const hill = (x: number, y: number) => { const a = Math.sin(x / 23) * 40 + Math.cos(y / 31 + x / 90) * 50, n = (chance() - 0.5) * 14; return [150 + a + n, 120 + a * 0.6 + y / 6 + n, 90 + y / 3 - a * 0.3 + n, 255].map((v) => Math.max(0, Math.min(255, v))); };
  pixels(hill); keep('photo.png'); keep('photo.jpg', 'image/jpeg'); keep('photo.webp', 'image/webp');
  pixels((x, y) => { const v = (x >> 4) + (y >> 4) & 1 ? 255 : 0; return [v, v, v, 255]; }); keep('board.png');
  pixels((x) => { const v = (x * 255) / (w - 1); return [v, v, v, 255]; }); keep('grays.png');
  pixels((x, y) => (Math.hypot(x - w / 2, y - h / 2) < 90 ? [220, 40, 90, 255] : Math.hypot(x - w / 2, y - h / 2) < 92 ? [220, 40, 90, 120] : [0, 0, 0, 0])); keep('logo.png');
  // Words and boxes: what a screenshot is made of.
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) { g.fillStyle = `hsl(${i * 30} 70% 50%)`; g.fillRect(16 + (i % 4) * 96, 16 + Math.floor(i / 4) * 70, 84, 40); g.fillStyle = '#222'; g.font = '13px sans-serif'; g.fillText(`Item ${i + 1}: words`, 16 + (i % 4) * 96, 72 + Math.floor(i / 4) * 70); }
  keep('screen.png');
  return out;
}, [w, h]).then((all) => (name: string, as = name): Given => ({ name: as, mimeType: MIME[name.split('.').pop()!], buffer: Buffer.from(all[name], 'base64') }));

/** Two files, opened by the browser: their size, and how far apart their pixels are at the worst and in the mean, of 255. */
const between = (page: Page, a: Buffer, b: Buffer) => page.evaluate(async (files) => {
  const [p, q] = await Promise.all(files.map(async ([type, b64]) => {
    const i = new Image(); i.src = `data:${type};base64,${b64}`; await i.decode();
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!; c.width = i.naturalWidth; c.height = i.naturalHeight; g.drawImage(i, 0, 0);
    return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
  }));
  let worst = 0, sum = 0;
  if (p.d.length === q.d.length) for (let i = 0; i < p.d.length; i++) { const far = Math.abs(p.d[i] - q.d[i]); sum += far; if (far > worst) worst = far; }
  return { size: [q.w, q.h], same: p.w === q.w && p.h === q.h, worst, mean: sum / p.d.length };
}, [a, b].map((f) => [MIME[starts(f)], f.toString('base64')]));

/** Notes of a camera, as a phone writes them: how the picture has to be turned, its name, the day and the place. */
function camera(turn: number): Buffer {
  const text = (s: string) => Buffer.from(`${s}\0`, 'latin1'), parts = (...n: number[]) => Buffer.concat(n.map((v) => { const b = Buffer.alloc(8); b.writeUInt32BE(v); b.writeUInt32BE(1, 4); return b; }));
  const short = (n: number) => { const b = Buffer.alloc(4); b.writeUInt16BE(n); return b; }, long = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  let out = Buffer.from('MM\0*\0\0\0\x08', 'latin1');
  const write = (notes: [tag: number, is: number, many: number, value: Buffer][]) => {
    let behind = out.length + 2 + notes.length * 12 + 4;
    const rows = notes.map(([tag, is, many, value]) => { const at = value.length > 4 ? long(behind) : Buffer.concat([value, Buffer.alloc(4)]).subarray(0, 4), row = Buffer.concat([short(tag).subarray(0, 2), short(is).subarray(0, 2), long(many), at]); if (value.length > 4) behind += value.length; return row; });
    out = Buffer.concat([out, short(notes.length).subarray(0, 2), ...rows, long(0), ...notes.filter((n) => n[3].length > 4).map((n) => n[3])]);
  };
  const name = text('Garden phone'), top = 8 + 2 + 4 * 12 + 4 + name.length, day = text('2026:07:18 19:42:10');
  write([[0x110, 2, name.length, name], [0x112, 3, 1, short(turn)], [0x8769, 4, 1, long(top)], [0x8825, 4, 1, long(top + 2 + 12 + 4 + day.length)]]);
  write([[0x9003, 2, day.length, day]]);
  write([[1, 2, 2, text('N')], [2, 5, 3, parts(21, 1, 30)], [3, 2, 2, text('E')], [4, 5, 3, parts(105, 51, 0)]]);
  return out;
}
const TOLD = [{ kind: 'place', text: '21.0250° N, 105.8500° E' }, { kind: 'date', text: '2026-07-18 19:42' }, { kind: 'camera', text: 'Garden phone' }];
/** A JPG with the notes of a camera put in. */
const told = (jpg: Given, turn = 1, name = jpg.name): Given => { const d = camera(turn), size = Buffer.alloc(2); size.writeUInt16BE(d.length + 8); return { ...jpg, name, buffer: Buffer.concat([jpg.buffer.subarray(0, 2), Buffer.from([0xff, 0xe1]), size, Buffer.from('Exif\0\0', 'latin1'), d, jpg.buffer.subarray(2)]) }; };

test('words: sizes and changes as people say them, and settings from outside are looked at', () => {
  expect([0, 999, 1000, 9949, 9950, 84_400, 999_499, 999_500, 1_240_000, 9_949_999, 12_600_000].map(sizeText)).toEqual(['0 B', '999 B', '1.0 KB', '9.9 KB', '10 KB', '84 KB', '999 KB', '1.0 MB', '1.2 MB', '9.9 MB', '13 MB']);
  expect([[1000, 130], [1000, 1], [1000, 1000], [1000, 1004], [1000, 1400], [1000, 12_000]].map(([a, b]) => changeText(a, b))).toEqual(['87% smaller', '99% smaller', 'same size', 'same size', '40% larger', '12 times as large']);
  const good = { how: 'same', look: 75, most: 200, as: 'same', side: 0, ground: '#FFFFFF', keep: false };
  expect(isSettings(good)).toBe(true);
  for (const bad of [null, [], { ...good, how: 'toString' }, { ...good, look: 200 }, { ...good, look: '75' }, { ...good, most: 0 }, { ...good, as: 'exe' }, { ...good, side: 3 }, { ...good, ground: ['#FFFFFF'] }, { ...good, ground: 'url(x)' }, { ...good, keep: 1 }]) expect(isSettings(bad), JSON.stringify(bad)).toBe(false);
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

test('what a photo says about itself: shown, taken out, or kept; and it stays upright', async ({ page }) => {
  await open(page);
  const made = await pictures(page), photo = told(made('photo.jpg'), 6);
  expect(aboutOf(photo.buffer)).toEqual({ facts: TOLD, moves: false, turn: 6 });
  await bring(page, [photo]);
  await expect(canvas(page)).toContainText('300×400');
  for (const { text } of TOLD) await expect(hidden(page)).toContainText(text);
  await expect(hidden(page)).toContainText('Taken out: the smaller file says none of this.');
  for (const how of ['Looks the same', 'Lossless']) for (const as of ['Same', 'JPG', 'PNG', 'WebP']) {
    await chips(page, 'Quality').getByRole('button', { name: how, exact: true }).click();
    await chips(page, 'Save as').getByRole('button', { name: as, exact: true }).click();
    for (const keep of [true, false]) {
      await page.getByRole('checkbox', { name: 'Keep it in the file' }).setChecked(keep);
      await ready(page);
      await expect(hidden(page)).toContainText(keep ? 'Still in the smaller file' : 'Taken out');
      const { data } = await save(page), what = `${how}, ${as}, ${keep ? 'kept' : 'taken out'}`;
      expect(aboutOf(data).facts, what).toEqual(keep ? TOLD : []);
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
  const made = await pictures(page), give = (how: 'drop' | 'paste', files: Given[]) => page.evaluate(([how, files]) => {
    const data = new DataTransfer(), on = { bubbles: true, cancelable: true };
    for (const { name, mimeType, b64 } of files) data.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name, { type: mimeType }));
    const event = how === 'drop' ? new DragEvent('drop', { dataTransfer: data, ...on }) : new ClipboardEvent('paste', { clipboardData: data, ...on });
    if (event instanceof ClipboardEvent && !event.clipboardData?.files.length) Object.defineProperty(event, 'clipboardData', { value: data });
    document.body.dispatchEvent(event);
  }, [how, files.map(({ name, mimeType, buffer }) => ({ name, mimeType, b64: buffer.toString('base64') }))] as const);
  await page.getByRole('button', { name: 'Try it with a sample' }).click();
  await expect(says(page)).toContainText(/^7\d% smaller\. Side by side at 100%, you cannot tell them apart\.$/, { timeout: 30_000 });
  await expect(hidden(page)).toContainText('46.5558° N, 7.9022° E');
  await give('drop', [made('photo.jpg'), made('screen.png')]);
  await expect(list(page)).toHaveCount(3);
  // What came last is looked at.
  await expect(list(page).nth(1).getByRole('button').first()).toHaveAttribute('aria-pressed', 'true');
  await give('paste', [made('logo.png')]);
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
      if (width < 1024) await panels.getByRole('button', { name: 'Pictures' }).click();
      await list(page).getByRole('button', { name: /^cut\.png/ }).click();
      await look('damaged');
    });
  }
});
