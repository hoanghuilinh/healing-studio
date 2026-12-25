import { drawPicture, newCanvas } from '@/lib/draw-picture';
import { mustRead, reads } from '@/lib/reads';
import { aboutOf, type About, type Fact } from './about';
import { alike, lookAt, lossAt, seenOf } from './alike';
import { besidePng, breaksOff, cleanAvif, cleanPng, cleanSegments, cleanWebp } from './clean';
import { upright } from './exif';
import { readJpeg } from './jpeg-read';
import { wavesOf, writeJpeg, type Waves } from './jpeg-write';
import { keptOf, roomFor, saysOnly, withNotes, type Keep, type Notes } from './notes';
import { readPng, type Pixels } from './png-read';
import { bestOf, tight, writePng } from './png-write';
import type { Means } from './profile';
import { fewColors, jpegAt, jpegWithin, lostIn, qualityFor, SEEN, sizeAt, wavesIn, wholeOf, type Strip, type Whole } from './quality';
import { qualityLeft, softer } from './soft';
import { meantToStay } from './stays';
import { stepsOf } from './webp-read';

// Makes one picture as small as was asked for. JPG and PNG are read and written here, the same in every browser; WebP is written by the browser,
// and what other kinds hold is what the browser says they hold.

export type Format = 'jpg' | 'png' | 'webp';
export const MIME: Record<Format, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export interface Wish {
  /** The kind of file to make: `best` is the one that comes out smallest. Without one, the kind it is already. */
  as?: Format | 'best';
  /** How much alike it has to look, up to 100: then nothing is lost. */
  look: number;
  /** At most so many bytes. */
  most?: number;
  /** The longest side is at most so many pixels. */
  side?: number;
  /** Instead of that, a file for each of these widths that the picture has the pixels for. */
  widths?: number[];
  /** What stands behind a picture that can be seen through, in a file that has no room for that. */
  ground: string;
  keep: Keep;
  /** Only a PNG that is smaller than so many bytes, and has all the pixels: there is another file already. */
  beat?: number;
}
export interface Pressed {
  data: Uint8Array<ArrayBuffer>;
  mime: string;
  width: number;
  height: number;
  /** How much alike it looks, as far as the measure can tell. 100 when nothing is lost. */
  look: number;
  /** The picture is as it was, to the last bit: it moves, this browser does not write its kind, or nothing smaller looks alike. */
  left?: 'moves' | 'kind' | 'deep' | 'small';
  /** It has fewer pixels than were asked for, as it would not have fit in so few bytes. */
  shrunk?: true;
  /** For one that nothing is lost of, all but this: it has fewer pixels, as was asked for; the browser has rounded the colors of what is half see-through; or it changes each picture a little that a page reads. */
  but?: 'sized' | 'round' | 'near';
  /** The first picture of one that moves: a file of the kind that was asked for holds only one. */
  first?: true;
  /** As a JPG it would be about this large: said when that is far less. */
  photo?: number;
  /** A JPG of a drawing or a screenshot: as a PNG it may well be smaller. */
  drawn?: true;
  /** This browser does not show the picture as it came right: it is one for HDR screens. */
  dark?: true;
}
/** With what the new file still says beside its picture. */
export interface Told extends Pressed { still: Fact[] }
/** A picture as pixels. `wide`: what their numbers mean, when some of its colors are stronger than every screen can show. */
export interface Opened { bitmap: ImageBitmap; wide?: { icc: Uint8Array; means: Means }; /** It is for HDR screens, and this browser draws it far too dark, or gray: it was opened here. */ dark?: true }
/** What cannot be done, said to the person who asked. */
export class Refused extends Error { name = 'Refused'; }

/** What a file is by its first bytes: names lie. */
export function kindOf(b: Uint8Array): string {
  const s = String.fromCharCode(...b.subarray(0, 16));
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (s.startsWith('\x89PNG')) return 'png';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'webp';
  if (s.startsWith('GIF8')) return 'gif';
  if (/^ftyp(avif|avis)/.test(s.slice(4))) return 'avif';
  if (/^ftyp(he[iv][cxms]|mif1|msf1)/.test(s.slice(4))) return 'heic';
  return s.startsWith('BM') ? 'bmp' : '';
}

