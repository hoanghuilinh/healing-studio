import { heicToPng, type Why } from './open';

/** The first word says that its code is there. */
export type HeicReply = 'here' | { png: Blob } | { why: Why };
const reply = (r: HeicReply) => (self as unknown as Worker).postMessage(r);

self.onmessage = async ({ data }: MessageEvent<Blob>) => { reply(await heicToPng(new Uint8Array(await data.arrayBuffer()))); };
reply('here');
