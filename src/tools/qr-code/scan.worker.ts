// Reads the codes in a picture off the main thread, and says what they mean: a photo takes a moment on a slow phone.
import { encode } from './encode';
import { meaningOf, type Meaning } from './meaning';
import { readCodes, type Read } from './read';

/** `most`: for how many milliseconds it may look. `quick`: only in the way that finds nearly all, for one picture of many. */
export interface ScanRequest { id: number; data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number; most?: number; quick?: boolean }
export interface Scanned extends Read {
  /** Squares along a side. */
  size: number;
  meaning: Meaning;
  /** How many it has when it is made here, if that is fewer. */
  least?: number;
}
/** Without `found` something went wrong here. */
export interface ScanReply { id: number; found?: Scanned[] }

/** As one reads a page: row by row, from the left. */
function inOrder(found: Read[]): Read[] {
  const rest = found.map((read) => { const xs = read.corners.map(([x]) => x), ys = read.corners.map(([, y]) => y); return { read, x: Math.min(...xs), y: Math.min(...ys), high: Math.max(...ys) - Math.min(...ys) }; }).sort((a, b) => a.y - b.y), out: Read[] = [];
  while (rest.length) {
    const row = rest.filter((r) => r.y < rest[0].y + rest[0].high * 0.6).sort((a, b) => a.x - b.x);
    for (const r of row) { rest.splice(rest.indexOf(r), 1); out.push(r.read); }
  }
  return out;
}

self.onmessage = ({ data: { id, data, width, height, most, quick } }: MessageEvent<ScanRequest>) => {
  const post = (reply: ScanReply) => (self as unknown as Worker).postMessage(reply);
  try {
    post({
      id,
      found: inOrder(readCodes({ data, width, height }, most, quick)).map((read) => {
        const size = read.version * 4 + 17, own = encode(read.text, 'M')?.size ?? size;
        // Where it is, as a part of the picture.
        return { ...read, corners: read.corners.map(([x, y]) => [x / width, y / height]) as Read['corners'], size, meaning: meaningOf(read.text), ...(own < size && { least: own }) };
      }),
    });
  } catch {
    post({ id });
  }
};