/* ---------- what the browser draws ---------- */

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const inkOf = (c: Canvas) => c.getContext('2d', { willReadFrequently: true }) as Ctx | null;
/** The pixels of some rows. Where the browser changes them a little, it does so with how solid they are too: a whole picture would then be one that can be seen through. */
function rowsOf(g: Ctx, width: number, y: number, rows: number): Uint8ClampedArray {
  const { data } = g.getImageData(0, y, width, rows);
  if (reads() === 'nearly') for (let i = 3; i < data.length; i += 4) if (data[i] >= 250) data[i] = 255;
  return data;
}
function drawn(picture: ImageBitmap, width: number, height: number, ground?: string): { c: Canvas; g: Ctx } {
  mustRead();
  const c = newCanvas(width, height), g = inkOf(c);
  // An iPhone has no canvas of more than about 16 million pixels: it stays empty, without a word.
  if (g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); }
  if (!g || !g.getImageData(0, 0, 1, 1).data[3]) throw new Refused('This picture is too large for this browser. Pick a longest side of 4096 px or less.');
  g.clearRect(0, 0, 1, 1);
  if (ground) { g.fillStyle = ground; g.fillRect(0, 0, width, height); }
  drawPicture(g, picture, 0, 0, width, height);
  return { c, g };
}
/** At quality 1 nothing is lost: that one begins with other letters. */
const nothingLost = (webp: Uint8Array) => webp[15] === 76;
async function webp(c: Canvas, quality: number): Promise<Uint8Array | null> {
  const file = 'convertToBlob' in c ? await c.convertToBlob({ type: MIME.webp, quality }) : await new Promise<Blob | null>((done) => c.toBlob(done, MIME.webp, quality));
  // Safari hands back a PNG without a word.
  return file?.type === MIME.webp ? cleanWebp(new Uint8Array(await file.arrayBuffer()), true) : null;
}
/** Whether something is half see-through. The browser holds its colors times how much there is to see of them: they come back rounded. */
function half({ width, height }: Canvas, g: Ctx): boolean {
  for (let y = 0; y < height; y += 256) { const data = rowsOf(g, width, y, Math.min(256, height - y)); for (let i = 3; i < data.length; i += 4) if (data[i] > 0 && data[i] < 255) return true; }
  return false;
}
/** What can be seen through is looked at on gray. */
const onGray = (g: Ctx, width: number): Strip => (y, rows) => { const data = rowsOf(g, width, y, rows); for (let i = 0; i < data.length; i += 4) if (data[i + 3] < 255) for (let c = 0; c < 3; c++) data[i + c] = 128 + ((data[i + c] - 128) * data[i + 3]) / 255; return data; };
const wavesAt = (g: Ctx, width: number, height: number): Waves[] => wavesOf(width, height, false, onGray(g, width));

