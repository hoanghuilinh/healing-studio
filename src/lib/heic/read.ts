// What stands in a HEIC file, the photo of an iPhone: a box of boxes (HEIF, ISO/IEC 23008-12) around squares that were each coded like a frame of a film (HEVC).
// Here the boxes are read: which squares make up the picture, how it is to be turned and cut, and what its colors mean. The squares themselves are opened in open.ts.

/** One square, or the whole picture: bytes for a decoder that was set up with `setup`. */
export interface Coded { kind: 'hvc1' | 'av01'; setup: Uint8Array; width: number; height: number; data: Uint8Array<ArrayBuffer> }
export interface Layer { width: number; height: number; /** So many squares beside each other. */ columns: number; /** Row after row. */ tiles: Coded[]; /** Black is 0 and white the highest number, not 16 and 235. */ full: boolean; /** How light and color were taken apart: 1 as for HD, 6 as for JPG, 9 as for 4K. */ matrix: number }
/** What is done to a picture once it is put together: turned by quarters against the clock, mirrored, cut. */
export type Step = { turn: number } | { mirror: 'left' | 'top' } | { x: number; y: number; width: number; height: number };
export interface Heif extends Layer {
  /** In this order. */
  steps: Step[];
  /** What its colors are: a profile, or numbers for the well-known ones (1 is sRGB, 12 what an iPhone sees). */
  icc?: Uint8Array;
  primaries: number;
  transfer: number;
  /** Where these numbers stand in the file: two bytes for each. */
  numbers?: Uint8Array;
  /** How much there is to see of each pixel. */
  alpha?: Layer;
  /** The colors are held times how much there is to see of them. */
  times: boolean;
}
/** The file is damaged, or not what this reads. */
export class Unread extends Error { name = 'Unread'; }

class Reader {
  constructor(readonly bytes: Uint8Array, public at = 0, readonly end = bytes.length) {}
  number(size: number): number {
    if (this.at + size > this.end) throw new Unread('The file ends too soon');
    let n = 0;
    for (; size; size--) n = n * 256 + this.bytes[this.at++];
    return n;
  }
  word() { return String.fromCharCode(...[1, 1, 1, 1].map((n) => this.number(n))); }
  /** Version and flags. */
  head(): [version: number, flags: number] { return [this.number(1), this.number(3)]; }
  rest() { return this.bytes.subarray(this.at, this.end); }
  /** The boxes from here on, one after the other, each with a reader for what is in it. */
  *boxes(): Generator<[type: string, inside: Reader]> {
    while (this.at + 8 <= this.end) {
      const start = this.at, size = this.number(4), type = this.word(), long = size === 1 ? this.number(8) : size || this.end - start;
      if (long < 8 || start + long > this.end) throw new Unread('A box is larger than its place');
      yield [type, new Reader(this.bytes, this.at, start + long)];
      this.at = start + long;
    }
  }
}

