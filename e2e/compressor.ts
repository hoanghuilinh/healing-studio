// The image compressor, worked by a test: pictures to give it, what it says about them, and what comes out.
import { expect, type Page } from '@playwright/test';
import type { Given } from './paste';

export { give } from './paste';
export type { Given };
export const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
export const starts = (b: Buffer) => (b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.toString('latin1', 1, 4) === 'PNG' ? 'png' : b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : b.toString('latin1', 0, 3).toLowerCase());

/** Opens the tool, with settings if there are any. */
export async function open(page: Page, set: Record<string, unknown> = {}) {
  await page.goto('/robots.txt');
  await page.evaluate((s) => localStorage.setItem('gs-image-compressor-draft-v1', s), JSON.stringify({ how: 'same', look: 75, most: 200, as: 'same', side: 0, ground: '#FFFFFF', keep: false, ...set }));
  await page.goto('/tools/image-compressor');
  await page.getByRole('button', { name: 'Choose pictures' }).first().waitFor();
}
export const list = (page: Page) => page.getByRole('list', { name: 'Your pictures' }).getByRole('listitem');
export const canvas = (page: Page) => page.getByRole('region', { name: 'Canvas' });
export const says = (page: Page) => canvas(page).getByRole('status');
export const chips = (page: Page, group: string) => page.getByRole('group', { name: group, exact: true });
export const hidden = (page: Page) => page.getByRole('region', { name: 'Hidden' });
/** Brings files and waits until nothing is worked on any more. */
export async function bring(page: Page, files: Given[], all = files.length) {
  const tab = page.getByRole('group', { name: 'Panels' }).getByRole('button', { name: 'Pictures' });
  if (await tab.isVisible()) await tab.click();
  await page.locator('input[type=file]').setInputFiles(files);
  await expect(list(page)).toHaveCount(all);
  await ready(page);
}
export const ready = (page: Page) => expect(list(page).filter({ hasText: /working…|waiting…/ })).toHaveCount(0, { timeout: 60_000 });
export async function save(page: Page, name: string | RegExp = 'Download') {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name, exact: typeof name === 'string' }).first().click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}

/** Pictures made here: each says something else about what a file has to hold. */
export const pictures = (page: Page, w = 400, h = 300) => page.evaluate(async ([w, h]) => {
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
  // A photo, and beside it red words on white: half as sharp, their color would run.
  pixels((x, y) => (x < w / 2 ? hill(x, y) : [255, 255, 255, 255]));
  g.fillStyle = '#e00000'; g.font = 'bold 15px sans-serif';
  for (let y = 24; y < h; y += 24) g.fillText('Now only 2.90 each', w / 2 + 12, y);
  keep('offer.png');
  return out;
}, [w, h]).then((all) => (name: string, as = name): Given => ({ name: as, mimeType: MIME[name.split('.').pop()!], buffer: Buffer.from(all[name], 'base64') }));

/** Two files, opened by the browser: their size, and how far apart their pixels are at the worst and in the mean, of 255. */
export const between = (page: Page, a: Buffer, b: Buffer) => page.evaluate(async (files) => {
  const [p, q] = await Promise.all(files.map(async ([type, b64]) => {
    const i = new Image(); i.src = `data:${type};base64,${b64}`; await i.decode();
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!; c.width = i.naturalWidth; c.height = i.naturalHeight; g.drawImage(i, 0, 0);
    return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
  }));
  let worst = 0, sum = 0;
  if (p.d.length === q.d.length) for (let i = 0; i < p.d.length; i++) { const far = Math.abs(p.d[i] - q.d[i]); sum += far; if (far > worst) worst = far; }
  return { size: [q.w, q.h], same: p.w === q.w && p.h === q.h, worst, mean: sum / p.d.length };
}, [a, b].map((f) => [MIME[starts(f)], f.toString('base64')]));

