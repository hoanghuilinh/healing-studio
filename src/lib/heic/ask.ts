// Hands a HEIC photo to a worker of this page, and waits for what comes back. Apart from index.ts, which also says to people how it goes: a page that only
// wants to know whether it works has no room for that.
import type { Why } from './open';
import type { HeicReply } from './open.worker';

/** The photo as a PNG, or why there is none. `code`: the worker did not come, as without a connection. `long`: it was given up. */
export type Answer = { png: Blob } | { why: Why | 'code' | 'long' };

export function askWorker(file: Blob, longest: number): Promise<Answer> {
  return new Promise((done) => {
    // A new one each time: what it has taken up is only given back when it ends.
    const worker = new Worker(new URL('./open.worker.ts', import.meta.url), { type: 'module' });
    let here = false;
    const end = (answer: Answer) => { clearTimeout(over); worker.terminate(); done(answer); }, over = setTimeout(() => end({ why: 'long' }), longest);
    worker.onmessage = ({ data }: MessageEvent<HeicReply>) => { if (data === 'here') here = true; else end(data); };
    // One that breaks off while it works has no memory left.
    worker.onerror = (e) => { e.preventDefault(); end({ why: here ? 'large' : 'code' }); };
    worker.postMessage(file);
  });
}
