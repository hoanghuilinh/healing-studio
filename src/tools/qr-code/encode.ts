// QR codes after the standard (ISO/IEC 18004), from words to squares. Pure arithmetic, no library.

/** How much of a code may be lost and still be read: about 7, 15, 25 and 30 in 100. */
export type Level = 'L' | 'M' | 'Q' | 'H';
export const LEVELS: Level[] = ['L', 'M', 'Q', 'H'];

export interface Code {
  /** Squares on a side: 21 for version 1, and 4 more for each one after it. */
  size: number;
  version: number;
  level: Level;
  mask: number;
  /** Row by row, 1 for a dark square. */
  dark: Uint8Array;
  /** The codeword a square is a part of. -1: a mark for the scanner, the same in every code of this version. */
  word: Int16Array;
  /** The block a codeword is a part of. Each block repairs itself. */
  block: Uint8Array;
  /** How many codewords of one block may be wrong. */
  repairs: number;
}

// For versions 1 to 40: how many codewords for repair a block has, and into how many blocks the words are cut.
export const REPAIR: Record<Level, number[]> = {
  L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
};
export const BLOCKS: Record<Level, number[]> = {
  L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
};
/** The smallest codes keep some of it to notice that a repair went wrong. */
export const KEPT: Record<string, number> = { L1: 3, M1: 2, Q1: 1, H1: 1, L2: 2, L3: 1 };

/* ---------- the squares that are the same in every code of a version ---------- */

const FREE = 0, LIGHT = 1, DARK = 2;
interface Frame { size: number; squares: Uint8Array; /** For data, in the order they are filled. */ free: Int32Array }
const frames: Frame[] = [];

/** Where the small marks lie that help a scanner with a bent code, along one side. */
export function marksOf(version: number): number[] {
  if (version === 1) return [];
  const many = Math.floor(version / 7) + 2, last = version * 4 + 10, step = version === 32 ? 26 : Math.ceil((last - 6) / (many - 1) / 2) * 2;
  return [6, ...Array.from({ length: many - 1 }, (_, i) => last - (many - 2 - i) * step)];
}

export function frameOf(version: number): Frame {
  if (frames[version]) return frames[version];
  const size = version * 4 + 17, squares = new Uint8Array(size * size), end = size - 1;
  const put = (x: number, y: number, dark: boolean) => { if (x >= 0 && y >= 0 && x < size && y < size) squares[y * size + x] = dark ? DARK : LIGHT; };
  /** A mark of rings around its middle. */
  const rings = (cx: number, cy: number, reach: number, light: number[]) => {
    for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) put(cx + x, cy + y, !light.includes(Math.max(Math.abs(x), Math.abs(y))));
  };
  for (let i = 0; i < size; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  const marks = marksOf(version), last = marks.length - 1;
  marks.forEach((x, i) => marks.forEach((y, j) => { if (!((i === 0 && (j === 0 || j === last)) || (i === last && j === 0))) rings(x, y, 2, [1]); }));
  for (const [x, y] of [[3, 3], [end - 3, 3], [3, end - 3]]) rings(x, y, 4, [2, 4]);
  // Room for what says the level and the mask, and from version 7 on the version. They are filled in later.
  for (let i = 0; i < 9; i++) for (const [x, y] of [[8, i], [i, 8], [end - Math.min(i, 7), 8], [8, end - Math.min(i, 7)]]) if (squares[y * size + x] === FREE) put(x, y, false);
  put(8, end - 7, true);
  if (version >= 7) {
    let rest = version;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i++) { const a = size - 11 + (i % 3), b = Math.floor(i / 3), on = ((bits >>> i) & 1) === 1; put(a, b, on); put(b, a, on); }
  }
  // Two columns at a time from the right, up and down in turn, past the dotted line.
  const free: number[] = [];
  for (let right = end, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let i = 0; i < size; i++) for (const x of [right, right - 1]) { const at = (up ? end - i : i) * size + x; if (squares[at] === FREE) free.push(at); }
  }
  return (frames[version] = { size, squares, free: Int32Array.from(free) });
}

/* ---------- words into bits ---------- */