/** Everything that is in the file, by its number: pictures, squares of them, and notes. */
function itemsIn(file: Uint8Array) {
  let meta: Reader | undefined;
  // Only up to there: some phones put things behind the last box that are none.
  for (const [type, b] of new Reader(file).boxes()) if (type === 'meta') { meta = b; break; }
  if (!meta) throw new Unread('There is no picture in it');
  meta.head();
  let primary = 0, inside = new Uint8Array(0) as Uint8Array;
  const kinds = new Map<number, string>(), places = new Map<number, { how: number; parts: [at: number, long: number][] }>(), has = new Map<number, number[]>(), props: [type: string, inside: Reader][] = [], ways: { type: string; from: number; to: number[] }[] = [];
  for (const [type, b] of meta.boxes()) {
    if (type === 'pitm') primary = b.number(b.head()[0] ? 4 : 2);
    else if (type === 'idat') inside = b.rest();
    else if (type === 'iinf') {
      b.number(b.head()[0] ? 4 : 2);
      for (const [, i] of b.boxes()) { const [v] = i.head(); if (v < 2) continue; const id = i.number(v > 2 ? 4 : 2), kind = (i.number(2), i.word()); kinds.set(id, kind === 'mime' ? new TextDecoder().decode(i.rest()).split('\0')[1] ?? '' : kind); }
    } else if (type === 'iref') {
      const size = b.head()[0] ? 4 : 2;
      for (const [t, r] of b.boxes()) ways.push({ type: t, from: r.number(size), to: Array.from({ length: r.number(2) }, () => r.number(size)) });
    } else if (type === 'iprp') {
      for (const [t, p] of b.boxes()) if (t === 'ipco') props.push(...p.boxes()); else if (t === 'ipma') {
        const [v, flags] = p.head();
        for (let n = p.number(4); n; n--) { const id = p.number(v ? 4 : 2); has.set(id, [...has.get(id) ?? [], ...Array.from({ length: p.number(1) }, () => (flags & 1 ? p.number(2) & 0x7fff : p.number(1) & 0x7f))]); }
      }
    } else if (type === 'iloc') {
      const [v] = b.head(), sizes = b.number(2), offset = sizes >> 12, length = (sizes >> 8) & 15, base = (sizes >> 4) & 15, index = v ? sizes & 15 : 0;
      for (let n = b.number(v > 1 ? 4 : 2); n; n--) {
        const id = b.number(v > 1 ? 4 : 2), how = v ? b.number(2) & 15 : 0, from = (b.number(2), b.number(base));
        places.set(id, { how, parts: Array.from({ length: Math.min(b.number(2), offset || length ? Infinity : 1) }, () => { b.number(index); return [from + b.number(offset), b.number(length)]; }) });
      }
    }
  }
  const propsOf = (id: number) => (has.get(id) ?? []).flatMap((i) => (props[i - 1] ? [{ type: props[i - 1][0], r: new Reader(props[i - 1][1].bytes, props[i - 1][1].at, props[i - 1][1].end) }] : [])), prop = (id: number, type: string) => propsOf(id).find((p) => p.type === type)?.r;
  /** Where it stands in the file: mostly in one piece. */
  const partsOf = (id: number) => {
    const { how, parts } = places.get(id) ?? { how: 9, parts: [] }, from = how ? inside : file;
    if (how > 1) throw new Unread('A part of the picture is somewhere else');
    return parts.map(([at, long]) => { if (at + long > from.length) throw new Unread('The file ends too soon'); return from.subarray(at, long ? at + long : undefined); });
  };
  const bytesOf = (id: number) => {
    const all = partsOf(id), out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
    all.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
    return out;
  };
  // Some files name no picture, or one that is not there.
  return { kinds, ways, propsOf, prop, partsOf, bytesOf, picture: kinds.has(primary) ? primary : [...kinds].find(([, kind]) => /^(grid|hvc1|av01)$/.test(kind))?.[0] ?? primary };
}

const XMP = 'application/rdf+xml';
/** What the file says beside its picture: the notes of a camera (EXIF, behind a few bytes that are none), and those of programs (XMP). Of a second picture it can have some, too. */
export function saidIn(file: Uint8Array): { exif?: Uint8Array; xmp?: Uint8Array } {
  const { kinds, ways, bytesOf, picture } = itemsIn(file), about = (id: number) => ways.find((w) => w.type === 'cdsc' && w.from === id)?.to ?? [picture];
  const said = (kind: string) => { const id = [...kinds].find(([id, k]) => k === kind && about(id).includes(picture))?.[0]; return id === undefined ? undefined : bytesOf(id); };
  return { exif: said('Exif'), xmp: said(XMP) };
}
/** The same notes, of all its pictures, where they stand in the file: what is written there is written into it. */
export function placesOfNotes(file: Uint8Array): { exif: Uint8Array[]; xmp: Uint8Array[] } {
  const { kinds, partsOf } = itemsIn(file), all = (kind: string) => [...kinds].filter(([, k]) => k === kind).flatMap(([id]) => partsOf(id));
  return { exif: all('Exif'), xmp: all(XMP) };
}

