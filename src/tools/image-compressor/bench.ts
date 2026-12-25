// The pictures somebody brought, and what became of each. Several are worked on at once, all of it on the device of the person.
import { pause, whyFailed } from '@/lib/not-loaded';
import { HIDDEN, hearReads, lastRead, reads } from '@/lib/reads';
import { fromHeic } from '@/lib/upload';
import type { Fact } from './about';
import type { Told, Wish } from './press';
import type { PressReply, PressRequest } from './press.worker';

export interface Result extends Omit<Told, 'data'> { blob: Blob; url: string }
/** What came of one wish: a file, or one for each width, from the narrowest on. */
export interface Made { wish: string; files: Result[]; facts: Fact[] }
export interface Picture {
  id: string;
  file: File;
  /** The address of the picture as it came, if the page can show it. */
  url?: string;
  /** It has to be opened for that: the browser does not know its kind. */
  odd?: true;
  /** What was made of it, the newest last: whoever goes back and forth between two ways does not wait again. */
  made: Made[];
  failed?: { wish: string; why: string; /** The code of the workers did not come: it is asked for again. */ lost?: true };
  /** This one is to become another kind of file than the others. */
  as?: Wish['as'];
}
/** A picture as it is asked for now: what was made of it, or why that cannot be done. With neither it is still being worked on. */
export interface Shown extends Picture { done?: Made; why?: string; /** The same, or the last that was made of it while the next is on its way. */ last?: Made; /** A drawing that was to be a JPG, as a PNG: said when that is smaller. */ png?: Result }

interface Hand { worker: Worker; spoke: boolean; job?: { id: number; of: string; wish: string } }
const KEPT = 6;
/** So many photos of an iPhone are held open, for browsers that do not show them: each takes some 40 MB. */
const OPEN = 2;
const forget = ({ files }: Made) => { for (const { url } of files) URL.revokeObjectURL(url); };
/** As many at once as there is room for: a phone has little memory. */
const most = () => Math.max(1, Math.min(matchMedia('(pointer: coarse)').matches ? 2 : 4, (navigator.hardwareConcurrency || 2) - 1));

