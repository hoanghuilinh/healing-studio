// Reads the codes in a picture off the main thread, and says what they mean: a photo takes a moment on a slow phone.
import { codeOf, encode } from './encode';
import { factsOf } from './facts';
import { meaningOf, type Meaning } from './meaning';
import { checkOf, type Check } from './points';
import { readCodes, type Read, type Told } from './read';
import { tracedOf } from './trace';
import type { Traced } from './traced';

/** `most`: for how many milliseconds it may look. `quick`: only in the way that finds nearly all, for one picture of many. `want`: what else to tell of each. */
export interface ScanRequest { id: number; data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number; most?: number; quick?: boolean; want?: Want }
/** Whether others will read it, too; or the same code, drawn anew. */
export type Want = 'check' | 'traced';
export interface Scanned extends Told {
  /** Squares along a side. */
  size: number;
  meaning: Meaning;
  /** How many it has when it is made here, if that is fewer. */
  least?: number;
  check?: Check;
  traced?: Traced;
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

self.onmessage = ({ data: { id, data, width, height, most, quick, want } }: MessageEvent<ScanRequest>) => {
  const post = (reply: ScanReply) => (self as unknown as Worker).postMessage(reply), pixels = { data, width, height };
  try {
    post({
      id,
      found: inOrder(readCodes(pixels, most, quick)).map((read) => {
        const { text, version, level, mask, corners, wrong, repairs, inverted, gone, part } = read, size = version * 4 + 17, own = encode(text, 'M')?.size ?? size, least = own < size ? own : undefined, meaning = meaningOf(text);
        const code = want && codeOf(read.data, version, level, mask), facts = code && factsOf(pixels, read, code);
        // Where it is, as a part of the picture.
        const at = (facts ? facts.corners : corners).map(([x, y]) => [x / width, y / height]) as Read['corners'];
        return { text, version, level, mask, corners: at, wrong, repairs, inverted, gone, part, size, meaning, least, ...(code && facts && (want === 'check' ? { check: checkOf(facts, code, read, meaning, least) } : { traced: tracedOf(pixels, code, facts) })) };
      }),
    });
  } catch {
    post({ id });
  }
};