const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const bytesOf = (c: string) => new TextEncoder().encode(c);
/** Numbers are packed three in 10 bits, capitals two in 11, the rest by the byte. `count`: bits for how many there are, in small, medium and large codes; `cost`: of one character, in sixths of a bit. */
const MODES = [
  { id: 1, count: [10, 12, 14], cost: (c: string) => (c >= '0' && c <= '9' ? 20 : Infinity) },
  { id: 2, count: [9, 11, 13], cost: (c: string) => (ALPHA.includes(c) ? 33 : Infinity) },
  { id: 4, count: [8, 16, 16], cost: (c: string) => { const n = c.codePointAt(0)!; return (n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4) * 48; } },
];
const whole = (sixths: number) => Math.ceil(sixths / 6) * 6;

interface Run { mode: number; text: string }
/** The words cut into runs so that they take the fewest bits. */
function runsOf(chars: string[], group: number): Run[] {
  const start = MODES.map((m) => (4 + m.count[group]) * 6);
  let costs = start.map((s, m) => (chars.length ? s + MODES[m].cost(chars[0]) : s));
  const before: number[][] = [];
  for (let i = 1; i < chars.length; i++) {
    const from: number[] = [];
    costs = MODES.map((mode, m) => {
      let least = costs[m], k = m;
      costs.forEach((c, other) => { if (other !== m && whole(c) + start[m] < least) { least = whole(c) + start[m]; k = other; } });
      from.push(k);
      return least + mode.cost(chars[i]);
    });
    before.push(from);
  }
  let mode = costs.indexOf(Math.min(...costs));
  const runs: Run[] = [];
  for (let i = chars.length - 1; i >= 0; i--) {
    if (runs[0]?.mode === mode) runs[0].text = chars[i] + runs[0].text; else runs.unshift({ mode, text: chars[i] });
    if (i > 0) mode = before[i - 1][mode];
  }
  return runs;
}

function bitsOf(runs: Run[], group: number): number[] {
  const bits: number[] = [], put = (value: number, many: number) => { for (let i = many - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  for (const { mode, text } of runs) {
    const { id, count } = MODES[mode], bytes = id === 4 ? bytesOf(text) : null;
    put(id, 4);
    put(bytes ? bytes.length : text.length, count[group]);
    if (bytes) bytes.forEach((b) => put(b, 8));
    else if (id === 1) for (let i = 0; i < text.length; i += 3) { const part = text.slice(i, i + 3); put(Number(part), part.length * 3 + 1); }
    else for (let i = 0; i < text.length; i += 2) { const a = ALPHA.indexOf(text[i]); if (i + 1 < text.length) put(a * 45 + ALPHA.indexOf(text[i + 1]), 11); else put(a, 6); }
  }
  return bits;
}

/* ---------- repair ---------- */

export const EXP = new Uint8Array(510), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++, x = (x << 1) ^ (x & 128 ? 0x11d : 0)) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; }
export const times = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** The codewords that are added to a block so that others can be lost (Reed and Solomon). */
function repairOf(data: Uint8Array, many: number): Uint8Array {
  let by = [1];
  for (let i = 0; i < many; i++) by = [...by, 0].map((v, k) => v ^ (k ? times(by[k - 1], EXP[i]) : 0));
  const rest = new Uint8Array(many);
  for (const d of data) {
    const lead = d ^ rest[0];
    rest.copyWithin(0, 1);
    rest[many - 1] = 0;
    for (let i = 0; i < many; i++) rest[i] ^= times(by[i + 1], lead);
  }
  return rest;
}

/* ---------- the mask ---------- */