/** Pieces of a large picture side by side, 7 by 7: what is true for them is true for the whole. */
const TILE = 128, ACROSS = 7;
function pieces(c: Canvas, off: number): Canvas | null {
  const w = Math.floor((c.width - off) / TILE), h = Math.floor((c.height - off) / TILE), all = ACROSS * ACROSS;
  if (w * h < all * 2) return null;
  const out = newCanvas(TILE * ACROSS, TILE * ACROSS), g = inkOf(out)!;
  for (let i = 0; i < all; i++) { const at = Math.floor((i * w * h) / all); g.drawImage(c, (at % w) * TILE + off, Math.floor(at / w) * TILE + off, TILE, TILE, (i % ACROSS) * TILE, Math.floor(i / ACROSS) * TILE, TILE, TILE); }
  return out;
}
/** The middle of each piece. Where two of them meet is an edge that the picture does not have, and it looks bad for no reason. */
function middles(c: Canvas | ImageBitmap) {
  const inner = TILE - 32, side = inner * ACROSS, g = inkOf(newCanvas(side, side))!;
  for (let i = 0; i < ACROSS * ACROSS; i++) { const x = i % ACROSS, y = Math.floor(i / ACROSS); g.drawImage(c, x * TILE + 16, y * TILE + 16, inner, inner, x * inner, y * inner, inner, inner); }
  return seenOf(wavesAt(g, side, side));
}
/** All of a picture but its first few rows and columns. */
function moved(c: Canvas, off: number): { c: Canvas; g: Ctx } {
  const out = newCanvas(c.width - off, c.height - off), g = inkOf(out)!;
  g.drawImage(c, -off, -off);
  return { c: out, g };
}
/** A picture written as a WebP of each quality, or pieces of it if it is large: the files, how much alike they look, and about how many bytes the whole comes to. `off`: from which row and column on. */
function tried(all: { c: Canvas; g: Ctx }, off = 0) {
  const some = pieces(all.c, off), one = off && !some ? moved(all.c, off) : all, c = some ?? one.c, { width, height } = c;
  const before = some ? middles(some) : seenOf(wavesAt(one.g, width, height)), files = new Map<number, Promise<Uint8Array | null>>();
  const file = (q: number) => { let f = files.get(q); if (!f) { f = webp(c, q / 100); files.set(q, f); } return f; };
  return {
    file,
    look: async (q: number, lost = 0) => {
      const back = await createImageBitmap(new Blob([(await file(q)) as Uint8Array<ArrayBuffer>], { type: MIME.webp }));
      try { return alike(before, some ? middles(back) : seenOf(wavesAt(drawn(back, width, height).g, width, height)), lost); } finally { back.close(); }
    },
    size: async (q: number) => ((await file(q))!.length * all.c.width * all.c.height) / (width * height),
  };
}
/**
 * What a WebP of each quality comes to. `steps` are those of a picture that is a WebP already (webp-read.ts): it has lost something, and would lose more each
 * time it comes here. How much that was shows when it is written in the same steps once more, from its third row and column on: nothing falls into the blocks it
 * has. What it loses now is added to that.
 */
async function webpTries(all: { c: Canvas; g: Ctx }, steps: number | null) {
  // The colors of a WebP are always half as sharp as light: of one that was a WebP nothing more is lost by that.
  const now = tried(all), lost = lostIn(all.c.width, all.c.height, onGray(all.g, all.c.width), !!steps);
  let had = 0;
  if (steps && Math.min(all.c.width, all.c.height) > 32) {
    const again = tried(all, 2);
    let low = 1, high = 98;
    while (low < high) { const q = (low + high) >> 1; if ((stepsOf((await again.file(q))!) ?? 0) > steps) low = q + 1; else high = q; }
    had = lossAt(await again.look(low, lost));
  }
  return {
    /** Without `whole`, not more of what its colors lose is counted than a better quality can make up for. */
    look: async (q: number, whole = true) => lookAt(had + lossAt(await now.look(q, steps ? 0 : whole ? lost : Math.min(lost, SEEN)))),
    size: now.size,
  };
}

/* ---------- one picture ---------- */

/** The quality of a JPG that nothing should be lost in: a little always is. */
const TOP = 95;
/** What loses something has to be at least this much smaller than what loses nothing. */
const WORTH = 0.95;
/** How bad a picture may look before it is made smaller instead, to fit in so many bytes; and how well it then has to look. */
const WORST = 57, WELL = 64;
/** Beyond this nobody sees more, however many bytes there still are. */
const ENOUGH = 90;

/** The picture as it is, to the last bit, and beside it only what is to stay. A JPG has to be written anew for that. */
function tidied(file: Uint8Array<ArrayBuffer>, keep: Keep, turn: number): Uint8Array<ArrayBuffer> {
  if (keep === true) return file;
  const from = kindOf(file), notes = keptOf(file, keep, from);
  return (from === 'png' ? cleanPng(file, turn, notes.exif) : from === 'webp' ? withNotes(cleanWebp(file), notes) : from === 'avif' ? cleanAvif(file, turn, notes.exif) : file) as Uint8Array<ArrayBuffer>;
}

/** What moves goes on moving, unless somebody asks for a kind of file that cannot. */
const stands = (from: string, as: Wish['as']) => as === 'jpg' || (as === 'png' && from !== 'png');