/** A file that the browser opens: its size, and its colors at some places. */
export const colorsAt = (page: Page, file: Buffer, at: number[][]) => page.evaluate(async ([b64, type, at]) => {
  const i = new Image(), c = document.createElement('canvas'), g = c.getContext('2d')!;
  i.src = `data:${type};base64,${b64}`; await i.decode(); c.width = i.naturalWidth; c.height = i.naturalHeight; g.drawImage(i, 0, 0);
  return { size: [c.width, c.height], colors: at.map(([x, y]) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)]) };
}, [file.toString('base64'), MIME[starts(file)], at] as const);

/** Notes of a camera, as a phone writes them: how the picture has to be turned, its name, the day and the place. With `all`, also whose it is, its number, the time zone, a small copy, and `room` bytes that only its maker can read. */
export function camera(turn: number, { little = false, all = false, room = 40 } = {}): Buffer {
  type Row = [tag: number, is: number, many: number, value: Buffer];
  const n = (size: 2 | 4, v: number) => { const b = Buffer.alloc(size); if (little) b.writeUIntLE(v, 0, size); else b.writeUIntBE(v, 0, size); return b; };
  const text = (tag: number, s: string): Row => [tag, 2, s.length + 1, Buffer.from(`${s}\0`, 'latin1')], long = (tag: number, v: number): Row => [tag, 4, 1, n(4, v)], parts = (tag: number, ...v: number[]): Row => [tag, 5, v.length, Buffer.concat(v.flatMap((x) => [n(4, x), n(4, 1)]))];
  const branch = (at: number, rows: Row[], next = 0) => {
    let behind = at + 2 + rows.length * 12 + 4;
    const near = rows.map(([tag, is, many, value]) => { const far = value.length > 4, row = Buffer.concat([n(2, tag), n(2, is), n(4, many), far ? n(4, behind) : value, Buffer.alloc(far ? 0 : 4 - value.length)]); if (far) behind += value.length; return row; });
    return Buffer.concat([n(2, rows.length), ...near, n(4, next), ...rows.filter((r) => r[3].length > 4).map((r) => r[3])]);
  };
  const head = Buffer.concat([Buffer.from(little ? 'II' : 'MM'), n(2, 42), n(4, 8)]), maker = Buffer.alloc(room, 'only its maker knows. ');
  // Where a branch begins is known once those before it are written. How long they are does not hang on it.
  const top = (more: number, place: number, small: number) => branch(8, [text(0x110, 'Garden phone'), [0x112, 3, 1, n(2, turn)], ...(all ? [text(0x131, 'Pictures 4.2'), text(0x13b, 'Jane Doe')] : []), long(0x8769, more), long(0x8825, place)], small);
  const second = 8 + top(0, 0, 0).length, more = branch(second, [text(0x9003, '2026:07:18 19:42:10'), ...(all ? [text(0x9011, '+07:00'), [0x927c, 7, room, maker] as Row, text(0xa431, 'SN-4711')] : [])]);
  const third = second + more.length, place = branch(third, [text(1, 'N'), parts(2, 21, 1, 30), text(3, 'E'), parts(4, 105, 51, 0)]), fourth = third + place.length;
  return Buffer.concat([head, top(second, third, all ? fourth : 0), more, place, ...(all ? [branch(fourth, [long(0x201, fourth + 30), long(0x202, 600)]), Buffer.alloc(600, 'a small copy ')] : [])]);
}
export const TOLD = [{ kind: 'place', text: '21.0250° N, 105.8500° E' }, { kind: 'date', text: '2026-07-18 19:42' }, { kind: 'camera', text: 'Garden phone' }];
/** With `all`: these too. */
export const MORE = [{ kind: 'serial', text: 'SN-4711' }, { kind: 'person', text: 'Jane Doe' }, { kind: 'program', text: 'Pictures 4.2' }, { kind: 'small', text: '' }];
/** A JPG with the notes of a camera put in. */
export const told = (jpg: Given, turn = 1, name = jpg.name): Given => { const d = camera(turn), size = Buffer.alloc(2); size.writeUInt16BE(d.length + 8); return { ...jpg, name, buffer: Buffer.concat([jpg.buffer.subarray(0, 2), Buffer.from([0xff, 0xe1]), size, Buffer.from('Exif\0\0', 'latin1'), d, jpg.buffer.subarray(2)]) }; };

