import type { Segment } from './jpeg-read';
import { joined, onlyTurn, partsOf, webpFrom } from './notes';
import { chunksOf, type Chunk } from './png-read';
import { chunk } from './png-write';

// Takes out of a file what it says beside its picture, and leaves the picture as it is, to the last bit.

const says = (b: Uint8Array, word: string) => [...word].every((c, i) => b[i] === c.charCodeAt(0));

/** A PNG or WebP that breaks off, as after a download that was cut short. Browsers show what there is of it, or nothing, and do not say so. */
export function breaksOff(b: Uint8Array): boolean {
  const png = chunksOf(b);
  return png ? png.at(-1)?.type !== 'IEND' : says(b, 'RIFF') && new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(4, true) + 7 > b.length;
}

/** Pieces of a PNG that belong to its picture: how its colors are meant, how large it is on paper, and all of its pictures when it moves. */
const OF_PNG = ['iCCP', 'sRGB', 'gAMA', 'cHRM', 'cICP', 'pHYs'];
/** Of what a PNG says only what its picture needs. Chrome and Firefox turn it when its notes say so. */
export const besidePng = (all: Chunk[], turn: number): Chunk[] => [...all.filter(({ type }) => OF_PNG.includes(type)), ...(turn > 1 ? [{ type: 'eXIf', data: onlyTurn(turn) }] : [])];
export function cleanPng(b: Uint8Array, turn: number): Uint8Array {
  const all = chunksOf(b);
  if (!all) return b;
  const [first, ...rest] = all;
  return joined([b.subarray(0, 8), ...[first, ...besidePng(rest, turn), ...rest.filter(({ type }) => type[0] < 'a' || type === 'tRNS' || /^(acTL|fcTL|fdAT)$/.test(type))].map(chunk)]);
}

/** A WebP without what it says beside, and, when it is `plain`, without a list of colors either: it needs none. */
export function cleanWebp(b: Uint8Array, plain = false): Uint8Array {
  let left = partsOf(b).filter(({ type }) => !(type === 'EXIF' || type === 'XMP ' || (plain && type === 'ICCP')));
  // A picture alone does not need the piece that says what else there is.
  if (left.length === 2 && left[0].type === 'VP8X' && left[1].type.startsWith('VP8')) left = [left[1]];
  else if (left[0]?.type === 'VP8X') { const head = left[0].data.slice(); head[0] &= plain ? 0b11010011 : 0b11110011; left = [{ type: 'VP8X', data: head }, ...left.slice(1)]; }
  return webpFrom(left);
}

/** Of what a JPG says only what its picture needs: how its colors are meant, and how it has to be turned. */
export function cleanSegments(all: Segment[], turn: number): Segment[] {
  const left = all.filter(({ id, data }) => (id === 0xe2 && says(data, 'ICC_PROFILE')) || (id === 0xee && says(data, 'Adobe')));
  return turn === 1 ? left : [{ id: 0xe1, data: joined([Uint8Array.of(69, 120, 105, 102, 0, 0), onlyTurn(turn)]) }, ...left];
}
