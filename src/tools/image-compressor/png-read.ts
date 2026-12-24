// Reads a PNG to the last bit. A canvas would not do: it rounds what can be seen through, and turns colors into its own when the file says
// how they are meant.

/** Red, green, blue and how much of it is there, a byte each. */
export interface Pixels { width: number; height: number; data: Uint8Array | Uint8ClampedArray; /** Its file had a list of colors: at most 256. */ listed?: boolean }
export interface Chunk { type: string; data: Uint8Array }
export interface Png extends Pixels {
  /** Sixteen bits for each color, and the lower eight say something. They are lost here. */
  deep: boolean;
  /** Everything beside the picture itself. */
  chunks: Chunk[];
}

export async function unpacked(b: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([b as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
}
/** The pieces of a PNG, or null when it is none. */
export function chunksOf(b: Uint8Array): Chunk[] | null {
  if (![137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => b[i] === v)) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out: Chunk[] = [];
  for (let at = 8; at + 12 <= b.length;) {
    const long = v.getUint32(at), type = String.fromCharCode(...b.subarray(at + 4, at + 8));
    if (at + 12 + long > b.length) break;
    out.push({ type, data: b.subarray(at + 8, at + 8 + long) });
    at += 12 + long;
    if (type === 'IEND') break;
  }
  return out;
}
/** Where the rows of a picture that comes in seven turns begin, and how far apart they are. */
const TURNS = [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]];

/** The pixels of a PNG, or null when the file is not whole. */
export async function readPng(b: Uint8Array): Promise<Png | null> {
  const all = chunksOf(b), head = all?.[0];
  if (!all || head?.type !== 'IHDR' || head.data.length < 13) return null;
  const v = new DataView(head.data.buffer, head.data.byteOffset), width = v.getUint32(0), height = v.getUint32(4), depth = head.data[8], kind = head.data[9], turns = head.data[12] ? TURNS : [[0, 0, 1, 1]];
  const each = [1, 0, 3, 1, 2, 0, 4][kind], packed = all.filter((c) => c.type === 'IDAT'), colors = all.find((c) => c.type === 'PLTE')?.data, clear = all.find((c) => c.type === 'tRNS')?.data;
  if (!each || !width || !height || width * height > 2 ** 28 || !packed.length || ![1, 2, 4, 8, 16].includes(depth) || (kind === 3 && !colors)) return null;
  const joined = new Uint8Array(packed.reduce((n, c) => n + c.data.length, 0));
  packed.reduce((at, c) => { joined.set(c.data, at); return at + c.data.length; }, 0);
  let raw: Uint8Array;
  try { raw = await unpacked(joined); } catch { return null; }
  const data = new Uint8Array(width * height * 4), step = Math.max(1, (each * depth) >> 3), most = 2 ** depth - 1;
  // One color can be the one to see through, said as the numbers in the file.
  const none = clear && kind < 3 ? Array.from({ length: each }, (_, i) => (clear[i * 2] << 8) | clear[i * 2 + 1]) : null;
  let at = 0, deep = false;
  for (const [x0, y0, dx, dy] of turns) {
    const w = Math.ceil((width - x0) / dx), h = Math.ceil((height - y0) / dy), long = Math.ceil((w * each * depth) / 8);
    if (w < 1 || h < 1) continue;
    if (at + (long + 1) * h > raw.length) return null;
    for (let y = 0; y < h; y++, at += long) {
      // Each row says how it was written: as the difference to its neighbors, mostly.
      const way = raw[at++], up = y ? at - long - 1 : -1;
      if (way === 1) for (let i = step; i < long; i++) raw[at + i] += raw[at + i - step];
      else if (way === 2) { if (y) for (let i = 0; i < long; i++) raw[at + i] += raw[up + i]; } else if (way === 3) for (let i = 0; i < long; i++) raw[at + i] += ((i >= step ? raw[at + i - step] : 0) + (y ? raw[up + i] : 0)) >> 1;
      else if (way === 4) for (let i = 0; i < long; i++) {
        const a = i >= step ? raw[at + i - step] : 0, b = y ? raw[up + i] : 0, c = y && i >= step ? raw[up + i - step] : 0, p = b - c, q = a - c, pa = p < 0 ? -p : p, pb = q < 0 ? -q : q, r = p + q, pc = r < 0 ? -r : r;
        raw[at + i] += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      for (let x = 0, o = ((y0 + y * dy) * width + x0) * 4; x < w; x++, o += dx * 4) {
        if (depth === 8 && kind > 3) { const i = at + x * each; if (kind === 6) { data[o] = raw[i]; data[o + 1] = raw[i + 1]; data[o + 2] = raw[i + 2]; data[o + 3] = raw[i + 3]; } else { data[o] = data[o + 1] = data[o + 2] = raw[i]; data[o + 3] = raw[i + 1]; } continue; }
        if (depth < 8) {
          const s = (raw[at + ((x * depth) >> 3)] >> (8 - depth - ((x * depth) & 7))) & most;
          if (kind === 3) { data[o] = colors![s * 3]; data[o + 1] = colors![s * 3 + 1]; data[o + 2] = colors![s * 3 + 2]; data[o + 3] = clear?.[s] ?? 255; } else { data[o] = data[o + 1] = data[o + 2] = (s * 255) / most; data[o + 3] = none && none[0] === s ? 0 : 255; }
          continue;
        }
        const size = depth >> 3, i = at + x * each * size;
        if (kind === 3) { const s = raw[i]; data[o] = colors![s * 3]; data[o + 1] = colors![s * 3 + 1]; data[o + 2] = colors![s * 3 + 2]; data[o + 3] = clear?.[s] ?? 255; continue; }
        if (size === 2 && !deep) for (let k = 0; k < each * 2; k += 2) if (raw[i + k] !== raw[i + k + 1]) deep = true;
        const gray = kind === 0 || kind === 4;
        data[o] = raw[i]; data[o + 1] = raw[gray ? i : i + size]; data[o + 2] = raw[gray ? i : i + 2 * size];
        data[o + 3] = kind > 3 ? raw[i + (each - 1) * size] : none && none.every((c, k) => c === (size === 2 ? (raw[i + k * 2] << 8) | raw[i + k * 2 + 1] : raw[i + k])) ? 0 : 255;
      }
    }
  }
  return { width, height, data, listed: kind === 3, deep, chunks: all.filter((c) => !['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'].includes(c.type)) };
}