export function makeBench(open: (file: File) => Promise<ImageBitmap | string>) {
  let list: Picture[] = [], shown: Shown[] = [], wishOf: ((p: Picture) => Wish) | null = null, first = '', timer = 0, count = 0, wait = 1000, waiting = false, resting = false, opening = false, held: string[] = [];
  const hands: Hand[] = [], heard = new Set<() => void>();
  const wished = (p: Picture) => (wishOf ? JSON.stringify(wishOf(p)) : ''), madeOf = (p: Picture, wish = wished(p)) => p.made.find((m) => m.wish === wish);
  /** The same as a PNG. */
  const asPng = (p: Picture): Picture => ({ ...p, as: 'png' });
  const show = () => {
    shown = list.map((p) => {
      const done = madeOf(p), png = !p.as && done?.files[0].drawn ? madeOf(p, wished(asPng(p)))?.files[0] : undefined;
      return { ...p, done, why: p.failed?.wish === wished(p) ? p.failed.why : undefined, last: done ?? p.made.at(-1), png: png && png.blob.size < done!.files[0].blob.size * 0.8 ? png : undefined };
    });
    for (const h of heard) h();
  };
  const change = (id: string, to: Partial<Picture>) => { list = list.map((p) => (p.id === id ? { ...p, ...to } : p)); };
  const dismiss = (h: Hand) => { h.worker.terminate(); hands.splice(hands.indexOf(h), 1); };

  function hire(): Hand | undefined {
    const free = hands.find((h) => !h.job);
    if (free || hands.length >= most()) return free;
    const h: Hand = { worker: new Worker(new URL('./press.worker.ts', import.meta.url), { type: 'module' }), spoke: false };
    h.worker.onmessage = ({ data }: MessageEvent<PressReply>) => { h.spoke = true; wait = 1000; void hear(h, data); };
    h.worker.onerror = (e) => {
      e.preventDefault();
      const { job } = h;
      dismiss(h);
      if (!h.spoke) lost(); else if (job) change(job.of, { failed: { wish: job.wish, why: 'This picture is too much for this browser' } });
      go();
    };
    hands.push(h);
    return h;
  }
  const waits = (p: Picture, wish = wished(p)) => !!wish && p.failed?.wish !== wish && !p.made.some((m) => m.wish === wish);
  /** A worker that never spoke: its code did not come, and that of the others will not either. Once the network is back, or after a while, it is asked for again. */
  function lost() {
    const why = whyFailed(Object.assign(new Error(), { name: 'ChunkLoadError' }), '', 'You are offline. This goes on once you are connected.');
    list = list.map((p) => (waits(p) ? { ...p, failed: { wish: wished(p), why, lost: true } } : p));
    if (waiting) return;
    waiting = true;
    wait = Math.min(wait * 2, 60_000);
    void pause(wait).then(() => { waiting = false; list = list.map((p) => (p.failed?.lost ? { ...p, failed: undefined } : p)); go(); });
  }
  async function hear(h: Hand, data: PressReply) {
    const { job } = h, p = list.find((x) => x.id === job?.of);
    if (!job || !p || data.id !== job.id) return;
    if ('open' in data) { const picture = await open(p.file); h.worker.postMessage({ id: job.id, picture } satisfies PressRequest, typeof picture === 'string' ? [] : [picture]); return; }
    h.job = undefined;
    if ('why' in data) {
      change(p.id, { failed: { wish: job.wish, why: data.why } });
      // Read here too: that is what shows how to allow it (browser-note.tsx).
      if (data.why === HIDDEN && lastRead() !== 'noise') reads();
    } else {
      const files = data.files.map(({ data: bytes, ...rest }): Result => { const blob = new Blob([bytes], { type: rest.mime }); return { ...rest, blob, url: URL.createObjectURL(blob) }; });
      // What was made beside the one that is asked for does not take its place.
      const now = madeOf(p), made = [...p.made.filter((m) => m !== now), { wish: job.wish, files, facts: data.facts }, ...(now ? [now] : [])];
      for (const old of made.splice(0, made.length - KEPT)) forget(old);
      change(p.id, { made });
    }
    go();
  }
  /** Hands the next pictures out, the one that is looked at before the others. What nobody asks for any more is stopped. */
  function go() {
    for (const h of [...hands]) { const p = list.find((x) => x.id === h.job?.of); if (h.job && (!p || (wished(p) !== h.job.wish && wished(asPng(p)) !== h.job.wish))) dismiss(h); }
    /** Whether there was a hand for it. */
    const give = (p: Picture, wish = wished(p)): boolean => {
      if (!waits(p, wish) || hands.some((h) => h.job?.of === p.id)) return true;
      const h = hire();
      if (!h) return false;
      h.job = { id: ++count, of: p.id, wish };
      h.worker.postMessage({ id: count, file: p.file, wish: wishOf!(p) } satisfies PressRequest);
      return true;
    };
    if (!resting && [...list].sort((a, b) => +(b.id === first) - +(a.id === first)).every((p) => give(p))) {
      // Screenshots and drawings are mostly smaller as a PNG. Of the one that is looked at this is found out by making it, once nobody waits for anything else.
      const p = list.find((x) => x.id === first), files = p && madeOf(p)?.files;
      if (p && !p.as && files?.length === 1 && files[0].drawn && !list.some((x) => waits(x))) give(asPng(p));
    }
    show();
  }

  /** Opens the one that is looked at, and then the one that is looked at by then. */
  async function unfold() {
    const p = list.find((x) => x.id === first);
    if (opening || !p?.odd || p.url) return;
    opening = true;
    const png = await fromHeic(p.file, true).catch(() => null);
    opening = false;
    if (list.some((x) => x.id === p.id)) change(p.id, png ? { url: URL.createObjectURL(png) } : { odd: undefined });
    held = [p.id, ...held.filter((id) => id !== p.id)];
    for (const id of held.splice(OPEN)) { const url = list.find((x) => x.id === id)?.url; if (url) { URL.revokeObjectURL(url); change(id, { url: undefined }); } }
    show();
    void unfold();
  }

  // Those are done once the person has allowed it.
  hearReads(() => { if (lastRead() !== 'noise' && list.some((p) => p.failed?.why === HIDDEN)) { list = list.map((p) => (p.failed?.why === HIDDEN ? { ...p, failed: undefined } : p)); go(); } });

  return {
    subscribe: (h: () => void) => { heard.add(h); return () => { heard.delete(h); }; },
    pictures: () => shown,
    /** Files somebody brought. Gives back the first of them. */
    add(files: File[]): string | undefined {
      const more = files.map((file): Picture => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file), made: [] }));
      list = [...list, ...more];
      go();
      return more[0]?.id;
    },
    remove(id: string) {
      const p = list.find((x) => x.id === id);
      if (p) { if (p.url) URL.revokeObjectURL(p.url); p.made.forEach(forget); }
      list = list.filter((x) => x !== p);
      go();
    },
    /** This one is looked at. */
    look(id: string) { first = id; go(); void unfold(); },
    /** The browser does not show this one. */
    odd(id: string) { const url = list.find((x) => x.id === id && !x.odd)?.url; if (!url) return; URL.revokeObjectURL(url); change(id, { url: undefined, odd: true }); show(); void unfold(); },
    as(id: string, as: Picture['as']) { change(id, { as }); go(); },
    /** Nobody is there: what is on its way is stopped, until the next wish. */
    rest() { resting = true; clearTimeout(timer); for (const h of [...hands]) dismiss(h); },
    /** How they are all to be. While a slider is pulled, only its last place counts. */
    wish(next: (p: Picture) => Wish) { const now = !wishOf; wishOf = next; resting = false; clearTimeout(timer); if (now) go(); else { show(); timer = window.setTimeout(go, 250); } },
  };
}
export type Bench = ReturnType<typeof makeBench>;