export const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0, (_, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** How hard a pattern is to read, by the rules of the standard: long runs, solid squares, what looks like a corner mark, and too much of one color. */
function faultsOf(dark: Uint8Array, size: number): number {
  let faults = 0, many = 0;
  const line = (at: (i: number) => number) => {
    let run = 0, last = -1, bits = 0;
    for (let i = 0; i < size; i++) {
      const v = at(i);
      if (v === last) { run++; if (run === 5) faults += 3; else if (run > 5) faults++; } else { last = v; run = 1; }
      bits = ((bits << 1) | v) & 0x7ff;
      if (i >= 10 && (bits === 0x05d || bits === 0x5d0)) faults += 40;
    }
  };
  for (let i = 0; i < size; i++) {
    line((x) => dark[i * size + x]);
    line((y) => dark[y * size + i]);
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = y * size + x, v = dark[at];
    many += v;
    if (x && y && v === dark[at - 1] && v === dark[at - size] && v === dark[at - size - 1]) faults += 3;
  }
  return faults + Math.floor(Math.abs(many * 20 - size * size * 10) / (size * size)) * 10;
}

/* ---------- all of it ---------- */

const groupOf = (version: number) => (version < 10 ? 0 : version < 27 ? 1 : 2);
const wordsOf = (version: number, level: Level) => (frameOf(version).free.length >>> 3) - REPAIR[level][version - 1] * BLOCKS[level][version - 1];

/**
 * The smallest code that holds the text at the level asked for, or null when there is none. Where a higher
 * level fits into the same size, it is taken: it costs nothing. `mask`: for a test, else the best one is found.
 */
export function encode(text: string, least: Level, { raise = true, smallest = 1, mask }: { raise?: boolean; smallest?: number; mask?: number } = {}): Code | null {
  const chars = [...text];
  let version = smallest, bits: number[] = [], group = -1;
  for (; ; version++) {
    if (version > 40) return null;
    if (groupOf(version) !== group) { group = groupOf(version); bits = bitsOf(runsOf(chars, group), group); }
    if (bits.length <= wordsOf(version, least) * 8) break;
  }
  const level = raise ? LEVELS.findLast((l) => LEVELS.indexOf(l) >= LEVELS.indexOf(least) && bits.length <= wordsOf(version, l) * 8)! : least;

  const room = wordsOf(version, level), data = new Uint8Array(room);
  bits.forEach((b, i) => { data[i >>> 3] |= b << (7 - (i & 7)); });
  for (let i = Math.min(room, Math.ceil((bits.length + 4) / 8)), k = 0; i < room; i++, k++) data[i] = k % 2 ? 0x11 : 0xec;
  return codeOf(data, version, level, mask);
}

/** The squares for codewords as they are, before anything for repair is added to them. Without a `mask` the best one is found. */
export function codeOf(data: Uint8Array, version: number, level: Level, mask?: number): Code {
  const room = data.length;
  // Cut into blocks, the longer ones last, and dealt out in turn: a scratch hits a little of each.
  const blocks = BLOCKS[level][version - 1], many = REPAIR[level][version - 1], short = Math.floor(room / blocks), longer = room % blocks;
  const parts = Array.from({ length: blocks }, (_, i) => { const from = i * short + Math.max(0, i - (blocks - longer)); return data.subarray(from, from + short + (i >= blocks - longer ? 1 : 0)); });
  const repairs = parts.map((p) => repairOf(p, many)), words: number[] = [], block: number[] = [];
  const deal = (rows: Uint8Array[], length: number) => { for (let i = 0; i < length; i++) rows.forEach((r, b) => { if (i < r.length) { words.push(r[i]); block.push(b); } }); };
  deal(parts, short + 1);
  deal(repairs, many);

  const { size, squares, free } = frameOf(version), word = new Int16Array(size * size).fill(-1);
  const filled = Uint8Array.from(squares, (s) => (s === DARK ? 1 : 0));
  free.forEach((at, i) => { word[at] = Math.min(i >>> 3, words.length); if (i >>> 3 < words.length) filled[at] = (words[i >>> 3] >>> (7 - (i & 7))) & 1; else word[at] = -1; });

  const masked = (m: number) => {
    const dark = filled.slice(), put = (x: number, y: number, bit: number) => { dark[y * size + x] = bit; };
    free.forEach((at) => { if (MASKS[m](at % size, Math.floor(at / size))) dark[at] ^= 1; });
    const said = ({ L: 1, M: 0, Q: 3, H: 2 }[level] << 3) | m;
    let rest = said;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const info = ((said << 10) | rest) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const bit = (info >>> i) & 1;
      if (i < 6) put(8, i, bit); else if (i < 8) put(8, i + 1, bit); else if (i === 8) put(7, 8, bit); else put(14 - i, 8, bit);
      if (i < 8) put(size - 1 - i, 8, bit); else put(8, size - 15 + i, bit);
    }
    return dark;
  };
  let best = mask ?? 0, dark = masked(best);
  if (mask === undefined) {
    let fewest = faultsOf(dark, size);
    for (let m = 1; m < 8; m++) { const next = masked(m), faults = faultsOf(next, size); if (faults < fewest) { fewest = faults; best = m; dark = next; } }
  }
  return { size, version, level, mask: best, dark, word, block: Uint8Array.from(block), repairs: Math.floor((many - (KEPT[`${level}${version}`] ?? 0)) / 2) };
}
