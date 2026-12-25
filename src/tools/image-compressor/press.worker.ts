// Works on one picture at a time, apart from the page, so that the page goes on answering.
import { heicToPng } from '@/lib/heic/open';
import { notOurs, whyFailed } from '@/lib/not-loaded';
import { aboutOf, type Fact } from './about';
import { openBright } from './bright';
import { kindOf, pressAll, Refused, type Opened, type Told, type Wish } from './press';
import { dyedOf, openStrong, type Dyed } from './strong';

/** A picture to work on. Or, for one that only the page can open, what it made of it: a picture, or why there is none. */
export type PressRequest = { id: number; file: File; wish: Wish } | { id: number; picture: ImageBitmap | string };
export type PressReply = { id: number; files: Told[]; facts: Fact[] } | { id: number; open: true } | { id: number; why: string };

let given: ((picture: ImageBitmap | string) => void) | null = null;
const post = (reply: PressReply, move: Transferable[] = []) => (self as unknown as Worker).postMessage(reply, move);

self.onmessage = async ({ data }: MessageEvent<PressRequest>) => {
  const { id } = data;
  if ('picture' in data) { given?.(data.picture); given = null; return; }
  const { file, wish } = data;
  /** Only Safari opens the photos of an iPhone by itself, and drawings (SVG) open on the page only. That one also says why a picture does not. */
  const opened = async (bytes: Uint8Array, dyed: Dyed | null, plain?: Uint8Array<ArrayBuffer>): Promise<Opened> => {
    let made: ReturnType<typeof heicToPng> | undefined;
    const heic = () => (made ??= heicToPng(bytes)), strong = dyed && (await openStrong(file, dyed, heic).catch(() => null));
    if (strong) return strong;
    const bright = kindOf(bytes) === 'avif' && (await openBright(bytes).catch(() => null));
    if (bright) return bright;
    try { return { bitmap: await createImageBitmap(plain ? new Blob([plain]) : file) }; } catch { /* It is one of these. */ }
    const png = kindOf(bytes) === 'heic' && await heic();
    if (png && 'png' in png) return { bitmap: await createImageBitmap(png.png) };
    post({ id, open: true });
    const bitmap = await new Promise<ImageBitmap | string>((done) => { given = done; });
    if (typeof bitmap === 'string') throw new Refused(bitmap);
    return { bitmap };
  };
  let one: Promise<Opened> | undefined;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer()), about = aboutOf(bytes), dyed = await dyedOf(bytes);
    // A profile that says what goes without saying takes room for nothing: up to 3 KB in each file.
    const plain = dyed?.plain && dyed.bare && dyed.bare.length < bytes.length ? dyed.bare : undefined, files = await pressAll(plain && wish.keep !== true ? plain : bytes, wish, () => (one ??= opened(bytes, dyed, plain)), about);
    post({ id, files, facts: about.facts }, [...new Set(files.map((f) => f.data.buffer))]);
  } catch (e) {
    if (!(e instanceof Refused || notOurs(e))) console.error(e);
    post({ id, why: e instanceof Refused ? e.message : whyFailed(e, 'This picture could not be made smaller.') });
  }
  one?.then(({ bitmap }) => bitmap.close(), () => {});
};
