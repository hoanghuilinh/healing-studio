// The photos of an iPhone (HEIC), for browsers that do not show them: all but Safari. A worker of this page opens them, and nobody else gets to see them.
import { toast } from 'sonner';
import { whyFailed } from '@/lib/not-loaded';
import type { Why } from './open';
import type { HeicReply } from './open.worker';

/** Chrome opens them where the device can. Edge wants an extension of Windows for that, and Firefox does not ask the device at all. */
const SAYS: Record<Why, () => string> = {
  browser: () => (/Firefox|Edg|OPR/.test(navigator.userAgent) ? 'This browser cannot open HEIC photos here. Chrome and Safari can' : 'This device cannot open HEIC photos. Save it as JPG first'),
  file: () => 'This HEIC photo is damaged, or of a kind that browsers cannot open',
  large: () => 'This photo has too many pixels for a browser',
};
/** One of 12 megapixels takes about half a second. When it is longer, a tool says what it is doing. */
const LONGEST = 60_000, LONG = 700, TOAST = 'heic';

/** The photo as a PNG, as large as its pixels. Throws a message fit to show. `quiet`: the page says by itself that it is on its way. */
export function openHeic(file: Blob, quiet?: boolean): Promise<Blob> {
  return new Promise((done, fail) => {
    // A new one each time: what it has taken up is only given back when it ends.
    const worker = new Worker(new URL('./open.worker.ts', import.meta.url), { type: 'module' });
    let here = false;
    const end = (tell: () => void) => { clearTimeout(over); clearTimeout(long); toast.dismiss(TOAST); worker.terminate(); tell(); }, failed = (why: string) => end(() => fail(new Error(why)));
    const over = setTimeout(() => failed(SAYS.browser()), LONGEST), long = quiet ? 0 : setTimeout(() => toast('Opening the photo…', { id: TOAST, duration: Infinity }), LONG);
    worker.onmessage = ({ data }: MessageEvent<HeicReply>) => { if (data === 'here') here = true; else if ('png' in data) end(() => done(data.png)); else failed(SAYS[data.why]()); };
    worker.onerror = (e) => { e.preventDefault(); failed(here ? SAYS.large() : whyFailed({ name: 'ChunkLoadError' }, '')); };
    worker.postMessage(file);
  });
}