/** `picture` is asked for only when the file cannot be worked on as it is. It is the same one each time, and closed by whoever hands it out. */
export async function press(file: Uint8Array<ArrayBuffer>, wish: Wish, picture: () => Promise<Opened>, about: About = aboutOf(file)): Promise<Pressed> {
  if (wish.as === 'best') return bestOfAll(file, wish, picture, about);
  const from = kindOf(file), to: Format = wish.as ?? (from === 'jpg' || from === 'heic' ? 'jpg' : from === 'webp' ? 'webp' : 'png'), exact = wish.look >= 100 && !wish.most;
  const kept = keptOf(file, wish.keep, to), everything = wish.keep === true, tidy = () => tidied(file, wish.keep, about.turn);
  const mime = MIME[from as Format] ?? `image/${from}`;
  type Size = { width: number; height: number };
  const as = (data: Uint8Array, { width, height }: Size, look: number): Pressed => ({ data: data as Uint8Array<ArrayBuffer>, mime: MIME[to], width, height, look });
  /** The file as it was, unless it said something that has to go. */
  const leave = (left: Pressed['left'], { width, height }: Size): Pressed => ({ data: tidy(), mime, width, height, look: 100, left });
  const small = (size: Size) => !wish.side || Math.max(size.width, size.height) <= wish.side;

  if (breaksOff(file)) throw new Refused('This file is damaged: its end is missing.');
  if (about.moves && !stands(from, wish.as)) return leave('moves', (await picture()).bitmap);
  if (from === 'avif' && !wish.as) {
    // No browser writes AVIF. One that cannot stay as it is becomes whatever is smaller: mostly a JPG for a photo, and a PNG for what is drawn.
    const { bitmap } = await picture(), fits = !wish.most || tidy().length <= wish.most;
    return fits && small(bitmap) ? leave(wish.most ? 'small' : 'kind', bitmap) : bestOfAll(file, wish, picture, about, ['jpg', 'png']);
  }
  let k = 1;
  if (from === 'jpg' && to === 'jpg') {
    // Its numbers are written anew, without ever becoming pixels: nothing is lost but what is left out.
    const j = readJpeg(file);
    if (j && small(j)) {
      const segments = everything ? j.segments : cleanSegments(j.segments, about.turn, kept.exif), size = about.turn > 4 ? { width: j.height, height: j.width } : j, all: Whole = { width: j.width, height: j.height, segments, ...(exact ? { waves: [], lost: 0 } : softer(j.width, j.height, wavesIn(j.parts))) };
      const quality = exact || wish.most ? null : qualityLeft(j.parts, all, wish.look), lossy = quality && as(jpegAt(all, quality), size, wish.look);
      if (lossy && lossy.data.length < file.length * 0.8) return lossy;
      // Nothing is ever written in half as many bytes without losing any of it.
      if (!wish.most || wish.most > file.length / 2) {
        const whole = as(writeJpeg({ ...j, segments }), size, 100);
        if (lossy && lossy.data.length < whole.data.length * WORTH) return lossy;
        if (!wish.most || whole.data.length <= wish.most) return whole.data.length >= file.length && (everything || (saysOnly(file, kept) && about.facts.every((f) => meantToStay(wish.keep, f)))) ? leave('small', size) : whole;
      }
      const fits = jpegWithin(all, wish.most, WORST);
      if (fits) return as(fits.data, size, fits.look);
      k = Math.sqrt(wish.most / sizeAt(all.waves, qualityFor(all, WELL)));
    }
  }
  if (from === 'png' && to === 'png') {
    const p = await readPng(file);
    if (p && small(p)) {
      // Whether it is turned depends on the browser.
      const size = about.turn > 4 ? (await picture()).bitmap : p;
      if (exact && p.deep) return leave('deep', size);
      const made = await pngOf(p, everything ? p.chunks : besidePng(p.chunks, about.turn, kept.exif), wish, WORST);
      if ('data' in made) return { ...(made.look === 100 && made.data.length >= file.length ? leave('small', size) : as(made.data, size, made.look)), photo: made.photo };
      k = Math.sqrt(wish.most! / made.size);
    }
  }
  const { bitmap: p, wide, dark } = await picture(), whole = { width: p.width, height: p.height }, wished = Math.min(1, (wish.side ?? Infinity) / Math.max(p.width, p.height));
  if (from === to && small(whole) && wish.most && tidy().length <= wish.most) return leave('small', whole);
  k = Math.min(k, wished);
  // What goes along takes some of the room.
  const notes: Notes = { ...kept, exif: kept.exif && upright(kept.exif), icc: wide?.icc }, left = (most?: number) => most && Math.max(1, most - roomFor(notes)), asked = { ...wish, most: left(wish.most), beat: left(wish.beat) }, ground = wide ? wide.means.numbers(wish.ground) : wish.ground;
  /** The most pixels that fit, and the fewest that do not. */
  let fits: Pressed | null = null, over = Infinity;
  const steps = to === 'webp' && from === 'webp' ? stepsOf(file) : null;
  for (let turn = 0; turn < 8; turn++) {
    const size = { width: Math.max(1, Math.round(p.width * k)), height: Math.max(1, Math.round(p.height * k)) }, shrunk = k < wished, on = drawn(p, size.width, size.height, to === 'jpg' ? ground : undefined);
    let made = await pixelsAs(to, on, asked, shrunk ? WELL : WORST, k === 1 ? steps : null);
    const long = made && 'data' in made ? made.data.length : 0;
    if (made && 'data' in made) made.data = withNotes(made.data, notes);
    if (!made) { if (from === 'webp' && k === 1 && !wish.most) return leave('kind', whole); throw new Refused('This browser cannot write WebP. Pick JPG or PNG instead.'); }
    if (!wish.most && (from === to || (from === 'gif' && !wish.as)) && 'data' in made && made.data.length >= tidy().length * (steps ? WORTH : 1)) {
      // No smaller than it was: then rather the file itself, or, with fewer pixels, one that is pressed further.
      if (k === 1) return leave('small', whole);
      const less = await pixelsAs(to, on, { ...wish, most: left(tidy().length * 0.95) }, WORST);
      if (less && 'data' in less) made = { ...less, data: withNotes(less.data, notes) };
    }
    if ('data' in made) {
      const room = asked.most ? asked.most / long : 1, next = Math.min(k * Math.sqrt(room * 0.95), over * 0.97, wished);
      fits = { ...as(made.data, size, made.look), photo: made.photo, ...(dark && { dark }), ...(about.moves && { first: true }), ...(shrunk && { shrunk }), ...(to === 'jpg' && from !== 'jpg' && from !== 'heic' && !wish.most && isDrawn(on.c, on.g) && { drawn: true }), ...(made.look >= 100 && (k < 1 ? { but: 'sized' } : reads() === 'nearly' ? { but: 'near' } : half(on.c, on.g) && { but: 'round' })) };
      if (!shrunk || next < k * 1.06 || turn > 5) break;
      k = next;
    } else {
      if (to === 'png' && wish.beat) break;
      over = k;
      const next = k * Math.min(0.92, Math.sqrt(asked.most! / made.size) * 0.98);
      if (fits && next <= fits.width / p.width) break;
      k = next;
    }
  }
  if (!fits) throw new Refused('This picture does not fit in so few bytes.');
  return fits;
}