export function readHeif(file: Uint8Array): Heif {
  const { kinds, ways, propsOf, prop, bytesOf, picture } = itemsIn(file), madeOf = (id: number) => ways.find((w) => w.type === 'dimg' && w.from === id)?.to ?? [];
  const sizeOf = (id: number) => { const r = prop(id, 'ispe'); return r ? { width: (r.head(), r.number(4)), height: r.number(4) } : { width: 0, height: 0 }; };
  const coded = (id: number): Coded => {
    const kind = kinds.get(id) === 'av01' ? 'av01' : 'hvc1', setup = prop(id, kind === 'av01' ? 'av1C' : 'hvcC');
    if (!setup) throw new Unread(`It is a picture of another kind: ${kinds.get(id) ?? 'none'}`);
    return { kind, setup: setup.rest(), ...sizeOf(id), data: bytesOf(id) };
  };
  const layer = (id: number): Layer & Pick<Heif, 'icc' | 'primaries' | 'transfer' | 'numbers'> => {
    let size = sizeOf(id), columns = 1, ids = [id];
    if (kinds.get(id) === 'grid') {
      const g = new Reader(bytesOf(id)), four = (g.number(1), g.number(1) & 1), rows = g.number(1) + 1;
      columns = g.number(1) + 1;
      size = { width: g.number(four ? 4 : 2), height: g.number(four ? 4 : 2) };
      ids = madeOf(id).slice(0, rows * columns);
      if (ids.length < rows * columns) throw new Unread('A square of the picture is missing');
    }
    const tiles = ids.map(coded), [{ width, height }] = tiles;
    if (!width || !height) throw new Unread('It does not say how large it is');
    if (!size.width || !size.height) size = { width, height };
    if (columns * width < size.width || (tiles.length / columns) * height < size.height) throw new Unread('The squares do not fill the picture');
    // What the colors are is said of the whole, or of its squares, or among their bits.
    const colr = [id, ids[0]].flatMap(propsOf).filter((p) => p.type === 'colr').map(({ r }) => ({ is: r.word(), r })), numbers = colr.find((c) => c.is === 'nclx')?.r, where = numbers?.rest(), icc = colr.find((c) => c.is === 'prof' || c.is === 'rICC')?.r.rest();
    const said = numbers ? { primaries: numbers.number(2), transfer: numbers.number(2), matrix: numbers.number(2), full: numbers.number(1) > 127 } : tiles[0].kind === 'hvc1' ? coloursIn(tiles[0].setup) : { primaries: 2, transfer: 2, matrix: 2, full: true };
    return { ...size, columns, tiles, ...said, numbers: where, icc: icc?.length ? icc : undefined };
  };

  let id = picture;
  const steps: Step[] = [], turned = (id: number, from: { width: number; height: number }) => {
    let { width, height } = from;
    for (const { type, r } of propsOf(id)) {
      if (type === 'irot') { const turn = r.number(1) & 3; if (turn) steps.push({ turn }); if (turn & 1) [width, height] = [height, width]; }
      else if (type === 'imir') steps.push({ mirror: r.number(1) & 1 ? 'left' : 'top' });
      else if (type === 'clap') {
        const part = () => { const over = r.number(4) | 0, under = r.number(4) | 0; return over / under; }, w = Math.round(part()), h = Math.round(part()), x = Math.round((width - w) / 2 + part()), y = Math.round((height - h) / 2 + part());
        if (w > 0 && h > 0 && x >= 0 && y >= 0 && x + w <= width && y + h <= height) { steps.push({ x, y, width: w, height: h }); width = w; height = h; }
      }
    }
  };
  // A picture that is another one, turned.
  for (let i = 0; kinds.get(id) === 'iden' && i < 9; i++) { turned(id, sizeOf(id)); id = madeOf(id)[0]; }
  const whole = layer(id), see = ways.find((w) => w.type === 'auxl' && w.to.includes(id) && /alpha|auxid:1\b/.test(new TextDecoder().decode(prop(w.from, 'auxC')?.rest() ?? new Uint8Array(0))))?.from;
  turned(id, whole);
  return { ...whole, steps, alpha: see === undefined ? undefined : layer(see), times: ways.some((w) => w.type === 'prem' && w.from === id) };
}

