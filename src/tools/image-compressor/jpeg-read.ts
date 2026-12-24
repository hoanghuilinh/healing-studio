// Reads a JPG as far as the numbers in it: how strong each wave of each block is. No pixel is worked out, so writing
// them again loses nothing, and a photo of any size takes little room.

/** One color of a JPG: light, or one of the two that say how it is tinted. */
export interface Part {
  /** Which color the file calls it. */
  id: number;
  /** Blocks side by side and on top of each other in one unit of the file. */
  h: number; v: number;
  /** Blocks in a row, and rows, up to whole units. */
  wide: number; high: number;
  /** Those that show a piece of the picture. */
  own: [number, number];
  /** Sixty-four numbers for each block, in the order of the file. */
  q: Int16Array;
  /** What one step of each of them is worth. */
  steps: Uint16Array;
}
export interface Segment { id: number; data: Uint8Array }
export interface Jpeg { width: number; height: number; parts: Part[]; /** What the file says beside the picture. */ segments: Segment[]; /** Bytes after its end: a second picture, or a film. */ rest: number }

interface Codes { fast: Uint16Array; words: Uint8Array; top: Int32Array; from: Int32Array }
/** Codes of up to 9 bits are looked up at once, longer ones bit by bit. */
function codesOf(many: Uint8Array, words: Uint8Array): Codes {
  const fast = new Uint16Array(512), top = new Int32Array(18).fill(-1), from = new Int32Array(17);
  for (let l = 1, code = 0, k = 0; l <= 16; l++, code <<= 1) {
    from[l] = k - code;
    for (let i = 0; i < many[l - 1]; i++, k++, code++) if (l < 10) fast.fill((l << 8) | words[k], code << (9 - l), (code + 1) << (9 - l));
    top[l] = many[l - 1] ? code - 1 : -1;
  }
  return { fast, words, top, from };
}

/** The numbers in a JPG, or null when it is of a kind that hardly anybody writes (or none at all). */
export function readJpeg(b: Uint8Array): Jpeg | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const two = (at: number) => (b[at] << 8) | b[at + 1], steps: Uint16Array[] = [], codes: Codes[] = [], segments: Segment[] = [];
  let at = 2, frame: Jpeg | null = null, tables: number[] = [], passes = false, every = 0, seen = 0;
  for (;;) {
    while (at < b.length && b[at] !== 0xff) at++;
    while (b[at] === 0xff) at++;
    const id = b[at++];
    if (id === undefined) break;
    if (id === 0xd9) { if (!seen) return null; break; }
    if (id === 0 || id === 1 || (id >= 0xd0 && id <= 0xd8)) continue;
    const end = at + two(at);
    if (end > b.length || end < at + 2) break;
    if (id === 0xdb) {
      for (let p = at + 2; p < end;) { const t = b[p++], s = new Uint16Array(64); for (let k = 0; k < 64; k++) { s[k] = t >> 4 ? two(p) : b[p]; p += t >> 4 ? 2 : 1; } steps[t & 15] = s; }
    } else if (id === 0xc4) {
      for (let p = at + 2; p < end;) { const t = b[p++], many = b.subarray(p, p + 16), n = many.reduce((x, y) => x + y, 0); codes[t] = codesOf(many, b.subarray(p + 16, p + 16 + n)); p += 16 + n; }
    } else if (id === 0xdd) every = two(at + 2);
    else if (id >= 0xc0 && id <= 0xcf) {
      // The usual kinds: in one pass, or from coarse to fine. Eight bits for each color.
      if (id > 0xc2 || b[at + 2] !== 8 || frame) return null;
      passes = id === 0xc2;
      const height = two(at + 3), width = two(at + 5), n = b[at + 7];
      if (!width || !height || (n !== 1 && n !== 3)) return null;
      const said = Array.from({ length: n }, (_, i) => { const p = at + 8 + i * 3; return { id: b[p], h: b[p + 1] >> 4, v: b[p + 1] & 15, table: b[p + 2] }; });
      if (said.some((p) => !p.h || !p.v || p.h > 4 || p.v > 4)) return null;
      // A single color is one block after the other, whatever it says.
      if (n === 1) said[0].h = said[0].v = 1;
      const h = Math.max(...said.map((p) => p.h)), v = Math.max(...said.map((p) => p.v)), across = Math.ceil(width / (8 * h)), down = Math.ceil(height / (8 * v));
      if (across * down * said.reduce((s, p) => s + p.h * p.v, 0) > 3e6) return null;
      frame = { width, height, segments, rest: 0, parts: said.map((p) => ({ id: p.id, h: p.h, v: p.v, wide: across * p.h, high: down * p.v, own: [Math.ceil(Math.ceil(width * p.h / h) / 8), Math.ceil(Math.ceil(height * p.v / v) / 8)], q: new Int16Array(across * p.h * down * p.v * 64), steps: steps[p.table] ?? new Uint16Array(64) })) };
      tables = said.map((p) => p.table);
    } else if (id === 0xda) {
      if (!frame) return null;
      const n = b[at + 2], p = at + 3 + n * 2, scan = Array.from({ length: n }, (_, i) => { const part = frame!.parts.findIndex((q) => q.id === b[at + 3 + i * 2]), t = b[at + 4 + i * 2]; return { part, dc: codes[t >> 4], ac: codes[16 | (t & 15)] }; });
      if (scan.some((s) => s.part < 0)) return null;
      // Tables may come after the frame, but not after the first numbers that need them.
      for (const s of scan) { const t = steps[tables[s.part]]; if (!t) return null; frame.parts[s.part].steps = t; }
      const next = pass(b, end, scan.map((s) => ({ ...s, part: frame!.parts[s.part] })), passes ? { a: b[p], b: b[p + 1], high: b[p + 2] >> 4, low: b[p + 2] & 15 } : null, every);
      if (next < 0) return null;
      seen++; at = next;
      continue;
    } else if (id >= 0xe0 || id === 0xfe) segments.push({ id, data: b.subarray(at + 2, end) });
    at = end;
  }
  if (!frame || !seen) return null;
  frame.rest = Math.max(0, b.length - at);
  return frame;
}