/** The file that was asked for, or one for each width, from the narrowest on. */
export async function pressAll(file: Uint8Array<ArrayBuffer>, { widths, ...wish }: Wish, picture: () => Promise<Opened>, about: About = aboutOf(file)): Promise<Told[]> {
  /** Looked up in the new file itself: what is said about it is what others will read. */
  const told = (made: Pressed): Told => ({ ...made, still: aboutOf(made.data).facts });
  if (!widths?.length || (about.moves && !stands(kindOf(file), wish.as))) return [told(await press(file, wish, picture, about))];
  const { width, height } = (await picture()).bitmap, all: Pressed[] = [];
  let { as } = wish;
  // The widest comes first, and says what kind of file they all are. A picture with too few pixels is not blown up.
  for (const w of [...new Set(widths.map((v) => Math.min(v, width)))].sort((a, b) => b - a)) {
    const made = await press(file, { ...wish, as, side: w < width ? w * Math.max(1, height / width) : undefined }, picture, about);
    as = (Object.keys(MIME) as Format[]).find((f) => MIME[f] === made.mime) ?? as;
    // To fit in few bytes, two of them can come out alike.
    if (!all.length || made.width < all[0].width) all.unshift(made);
  }
  // One that no browser writes stays as it is only when it is alone: beside others it is of their kind.
  const widest = all[all.length - 1];
  if (all.length > 1 && widest.mime !== all[0].mime) all[all.length - 1] = await press(file, { ...wish, as }, picture, about);
  return all.map(told);
}

