// Draws small pictures of gradients off the main thread, so dragging a colour stays smooth and the
// Gallery opens at once. They go back in small batches, in the order asked, as soon as they are drawn.
import type { Design } from '../state/design';
import { mustRead } from '../lib/reads';
import { Renderer } from './renderer';
import { isProStyle, loadProPaint } from './pro/load';

export type Wanted = [key: string, design: Design];
export type ThumbRequest = { id: number; items: Wanted[]; width: number; height: number } | { stop: number };
export type ThumbReply = { id: number; pictures: [string, Blob][] } | { id: number; error: string };

/** What goes back in one message: this many pictures, or those of this long on a slow device. */
const BATCH = 4, BATCH_MS = 300;

interface Job { id: number; items: Wanted[]; width: number; height: number; drawn: [string, Blob][]; since: number }
const jobs: Job[] = [];
let busy = false;
let renderer: Renderer | null = null;

const post = (reply: ThumbReply) => (self as unknown as Worker).postMessage(reply);
const drop = (job?: Job) => { const i = job ? jobs.indexOf(job) : -1; if (i >= 0) jobs.splice(i, 1); };

async function draw([, design]: Wanted, width: number, height: number) {
  mustRead();
  // Rang, Melt and Kasane need the original drawing code; fetch it only when their turn comes.
  if (isProStyle(design.style)) await loadProPaint();
  if (!renderer || renderer.lost) renderer = new Renderer(new OffscreenCanvas(width, height), { preserve: true });
  renderer.render(design, width, height, 0);
  renderer.check();
  return (renderer.canvas as OffscreenCanvas).convertToBlob({ type: 'image/png' });
}

async function run() {
  busy = true;
  // What was asked for last is what somebody is looking at.
  for (let job = jobs[jobs.length - 1]; job; job = jobs[jobs.length - 1]) {
    const next = job.items.shift()!;
    if (!job.drawn.length) job.since = performance.now();
    try {
      const blob = await draw(next, job.width, job.height);
      if (!jobs.includes(job)) continue; // stopped in the meantime
      job.drawn.push([next[0], blob]);
      if (job.items.length && job.drawn.length < BATCH && performance.now() - job.since < BATCH_MS) continue;
      post({ id: job.id, pictures: job.drawn });
      job.drawn = [];
      if (!job.items.length) drop(job);
    } catch (err) {
      // Some browsers offer WebGL on OffscreenCanvas but not inside a worker: say so,
      // and the page draws the pictures itself.
      drop(job);
      post({ id: job.id, error: (err as Error)?.message ?? String(err) });
    }
  }
  busy = false;
}

self.onmessage = (e: MessageEvent<ThumbRequest>) => {
  const m = e.data;
  if ('stop' in m) { drop(jobs.find((j) => j.id === m.stop)); return; }
  if (m.items.length) jobs.push({ ...m, drawn: [], since: 0 });
  if (!busy) void run();
};
