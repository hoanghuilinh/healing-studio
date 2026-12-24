import { chunksOf } from './png-read';
import { chunk } from './png-write';
import { deflate } from '../../lib/deflate';

// What a file says beside its picture, taken along when the picture becomes another file: the notes of the camera (EXIF) and of programs (XMP), and what its colors
// mean (ICC).

export interface Notes { exif?: Uint8Array; xmp?: Uint8Array; icc?: Uint8Array }
const says = (b: Uint8Array, word: string, at = 0) => [...word].every((c, i) => b[at + i] === c.charCodeAt(0)), letters = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const EXIF = 'Exif\0\0', XMP = 'http://ns.adobe.com/xap/1.0/\0', IN_PNG = 'XML:com.adobe.xmp\0\0\0\0\0';
export const joined = (parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0); return out; };
const isTiff = (b: Uint8Array, at: number) => says(b, 'II*\0', at) || says(b, 'MM\0*', at);

/** The pieces of a WebP. */
export function partsOf(b: Uint8Array): { type: string; data: Uint8Array }[] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out: { type: string; data: Uint8Array }[] = [], end = Math.min(b.length, v.getUint32(4, true) + 8);
  for (let at = 12; at + 8 <= end;) { const long = v.getUint32(at + 4, true); out.push({ type: String.fromCharCode(...b.subarray(at, at + 4)), data: b.subarray(at + 8, at + 8 + long) }); at += 8 + long + (long & 1); }
  return out;
}
export function webpFrom(parts: { type: string; data: Uint8Array }[]): Uint8Array {
  const out = joined([letters('RIFF\0\0\0\0WEBP'), ...parts.flatMap(({ type, data }) => { const head = letters(`${type}\0\0\0\0`); new DataView(head.buffer).setUint32(4, data.length, true); return data.length & 1 ? [head, data, new Uint8Array(1)] : [head, data]; })]);
  new DataView(out.buffer).setUint32(4, out.length - 8, true);
  return out;
}

export function notesIn(b: Uint8Array): Notes {
  const out: Notes = {};
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let at = 2; at + 4 <= b.length && b[at] === 0xff && b[at + 1] !== 0xda;) {
      const d = b.subarray(at + 4, at + 2 + b[at + 2] * 256 + b[at + 3]);
      if (b[at + 1] === 0xe1) { if (says(d, EXIF)) out.exif ??= d.subarray(6); else if (says(d, XMP)) out.xmp ??= d.subarray(XMP.length); }
      at += 4 + d.length;
    }
  } else if (b[0] === 137) {
    for (const { type, data } of chunksOf(b) ?? []) if (type === 'eXIf') out.exif = data; else if (type === 'iTXt' && says(data, IN_PNG)) out.xmp = data.subarray(IN_PNG.length);
  } else if (says(b, 'RIFF') && says(b, 'WEBP', 8)) {
    for (const { type, data } of partsOf(b)) if (type === 'EXIF') out.exif = says(data, EXIF) ? data.subarray(6) : data; else if (type === 'XMP ') out.xmp = data;
  } else if (says(b, 'ftyp', 4)) {
    // AVIF and HEIC keep them somewhere among their pictures, behind four bytes of zeros or a word.
    for (let at = b.indexOf(42, 8); at > 0; at = b.indexOf(42, at + 1)) {
      const start = isTiff(b, at - 2) ? at - 2 : isTiff(b, at - 3) ? at - 3 : 0;
      if (start && (says(b, EXIF, start - 6) || says(b, '\0\0\0\0', start - 4))) { out.exif = b.subarray(start); break; }
    }
    for (let at = b.indexOf(60, 8); at > 0; at = b.indexOf(60, at + 1)) if (says(b, '<x:xmpmeta', at)) {
      let end = b.indexOf(60, at + 1);
      while (end > 0 && !says(b, '</x:xmpmeta>', end)) end = b.indexOf(60, end + 1);
      if (end > 0) out.xmp = b.subarray(at, end + 12);
      break;
    }
  }
  return out;
}

/** Notes that say how a picture has to be turned, and nothing else. */
export const onlyTurn = (turn: number) => Uint8Array.of(77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0);

/** The notes for a picture that is upright already: they no longer say how it has to be turned. */
function upright(exif: Uint8Array): Uint8Array {
  const out = exif.slice(), v = new DataView(out.buffer), little = out[0] === 0x49;
  if (out.length < 14) return out;
  const top = v.getUint32(4, little);
  for (let i = 0, n = top + 2 <= out.length ? v.getUint16(top, little) : 0; i < n && top + 14 + i * 12 <= out.length; i++) if (v.getUint16(top + 2 + i * 12, little) === 0x112) v.setUint16(top + 10 + i * 12, 1, little);
  return out;
}

/** At most so many bytes more do they make of a file. */
export const roomFor = ({ exif, xmp, icc }: Notes) => [exif, xmp, icc].reduce((n, d) => n + (d ? d.length + 64 : 0), 0);
/** A file of another kind, made from pixels, with the notes put in. */
export function withNotes(file: Uint8Array, { exif, xmp, icc }: Notes): Uint8Array {
  if (!exif && !xmp && !icc) return file;
  const camera = exif && upright(exif);
  if (file[0] === 0xff) {
    // One piece holds no more than 65,533 bytes.
    const piece = (head: string, d: Uint8Array, id = 0xe1) => { const n = d.length + head.length + 2; return n < 65536 ? [Uint8Array.of(0xff, id, n >> 8, n & 255), letters(head), d] : []; };
    return joined([file.subarray(0, 2), ...(camera ? piece(EXIF, camera) : []), ...(xmp ? piece(XMP, xmp) : []), ...(icc ? piece('ICC_PROFILE\0\x01\x01', icc, 0xe2) : []), file.subarray(2)]);
  }
  // Behind the first piece, which says how large the picture is.
  if (file[0] === 137) return joined([file.subarray(0, 33), ...(icc ? [chunk({ type: 'iCCP', data: joined([letters('icc\0\0'), deflate(icc)]) })] : []), ...(camera ? [chunk({ type: 'eXIf', data: camera })] : []), ...(xmp ? [chunk({ type: 'iTXt', data: joined([letters(IN_PNG), xmp]) })] : []), file.subarray(33)]);
  const parts = partsOf(file), bits = parts.find(({ type }) => type === 'VP8L')?.data, plain = parts.find(({ type }) => type === 'VP8 ')?.data;
  let head = parts.find(({ type }) => type === 'VP8X')?.data.slice();
  if (!head) {
    head = new Uint8Array(10);
    const v = new DataView(head.buffer), from = bits ?? plain!, d = new DataView(from.buffer, from.byteOffset, from.byteLength), size = bits ? d.getUint32(1, true) : 0, w = bits ? size & 16383 : (d.getUint16(6, true) & 16383) - 1, h = bits ? (size >> 14) & 16383 : (d.getUint16(8, true) & 16383) - 1;
    head[0] = bits && size & (1 << 28) ? 16 : 0;
    v.setUint16(4, w, true); v.setUint16(7, h, true);
  }
  head[0] |= (camera ? 8 : 0) | (xmp ? 4 : 0) | (icc ? 32 : 0);
  return webpFrom([{ type: 'VP8X', data: head }, ...(icc ? [{ type: 'ICCP', data: icc }] : []), ...parts.filter(({ type }) => type !== 'VP8X'), ...(camera ? [{ type: 'EXIF', data: camera }] : []), ...(xmp ? [{ type: 'XMP ', data: xmp }] : [])]);
}
