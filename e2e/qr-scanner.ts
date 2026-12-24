import { crc32, deflateSync } from 'node:zlib';
import { expect, type Page } from '@playwright/test';
import { encode } from '../src/tools/qr-code/encode';
import type { Pixels } from '../src/tools/qr-code/read';
import { photo, type Shot } from './photo';

// The two pages under /tools/qr-code that read codes: how a test gives one a picture, and what it says about it.

export const live = (page: Page, selector: string) => page.waitForFunction((s) => Object.keys(document.querySelector(s) ?? {}).some((k) => k.startsWith('__react')), selector);
export const scanner = (page: Page) => page.getByRole('region', { name: 'Scanner' });
export const status = (page: Page) => scanner(page).getByRole('status').first();
export const codes = (page: Page) => page.getByRole('list', { name: 'Codes in the picture' }).locator('> li');
/** The heading of each code, one after the other: until then those of the picture before may still be there. */
export const reads = (page: Page, ...says: string[]) => expect(codes(page).getByRole('heading')).toHaveText(says, { timeout: 20_000 });

export function png({ data, width, height }: Pixels): Buffer {
  const chunk = (type: string, body: Buffer) => { const all = Buffer.concat([Buffer.from(type), body]), long = Buffer.alloc(4), sum = Buffer.alloc(4); long.writeUInt32BE(body.length); sum.writeUInt32BE(crc32(all)); return Buffer.concat([long, all, sum]); };
  const head = Buffer.alloc(13), rows = Buffer.alloc((width * 4 + 1) * height);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 6], 8);
  for (let y = 0; y < height; y++) rows.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
/** The frame around each code: its corners, as parts of the picture. */
export const frames = (page: Page) => scanner(page).locator('svg[viewBox="0 0 1 1"] path[stroke="#2F5BFF"]').evaluateAll((all) => all.map((p) => p.getAttribute('d')!.match(/[\d.-]+/g)!.map(Number)));
export interface Given { name: string; mimeType: string; buffer: Buffer }
/** A picture of a code with this text, as somebody takes it by hand. */
export const picture = (text: string, shot: Shot = { blur: 0.45, turned: [14, -18, 9] }, name = 'photo.png'): Given => ({ name, mimeType: 'image/png', buffer: png(photo(encode(text, 'M')!, shot)) });
export const choose = (page: Page, file: Given) => page.getByLabel('A picture with a QR code').setInputFiles(file);
/** The same dropped on the page, or pasted into it. */
export const give = (page: Page, how: 'drop' | 'paste', { name, mimeType, buffer }: Given) => page.evaluate(([how, name, type, b64]) => {
  const file = new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name, { type }), data = new DataTransfer();
  data.items.add(file);
  const on = { bubbles: true, cancelable: true }, event = how === 'drop' ? new DragEvent('drop', { dataTransfer: data, ...on }) : new ClipboardEvent('paste', { clipboardData: data, ...on });
  // Firefox gives an event made by a script no files.
  if (event instanceof ClipboardEvent && !event.clipboardData?.files.length) Object.defineProperty(event, 'clipboardData', { value: data });
  document.body.dispatchEvent(event);
}, [how, name, mimeType, buffer.toString('base64')] as const);
/** What the page asks for or sends that is not a file of its own. */
export function outside(page: Page): string[] {
  const all: string[] = [];
  let own = ''; // Where the page itself came from: the first thing asked for.
  page.on('request', (r) => { const { protocol, origin } = new URL(r.url()); if (/^(blob|data):$/.test(protocol)) return; own ||= origin; if (r.method() !== 'GET' || origin !== own) all.push(`${r.method()} ${r.url()}`); });
  return all;
}