/** What a square says about its colors itself, far behind everything else that a decoder has to know (H.265, 7.3.2.2 and E.2.1). */
export function coloursIn(setup: Uint8Array): { primaries: number; transfer: number; matrix: number; full: boolean } {
  const none = { primaries: 2, transfer: 2, matrix: 2, full: false }, sps = setsIn(setup).find((set) => (set[0] >> 1) === 33);
  if (!sps) return none;
  const b = sps.filter((v, i) => !(v === 3 && i > 1 && !sps[i - 1] && !sps[i - 2])); // the bytes that keep three zeros from looking like the start of something
  let at = 16;
  const bit = () => { if (at >= b.length * 8) throw new RangeError(); return (b[at >> 3] >> (7 - (at++ & 7))) & 1; };
  const bits = (n: number) => { let v = 0; for (; n; n--) v = v * 2 + bit(); return v; };
  const count = () => { let zeros = 0; while (!bit()) if (++zeros > 32) throw new RangeError(); return 2 ** zeros - 1 + bits(zeros); };
  const skip = (n: number) => { for (; n; n--) count(); };
  try {
    const layers = (bits(4), bits(3)), more = (bits(89), bits(8), Array.from({ length: layers }, () => [bit(), bit()]));
    if (layers) bits((8 - layers) * 2);
    for (const [profile, level] of more) bits(profile * 88 + level * 8);
    count();
    if (count() === 3) bit();
    skip(2);
    if (bit()) skip(4);
    skip(2);
    const order = count() + 4;
    skip((bit() ? layers + 1 : 1) * 3 + 6);
    if (bit() && bit()) for (let size = 0; size < 4; size++) for (let i = 0; i < 6; i += size === 3 ? 3 : 1) if (!bit()) count(); else skip((size > 1 ? 1 : 0) + Math.min(64, 16 << (size * 2)));
    bits(2);
    if (bit()) { bits(8); skip(2); bit(); }
    let before = 0;
    for (let i = 0, sets = count(); i < sets; i++) {
      if (i && bit()) { bit(); count(); let now = 0; for (let j = 0; j <= before; j++) if (bit() || bit()) now++; before = now; } else { const near = count() + count(); before = near; for (let j = 0; j < near; j++) { count(); bit(); } }
    }
    if (bit()) for (let n = count(); n; n--) bits(order + 1);
    bits(2);
    if (!bit()) return none;
    if (bit() && bits(8) === 255) bits(32);
    if (bit()) bit();
    if (!bit()) return none;
    const full = (bits(3), !!bit());
    return bit() ? { primaries: bits(8), transfer: bits(8), matrix: bits(8), full } : { ...none, full };
  } catch { return none; }
}
/** What a decoder has to know before the first square. */
function setsIn(setup: Uint8Array): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let at = 23, lists = setup[22]; lists && at + 3 <= setup.length; lists--) {
    let many = setup[at + 1] * 256 + setup[at + 2];
    for (at += 3; many && at + 2 <= setup.length; many--) { const long = setup[at] * 256 + setup[at + 1]; out.push(setup.subarray(at + 2, at + 2 + long)); at += 2 + long; }
  }
  return out;
}

/** What the decoder that opens it is called: "hvc1.3.E.L90.B0". */
export function codecOf({ kind, setup: s }: Pick<Coded, 'kind' | 'setup'>): string {
  if (kind === 'av01') return `av01.${s[1] >> 5}.${String(s[1] & 31).padStart(2, '0')}${s[2] >> 7 ? 'H' : 'M'}.${s[2] & 64 ? (s[2] & 32 ? 12 : 10) : '08'}`;
  let fits = 0;
  for (let i = 0; i < 32; i++) if (s[2 + (i >> 3)] & (128 >> (i & 7))) fits += 2 ** i;
  const more = [...s.subarray(6, 12)], hex = (n: number) => n.toString(16).toUpperCase();
  while (more.length && !more.at(-1)) more.pop();
  return [kind, `${['', 'A', 'B', 'C'][s[1] >> 6]}${s[1] & 31}`, hex(fits), `${s[1] & 32 ? 'H' : 'L'}${s[12]}`, ...more.map(hex)].join('.');
}
/** A photo is a film of one frame, and says so (profile 3). Whatever opens films opens it as well, but some of it has to be told that this is a film (profile 1). */
export function asFilm(setup: Uint8Array): Uint8Array | null {
  if ((setup[1] & 31) !== 3) return null;
  const out = Uint8Array.from(setup), film = (b: Uint8Array, at: number) => { b[at] = (b[at] & 0xe0) | 1; b[at + 1] |= 0x60; };
  film(out, 1);
  for (const set of setsIn(out)) { const kind = set[0] >> 1; if (kind === 32) film(set, 6); else if (kind === 33) film(set, 3); }
  return out;
}