/** Each kind of file is tried. The smallest wins; of those that are to fit in so many bytes, the one that shows the most. */
async function bestOfAll(file: Uint8Array<ArrayBuffer>, wish: Wish, picture: () => Promise<Opened>, about: About, kinds?: Format[]): Promise<Pressed> {
  const from = kindOf(file);
  let best: Pressed | null = null, why: Refused | null = null;
  for (const as of kinds ?? (from === 'jpg' || from === 'heic' ? ['jpg', 'webp'] as const : ['webp', 'jpg', 'png'] as const)) {
    // A JPG has a color where others can be seen through, and always loses something.
    if (as === 'jpg' && as !== from && from !== 'heic' && (wish.look >= 100 && !wish.most || seeThrough((await picture()).bitmap))) continue;
    try {
      const made = await press(file, { ...wish, as, beat: best?.data.length }, picture, about);
      if (made.left === 'moves') return made;
      // How much of the picture there is: beyond a point nobody sees more, and there the smaller file is worth more.
      const shows = (p: Pressed) => (wish.most ? p.width * p.height * (Math.min(p.look, ENOUGH - 5) - 30) : 1);
      const more = best ? shows(made) / shows(best) : Infinity;
      // Colors in fine lines are more than some kinds can keep.
      const bad = (p: Pressed) => !wish.most && p.look < wish.look - 3;
      if (!best || (bad(best) === bad(made) ? more > 1.05 || (more > 0.95 && made.data.length < best.data.length) : bad(best))) best = { ...made, photo: undefined, drawn: undefined };
    } catch (e) { if (!(e instanceof Refused)) throw e; why ??= e; }
  }
  if (!best) throw why;
  // What browsers show and do not write can be smaller than all of these.
  const { width, height } = (await picture()).bitmap;
  if ((from === 'avif' || from === 'gif') && file.length <= best.data.length && Math.max(width, height) <= (wish.side ?? Infinity)) return { data: tidied(file, wish.keep, about.turn), mime: `image/${from}`, width, height, look: 100, left: 'small' };
  return best;
}
/** Looked at small: one pixel here is several there, and lets as much through as they do together. */
function seeThrough(p: ImageBitmap): boolean {
  const k = Math.min(1, 512 / Math.max(p.width, p.height)), w = Math.max(1, Math.round(p.width * k)), h = Math.max(1, Math.round(p.height * k)), { data } = drawn(p, w, h).g.getImageData(0, 0, w, h);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

interface Made { data: Uint8Array; look: number; photo?: number }
/** Pixels as a file of a kind, or how large it would be when it does not fit without looking worse than `worst`. Null when the browser cannot write it. */
async function pixelsAs(to: Format, { c, g }: { c: Canvas; g: Ctx }, wish: Wish, worst: number, steps: number | null = null): Promise<Made | { size: number } | null> {
  const { width, height } = c;
  if (to === 'png') return pngOf({ width, height, data: rowsOf(g, width, 0, height) }, [], wish, worst);
  if (to === 'jpg') {
    const all = wholeOf(width, height, (y, rows) => rowsOf(g, width, y, rows), wish.look >= 100 && !wish.most);
    if (!wish.most) return { data: jpegAt(all, wish.look >= 100 ? TOP : qualityFor(all, wish.look)), look: Math.min(wish.look, TOP) };
    const best = qualityFor(all, ENOUGH), enough = sizeAt(all.waves, best) < wish.most && jpegAt(all, best);
    return enough && enough.length <= wish.most ? { data: enough, look: ENOUGH } : jpegWithin(all, wish.most, worst) ?? { size: sizeAt(all.waves, qualityFor(all, worst)) };
  }
  const whole = async (): Promise<Made | null> => { const data = await webp(c, 1); return data && { data, look: nothingLost(data) ? 100 : 97 }; };
  if (!wish.most && wish.look >= 100) return whole();
  const dot = newCanvas(1, 1);
  if (!inkOf(dot) || !(await webp(dot, 0.5))) return null;
  const { look, size } = await webpTries({ c, g }, steps), at = async (q: number) => (await webp(c, q / 100))!, { most } = wish;
  let low = 30, high = 98;
  while (low < high) { const q = (low + high) >> 1; if ((await look(q, false)) < (most ? ENOUGH : wish.look)) low = q + 1; else high = q; }
  if (!most) {
    // Drawings are often as small with nothing lost. And fine lines in strong colors cannot be kept in any other way.
    const like = await look(low);
    return ((await size(100)) <= (await size(low)) * (like < wish.look - 3 ? 1.4 : 1.05) && (await whole())) || { data: await at(low), look: like };
  }
  // Not more than nobody sees. Where that is too much, by how large it is: the pieces say about how large, and the whole says how far off they are.
  let rate = 1, top = low, best: Made | null = null;
  for (let turn = 0; turn < 4 && top >= 30; turn++) {
    low = 29; high = top;
    while (low < high) { const q = (low + high + 1) >> 1; if ((await size(q)) * rate <= most) low = q; else high = q - 1; }
    if (low < 30 || (await look(low, false)) < worst) break;
    const data = await at(low);
    rate = (data.length / (await size(low))) * 1.002;
    if (data.length <= most) { best = { data, look: await look(low) }; break; }
    top = low - 1;
  }
  if (best) { const all = (await size(100)) <= best.data.length * 1.2 && (await whole()); return all && all.data.length <= Math.min(best.data.length * 1.1, most) ? all : best; }
  low = 30; high = 98;
  while (low < high) { const q = (low + high) >> 1; if ((await look(q, false)) < worst) low = q + 1; else high = q; }
  return { size: Math.max((await size(low)) * rate, most * 1.05) };
}

/** A PNG of these pixels, or how large it would be when it does not fit. */
async function pngOf(p: Pixels, keep: Parameters<typeof writePng>[1], { look, most, beat }: Wish, worst: number): Promise<Made | { size: number }> {
  const exact = async () => ({ data: await writePng(tight(p), keep, look < 100 || !!most), look: 100 });
  // Writing one with nothing lost takes long: only when what the browser packs in a moment says that it can fit.
  const hopeless = async (bytes: number) => (await bestOf(tight(p))).size * 0.75 > bytes;
  const never = () => { throw new Refused('As a PNG it is larger.'); };
  let made: Made;
  if (look >= 100 && !most) { if (beat && await hopeless(beat)) never(); made = await exact(); } else {
    const few = await fewColors(p, most ? worst : look, most), lossy = few && few.look < 100 ? { data: await writePng(few.rows, keep), look: few.look } : null;
    if (!lossy && beat && await hopeless(beat)) never();
    // Small pictures are often as small with nothing lost.
    const whole = lossy && (most ? !await hopeless(most) : p.width * p.height < 3e5) && (await exact());
    if (!lossy && most && await hopeless(most)) return { size: (await bestOf(tight(p))).size * 0.8 };
    made = !lossy ? await exact() : whole && (most ? whole.data.length <= most : lossy.data.length > whole.data.length * WORTH) ? whole : lossy;
    if (most && made.data.length > most) return { size: made.data.length };
  }
  // A photo as a PNG is large with nothing lost, and to fit in few bytes it becomes tiny.
  if (made.look === 100 ? made.data.length > 1e5 : worst === WELL) { const photo = photoSize(p, 80); if (photo && photo < made.data.length * (made.look === 100 ? 0.5 : 0.8)) made.photo = photo; }
  return made;
}
/** Whether this is a drawing or a screenshot: most of its pixels are like the one beside them. In a photo hardly any is. */
function isDrawn({ width, height }: Canvas, g: Ctx): boolean {
  let like = 0, all = 0;
  for (let y = 0; y < height; y += 5) { const { data } = g.getImageData(0, y, width, 1); for (let i = 4; i < data.length; i += 4) { all++; if (data[i] === data[i - 4] && data[i + 1] === data[i - 3] && data[i + 2] === data[i - 2]) like++; } }
  return like > all / 2;
}
/** How large a photo would be as a JPG. Nothing for pictures that can be seen through. */
function photoSize({ width, height, data }: Pixels, look: number): number | undefined {
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return undefined;
  const all = wholeOf(width, height, (y, rows) => data.subarray(y * width * 4, (y + rows) * width * 4));
  return sizeAt(all.waves, qualityFor(all, look));
}