/** One pass over the blocks: from where its bits begin to the marker after them, or -1 when they make no sense. */
function pass(b: Uint8Array, at: number, scan: { part: Part; dc?: Codes; ac?: Codes }[], some: { a: number; b: number; high: number; low: number } | null, every: number): number {
  let hold = 0, many = 0, off = false;
  const bit = (): number => {
    if (!many) {
      const x = b[at];
      // The file ends in the middle, or a marker stands where bits should be.
      if (x === undefined || (x === 0xff && b[at + 1])) { off = true; return 0; }
      at += x === 0xff ? 2 : 1; hold = x; many = 8;
    }
    return (hold >> --many) & 1;
  };
  const bits = (n: number): number => { let v = 0; while (n--) v = (v << 1) | bit(); return v; };
  const word = (c: Codes): number => {
    while (many < 9 && at < b.length && b[at] !== 0xff) { hold = ((hold & ((1 << many) - 1)) << 8) | b[at++]; many += 8; }
    if (many >= 9) { const f = c.fast[(hold >> (many - 9)) & 511]; if (f) { many -= f >> 8; return f & 255; } }
    for (let l = 1, code = 0; l <= 16; l++) { code = (code << 1) | bit(); if (c.top[l] >= 0 && code <= c.top[l] && code + c.from[l] >= 0) return c.words[code + c.from[l]]; }
    off = true;
    return 0;
  };
  /** A number of `n` bits, as the file writes it: those that begin with 0 are below zero. */
  const number = (n: number): number => { const v = bits(n); return v < 1 << (n - 1) ? v - (1 << n) + 1 : v; };
  const last = scan.map(() => 0);
  let empty = 0;
  const block = ({ part: { q }, dc, ac }: (typeof scan)[0], i: number, o: number) => {
    if (!some) {
      const s = word(dc!);
      q[o] = last[i] += s ? number(s) : 0;
      for (let k = 1; k < 64; k++) { const w = word(ac!), n = w & 15; if (!n) { if (w >> 4 < 15) break; k += 15; continue; } k += w >> 4; if (k > 63) { off = true; break; } q[o + k] = number(n); }
      return;
    }
    const { a, b: z, high, low } = some;
    if (!a) { if (high) q[o] |= bit() << low; else { const s = word(dc!); q[o] = (last[i] += s ? number(s) : 0) << low; } return; }
    if (!high) {
      if (empty) { empty--; return; }
      for (let k = a; k <= z; k++) { const w = word(ac!), r = w >> 4, n = w & 15; if (!n) { if (r < 15) { empty = (1 << r) + bits(r) - 1; break; } k += 15; continue; } k += r; if (k > 63) { off = true; break; } q[o + k] = number(n) * (1 << low); }
      return;
    }
    // Another bit for what is there already, and new ones that are just large enough now.
    const more = 1 << low, refine = (k: number) => { if (bit()) q[o + k] += q[o + k] < 0 ? -more : more; };
    let k = a;
    if (!empty) for (; k <= z; k++) {
      const w = word(ac!), n = w & 15; let r = w >> 4, v = 0;
      if (n) v = bit() ? more : -more; else if (r < 15) { empty = (1 << r) + bits(r); break; }
      for (; k <= z; k++) { if (q[o + k]) refine(k); else if (r-- <= 0) break; }
      if (v && k <= z) q[o + k] = v;
      if (off) break;
    }
    if (empty) { for (; k <= z; k++) if (q[o + k]) refine(k); empty--; }
  };
  if (some ? some.a > 63 || some.b > 63 || (some.a && scan.length > 1) || (some.a ? !scan[0].ac : !some.high && scan.some((s) => !s.dc)) : scan.some((s) => !s.dc || !s.ac)) return -1;
  const alone = scan.length === 1, first = scan[0].part, across = alone ? first.own[0] : first.wide / first.h, down = alone ? first.own[1] : first.high / first.v;
  for (let unit = 0, y = 0; y < down; y++) for (let x = 0; x < across; x++, unit++) {
    if (every && unit && unit % every === 0) {
      many = 0; empty = 0; last.fill(0);
      while (at < b.length - 1 && !(b[at] === 0xff && b[at + 1] >= 0xd0 && b[at + 1] <= 0xd7)) { if (b[at] === 0xff && b[at + 1] && b[at + 1] !== 0xff) return at; at++; }
      at += 2;
    }
    if (alone) block(scan[0], 0, (y * first.wide + x) * 64);
    else for (let i = 0; i < scan.length; i++) { const { h, v, wide } = scan[i].part; for (let j = 0; j < v; j++) for (let k = 0; k < h; k++) block(scan[i], i, ((y * v + j) * wide + x * h + k) * 64); }
    if (off) return -1;
  }
  // On to the next marker.
  while (at < b.length - 1 && !(b[at] === 0xff && b[at + 1] && b[at + 1] !== 0xff && !(b[at + 1] >= 0xd0 && b[at + 1] <= 0xd7))) at++;
  return at;
}
