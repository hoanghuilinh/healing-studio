// The photos of an iPhone (HEIC), for browsers that do not show them: all but Safari. A worker of this page opens them, and nobody else gets to see them.
import { toast } from 'sonner';
import { whyFailed } from '@/lib/not-loaded';
import { askWorker, type Answer } from './ask';

/** Chrome opens them where the device can. Edge wants an extension of Windows for that, and Firefox does not ask the device at all. */
const cannot = () => (/Firefox|Edg|OPR/.test(navigator.userAgent) ? 'This browser cannot open HEIC photos here. Chrome and Safari can' : 'This device cannot open HEIC photos. Save it as JPG first');
const SAYS: Record<Extract<Answer, { why: unknown }>['why'], () => string> = {
  browser: cannot, long: cannot,
  file: () => 'This HEIC photo is damaged, or of a kind that this browser cannot open',
  large: () => 'This photo has too many pixels for a browser',
  code: () => whyFailed({ name: 'ChunkLoadError' }, ''),
};
/** One of 12 megapixels takes about half a second. When it is longer, a tool says what it is doing. */
const LONGEST = 60_000, LONG = 700, TOAST = 'heic';

/** The photo as a PNG, as large as its pixels. Throws a message fit to show. `quiet`: the page says by itself that it is on its way. */
export async function openHeic(file: Blob, quiet?: boolean): Promise<Blob> {
  const long = quiet ? 0 : setTimeout(() => toast('Opening the photo…', { id: TOAST, duration: Infinity }), LONG), answer = await askWorker(file, LONGEST);
  clearTimeout(long);
  toast.dismiss(TOAST);
  if ('png' in answer) return answer.png;
  throw new Error(SAYS[answer.why]());
}
