// The pictures somebody brought, and what became of each. Several are worked on at once, all of it on the device of the person.
import { pause, whyFailed } from '@/lib/not-loaded';
import type { Fact } from './about';
import type { Pressed, Wish } from './press';
import type { PressReply, PressRequest } from './press.worker';

export interface Result extends Omit<Pressed, 'data'> { blob: Blob; url: string }
/** What came of one wish: a file, or one for each width, from the narrowest on. */
export interface Made { wish: string; files: Result[]; facts: Fact[] }
export interface Picture {
  id: string;
  file: File;
  /** The address of the picture as it came. */
  url: string;
  /** What was made of it, the newest last: whoever goes back and forth between two ways does not wait again. */
  made: Made[];
  failed?: { wish: string; why: string; /** The code of the workers did not come: it is asked for again. */ lost?: true };
  /** This one is to become another kind of file than the others. */
  as?: Wish['as'];
}
/** A picture as it is asked for now: what was made of it, or why that cannot be done. With neither it is still being worked on. */
export interface Shown extends Picture { done?: Made; why?: string; /** The same, or the last that was made of it while the next is on its way. */ last?: Made }

interface Hand { worker: Worker; spoke: boolean; job?: { id: number; of: string; wish: string } }
const KEPT = 4;
const forget = ({ files }: Made) => { for (const { url } of files) URL.revokeObjectURL(url); };
/** As many at once as there is room for: a phone has little memory. */
const most = () => Math.max(1, Math.min(matchMedia('(pointer: coarse)').matches ? 2 : 4, (navigator.hardwareConcurrency || 2) - 1));

export function makeBench(open: (file: File) => Promise<ImageBitmap | string>) {
  let list: Picture[] = [], shown: Shown[] = [], wishOf: ((p: Picture) => Wish) | null = null, first = '', timer = 0, count = 0, wait = 1000, waiting = false, resting = false;
  const hands: Hand[] = [], heard = new Set<() => void>();
  const wished = (p: Picture) => (wishOf ? JSON.stringify(wishOf(p)) : '');
  const show = () => {
    shown = list.map((p) => { const wish = wished(p), done = p.made.find((m) => m.wish === wish); return { ...p, done, why: p.failed?.wish === wish ? p.failed.why : undefined, last: done ?? p.made.at(-1) }; });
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
    if ('why' in data) change(p.id, { failed: { wish: job.wish, why: data.why } });
    else {
      const files = data.files.map(({ data: bytes, ...rest }): Result => { const blob = new Blob([bytes], { type: rest.mime }); return { ...rest, blob, url: URL.createObjectURL(blob) }; });
      const made = [...p.made, { wish: job.wish, files, facts: data.facts }];
      for (const old of made.splice(0, made.length - KEPT)) forget(old);
      change(p.id, { made });
    }
    go();
  }
  /** Hands the next pictures out, the one that is looked at before the others. What nobody asks for any more is stopped. */
  function go() {
    for (const h of [...hands]) { const p = list.find((x) => x.id === h.job?.of); if (h.job && (!p || wished(p) !== h.job.wish)) dismiss(h); }
    if (!resting) for (const p of [...list].sort((a, b) => +(b.id === first) - +(a.id === first))) {
      const wish = wished(p);
      if (!waits(p, wish) || hands.some((h) => h.job?.of === p.id)) continue;
      const h = hire();
      if (!h) break;
      h.job = { id: ++count, of: p.id, wish };
      h.worker.postMessage({ id: count, file: p.file, wish: wishOf!(p) } satisfies PressRequest);
    }
    show();
  }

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
      if (p) { URL.revokeObjectURL(p.url); p.made.forEach(forget); }
      list = list.filter((x) => x !== p);
      go();
    },
    /** This one is looked at. */
    look(id: string) { first = id; },
    as(id: string, as: Picture['as']) { change(id, { as }); go(); },
    /** Nobody is there: what is on its way is stopped, until the next wish. */
    rest() { resting = true; clearTimeout(timer); for (const h of [...hands]) dismiss(h); },
    /** How they are all to be. While a slider is pulled, only its last place counts. */
    wish(next: (p: Picture) => Wish) { const now = !wishOf; wishOf = next; resting = false; clearTimeout(timer); if (now) go(); else { show(); timer = window.setTimeout(go, 250); } },
  };
}
export type Bench = ReturnType<typeof makeBench>;
