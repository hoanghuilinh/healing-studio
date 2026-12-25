// Small file writers for exports, so no library is needed: a ZIP (files stored as they are,
// which suits PNGs that are compressed already) and an ICO holding PNG pictures.
import { mustRead } from './reads';

let crcTable: Uint32Array | null = null;
function crc32(data: Uint8Array) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export interface ZipEntry { path: string; data: Uint8Array; /** When it was made, in milliseconds. Without it, all have the same day: that keeps archives identical run to run. */ date?: number }

/** A day and a time as MS-DOS wrote them: in two numbers, by the clock on the wall, and to two seconds. */
function dosOf(date?: number): [time: number, day: number] {
  const d = new Date(date ?? NaN), year = d.getFullYear();
  if (!(year >= 1980 && year < 2108)) return [0, ((2026 - 1980) << 9) | (1 << 5) | 1];
  return [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()];
}

/** A ZIP archive with every file stored (no compression). Paths use forward slashes. */
export function zip(entries: ZipEntry[]): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.path), [dosTime, dosDate] = dosOf(e.date);
    const crc = crc32(e.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true); // version needed
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, 0, true); // stored
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, e.data.length, true);
    local.setUint32(22, e.data.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, e.data);

    const head = new DataView(new ArrayBuffer(46));
    head.setUint32(0, 0x02014b50, true);
    head.setUint16(4, 20, true);
    head.setUint16(6, 20, true);
    head.setUint16(8, 0x0800, true);
    head.setUint16(10, 0, true);
    head.setUint16(12, dosTime, true);
    head.setUint16(14, dosDate, true);
    head.setUint32(16, crc, true);
    head.setUint32(20, e.data.length, true);
    head.setUint32(24, e.data.length, true);
    head.setUint16(28, name.length, true);
    head.setUint32(42, offset, true);
    central.push(new Uint8Array(head.buffer), name);
    offset += 30 + name.length + e.data.length;
  }
  const centralSize = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: 'application/zip' });
}

/** An .ico file holding each PNG as is (every browser and Windows since Vista read these). */
export function ico(pngs: { size: number; data: Uint8Array }[]): Uint8Array {
  const head = 6 + 16 * pngs.length;
  const total = head + pngs.reduce((n, p) => n + p.data.length, 0);
  const out = new Uint8Array(total);
  const v = new DataView(out.buffer);
  v.setUint16(2, 1, true); // icon
  v.setUint16(4, pngs.length, true);
  let offset = head;
  pngs.forEach((p, i) => {
    const at = 6 + 16 * i;
    v.setUint8(at, p.size >= 256 ? 0 : p.size);
    v.setUint8(at + 1, p.size >= 256 ? 0 : p.size);
    v.setUint16(at + 4, 1, true); // colour planes
    v.setUint16(at + 6, 32, true); // bits per pixel
    v.setUint32(at + 8, p.data.length, true);
    v.setUint32(at + 12, offset, true);
    out.set(p.data, offset);
    offset += p.data.length;
  });
  return out;
}

function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  v.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** A PNG that says how large it is on paper. Without it a program for print or text takes a guess, often a metre wide. */
export async function withSize(png: Blob, pixelsPerMm: number): Promise<Blob> {
  const data = new Uint8Array(await png.arrayBuffer()), size = new Uint8Array(9), v = new DataView(size.buffer), metre = Math.round(pixelsPerMm * 1000);
  v.setUint32(0, metre);
  v.setUint32(4, metre);
  size[8] = 1; // the unit is the metre
  // Its place is before the pixels: right after the header, which always ends at byte 33.
  return new Blob([data.subarray(0, 33), chunk('pHYs', size), data.subarray(33)] as BlobPart[], { type: 'image/png' });
}

/**
 * A PNG with no alpha channel (RGB, 8 bits), which the App Store asks for: a canvas only
 * exports RGBA. Uses the browser's own deflate (CompressionStream).
 */
export async function pngRgb(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  mustRead();
  const { width: w, height: h } = canvas;
  const px = canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const raw = new Uint8Array((w * 3 + 1) * h);
  for (let y = 0, o = 0; y < h; y++) {
    raw[o++] = 0; // no filter
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      raw[o++] = px[i]; raw[o++] = px[i + 1]; raw[o++] = px[i + 2];
    }
  }
  const deflated = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, w);
  v.setUint32(4, h);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflated), chunk('IEND', new Uint8Array())];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
