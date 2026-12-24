import type { heicToPng } from '@/lib/heic/open';
import { breaksOff } from './clean';
import type { Opened } from './press';
import { apart, meansOf, ordinary, profileIn, reaches, strongIn, type Means } from './profile';

/** What a file says its colors are. */
export interface Dyed { icc: Uint8Array; means: Means; /** The file without its profile, if that is all it takes. */ bare?: Uint8Array<ArrayBuffer>; /** They are those of every screen. */ plain: boolean }
/** Null when it says nothing, or says it in another way than nearly all do. A file that breaks off is not touched: without its profile it would look whole. */
export async function dyedOf(file: Uint8Array): Promise<Dyed | null> {
  const found = breaksOff(file) ? null : await profileIn(file).catch(() => null), means = found && found.icc.length < 65_000 ? meansOf(found.icc) : null;
  return found && means && { icc: found.icc, means, bare: found.bare as Uint8Array<ArrayBuffer> | undefined, plain: ordinary(means) };
}

/** So wide is the copy of a picture that is looked at for its colors. */
const SMALL = 256;
export async function small(of: Blob): Promise<Uint8ClampedArray> {
  const p = await createImageBitmap(of, { resizeWidth: SMALL }), { width, height } = p, g = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!;
  g.drawImage(p, 0, 0);
  p.close();
  return g.getImageData(0, 0, width, height).data;
}
/** A PNG of our own, without what its colors are: a profile, or numbers for it. That is the first thing behind its size. */
async function bareOf(png: Blob): Promise<Blob> {
  const head = new DataView(await png.slice(33, 41).arrayBuffer());
  return [0x69434350, 0x63494350].includes(head.getUint32(4)) ? new Blob([png.slice(0, 33), png.slice(45 + head.getUint32(0))]) : png;
}

/**
 * Opens a picture that has stronger colors than every screen can show, as the numbers in its file. Null when it has none: then the browser may turn them into
 * sRGB, and nobody sees it. `opened`: a photo of an iPhone, opened here.
 */
export async function openStrong(file: Blob, { icc, means, bare: own }: Dyed, opened: () => ReturnType<typeof heicToPng>): Promise<Opened | null> {
  if (!reaches(means)) return null;
  let bare = own && new Blob([own]);
  if (!bare) { const made = await opened(); if (!('png' in made)) return null; bare = await bareOf(made.png); }
  const look = await small(bare);
  if (!strongIn(means, look)) return null;
  // Safari opens these photos by itself. What came out here has to look like that.
  if (!own) { const theirs = await small(file).catch(() => null); if (theirs && apart(means, look, theirs) > 4) return null; }
  return { bitmap: await createImageBitmap(bare), wide: { icc, means } };
}
