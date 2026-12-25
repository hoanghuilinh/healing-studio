// What a page reads back from its own canvases is not always what it drew there, so that nobody is known again by how
// a device draws. Safari in private windows and Brave change pixels by a step or two, which nobody sees. LibreWolf, Tor
// Browser and Firefox set to resist fingerprinting hand out nothing but noise, without a word, until the person allows
// the page to read. On the screen all is right in each of them: nobody learns of it before a file is opened.
import { worded } from './not-loaded';

type Reads = 'true' | 'nearly' | 'noise';
let last: Reads | undefined;
const hearing = new Set<() => void>();
/** For those who show something that was read (useHidden, src/state/hidden.ts): when it comes out otherwise than before. */
export const hearReads = (tell: () => void) => { hearing.add(tell); return () => { hearing.delete(tell); }; };
/** What was found last, without looking. */
export const lastRead = () => last;

function look(): Reads {
  try {
    const c = typeof document === 'undefined' ? new OffscreenCanvas(8, 8) : Object.assign(document.createElement('canvas'), { width: 8, height: 8 });
    const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    // Strong colors side by side.
    const color = (i: number) => [(i * 37) % 256, (i * 91) % 256, (i * 53) % 256, 255];
    for (let i = 0; i < 64; i++) { g.fillStyle = `rgb(${color(i).slice(0, 3)})`; g.fillRect(i % 8, i >> 3, 1, 1); }
    const off = Math.max(...Array.from(g.getImageData(0, 0, 8, 8).data, (v, i) => Math.abs(v - color(i >> 2)[i & 3])));
    return off > 32 ? 'noise' : off ? 'nearly' : 'true';
  } catch { return 'true'; } // No canvas at all: whoever needs one says so.
}

/**
 * How true is what this page, or this worker, reads from a canvas. Noise is looked at anew each time: the person may allow
 * it at any moment. Firefox asks them when a page does this in a press, and closes its question when it is done again outside
 * of one: never do it over and over.
 */
export function reads(): Reads {
  if (last && last !== 'noise') return last;
  const found = look();
  // Not at once: this may be a component being drawn.
  if (found !== last) { last = found; queueMicrotask(() => hearing.forEach((tell) => tell())); }
  return found;
}

export const HIDDEN = 'Your browser hides pictures from this page. Allow them beside the address, then try again.';
/** Rather nothing than noise. The question of Firefox and what was answered to it are both beside the address. */
export function mustRead() {
  if (reads() === 'noise') throw worded(HIDDEN);
}
