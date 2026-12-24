// Works on one picture at a time, apart from the page, so that the page goes on answering.
import { heicToPng } from '@/lib/heic/open';
import { aboutOf, type Fact } from './about';
import { kindOf, pressAll, Refused, type Pressed, type Wish } from './press';

/** A picture to work on. Or, for one that only the page can open, what it made of it: a picture, or why there is none. */
export type PressRequest = { id: number; file: File; wish: Wish } | { id: number; picture: ImageBitmap | string };
export type PressReply = { id: number; files: Pressed[]; facts: Fact[] } | { id: number; open: true } | { id: number; why: string };

let given: ((picture: ImageBitmap | string) => void) | null = null;
const post = (reply: PressReply, move: Transferable[] = []) => (self as unknown as Worker).postMessage(reply, move);

self.onmessage = async ({ data }: MessageEvent<PressRequest>) => {
  const { id } = data;
  if ('picture' in data) { given?.(data.picture); given = null; return; }
  const { file, wish } = data;
  /** Only Safari opens the photos of an iPhone by itself, and drawings (SVG) open on the page only. That one also says why a picture does not. */
  const opened = async (bytes: Uint8Array) => {
    try { return await createImageBitmap(file); } catch { /* It is one of these. */ }
    const heic = kindOf(bytes) === 'heic' && await heicToPng(bytes);
    if (heic && 'png' in heic) return createImageBitmap(heic.png);
    post({ id, open: true });
    const p = await new Promise<ImageBitmap | string>((done) => { given = done; });
    if (typeof p === 'string') throw new Refused(p);
    return p;
  };
  let one: Promise<ImageBitmap> | undefined;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer()), about = aboutOf(bytes), files = await pressAll(bytes, wish, () => (one ??= opened(bytes)), about);
    post({ id, files, facts: about.facts }, [...new Set(files.map((f) => f.data.buffer))]);
  } catch (e) {
    if (!(e instanceof Refused)) console.error(e);
    post({ id, why: e instanceof Refused ? e.message : 'This picture could not be made smaller.' });
  }
  one?.then((p) => p.close(), () => {});
};
