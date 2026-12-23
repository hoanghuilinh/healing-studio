import { crc32, deflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { SAMPLE, SAMPLE_CODES } from '../src/data/qr-sample';
import { encode } from '../src/tools/qr-code/encode';
import type { Pixels } from '../src/tools/qr-code/read';
import { pageErrors, refusals } from './errors';
import { photo, type Shot } from './photo';
import { readPixels } from './read-qr';
import { settled } from './settled';

// The page that reads codes, and the button in the tool that does. The reader by itself: qr-read.spec.ts; what is said about a code: qr-meaning.spec.ts.

const HERE = '/tools/qr-code/qr-code-scanner', LINK = 'https://garden-cafe.example/menu', WIFI = 'WIFI:T:WPA;S:Garden Cafe;P:lemon-tree-4410;;';
const live = (page: Page, selector: string) => page.waitForFunction((s) => Object.keys(document.querySelector(s) ?? {}).some((k) => k.startsWith('__react')), selector);
async function open(page: Page) {
  await settled(page);
  await page.goto(HERE);
  await live(page, 'input[aria-label="A picture with a QR code"]');
}
const scanner = (page: Page) => page.getByRole('region', { name: 'Scanner' }), status = (page: Page) => scanner(page).getByRole('status').first(), codes = (page: Page) => page.getByRole('list', { name: 'Codes in the picture' }).locator('> li');
/** What the codes do, one after the other: until then those of the picture before may still be there. */
const reads = (page: Page, ...says: string[]) => expect(codes(page).getByRole('heading')).toHaveText(says, { timeout: 20_000 });

function png({ data, width, height }: Pixels): Buffer {
  const chunk = (type: string, body: Buffer) => { const all = Buffer.concat([Buffer.from(type), body]), long = Buffer.alloc(4), sum = Buffer.alloc(4); long.writeUInt32BE(body.length); sum.writeUInt32BE(crc32(all)); return Buffer.concat([long, all, sum]); };
  const head = Buffer.alloc(13), rows = Buffer.alloc((width * 4 + 1) * height);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 6], 8);
  for (let y = 0; y < height; y++) rows.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
/** A picture of a code with this text, as somebody takes it by hand. */
const picture = (text: string, shot: Shot = { blur: 0.45, turned: [14, -18, 9] }, name = 'photo.png') => ({ name, mimeType: 'image/png', buffer: png(photo(encode(text, 'M')!, shot)) });
const choose = (page: Page, file: ReturnType<typeof picture>) => page.getByLabel('A picture with a QR code').setInputFiles(file);
/** The same dropped on the page, or pasted into it. */
const give = (page: Page, how: 'drop' | 'paste', { name, mimeType, buffer }: ReturnType<typeof picture>) => page.evaluate(([how, name, type, b64]) => {
  const file = new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name, { type }), data = new DataTransfer();
  data.items.add(file);
  const on = { bubbles: true, cancelable: true }, event = how === 'drop' ? new DragEvent('drop', { dataTransfer: data, ...on }) : new ClipboardEvent('paste', { clipboardData: data, ...on });
  // Firefox gives an event made by a script no files.
  if (event instanceof ClipboardEvent && !event.clipboardData?.files.length) Object.defineProperty(event, 'clipboardData', { value: data });
  document.body.dispatchEvent(event);
}, [how, name, mimeType, buffer.toString('base64')] as const);

test('qr scanner: the picture it begins with is read as the page says', async ({ page, browserName }) => {
  const errors = pageErrors(page), refused = refusals(page);
  await open(page);
  await expect(status(page)).toHaveText('A sample with two codes. Choose a picture to read yours.');
  const said = await codes(page).allInnerTexts(), frames = () => scanner(page).locator('svg polygon').evaluateAll((all) => all.map((p) => p.getAttribute('points')!.split(/[ ,]+/).map(Number))), before = await frames();
  expect(said).toHaveLength(SAMPLE_CODES.length);
  const file = await page.request.get(SAMPLE.src);
  await choose(page, { name: 'sample-codes.webp', mimeType: 'image/webp', buffer: await file.body() });
  await expect(status(page)).toHaveText('2 QR codes in this picture');
  // Browsers open a WebP a little differently, and then not as many pieces need repair.
  const plain = (all: string[]) => (browserName === 'chromium' ? all : all.map((t) => t.replace(/\d+ of its pieces had to be repaired|Nothing had to be repaired/, '')));
  expect(plain(await codes(page).allInnerTexts())).toEqual(plain(said));
  const after = await frames();
  expect(after.length).toBe(before.length);
  after.forEach((p, i) => p.forEach((n, k) => expect(Math.abs(n - before[i][k]), `frame ${i}`).toBeLessThan(SAMPLE.width / 200)));
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr scanner: takes a picture that is chosen, dropped or pasted, and says where there is no code', async ({ page }) => {
  const errors = pageErrors(page), refused = refusals(page), outside: string[] = [];
  await open(page);
  page.on('request', (r) => { if (r.method() !== 'GET' || !/^(blob:|data:|https?:\/\/(127\.0\.0\.1|localhost)[:/])/.test(r.url())) outside.push(`${r.method()} ${r.url()}`); });
  await choose(page, picture(LINK));
  await expect(status(page)).toHaveText('1 QR code in this picture');
  await reads(page, 'Opens garden-cafe.example');
  await give(page, 'drop', picture(WIFI, { blur: 0.35, shade: 0.35, turned: [-10, 12, 200] }));
  await reads(page, 'Joins the Wi-Fi Garden Cafe');
  await give(page, 'paste', picture('Hello from the clipboard'));
  await reads(page, 'Shows a text');
  // Without a code there is advice instead of a list, and a file that is no picture leaves things as they are.
  const empty = { name: 'wall.png', mimeType: 'image/png', buffer: png(photo({ size: 21, dark: new Uint8Array(441) })) };
  await choose(page, empty);
  await expect(status(page)).toHaveText('No QR code found in this picture');
  await expect(codes(page)).toHaveCount(0);
  await expect(scanner(page).getByText('All three corner squares have to be in the picture, whole.')).toBeVisible();
  await choose(page, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') });
  await expect(status(page)).toHaveText('Use a PNG, JPG, WebP, AVIF, GIF or SVG file');
  // The last one counts, whichever is read first.
  await Promise.all([choose(page, picture(LINK, { px: 14, blur: 0.4, noise: 14 })), choose(page, picture('The second one'))]);
  await reads(page, 'Shows a text');
  await expect(codes(page).getByText('The second one')).toBeVisible();
  await page.waitForTimeout(800);
  await expect(codes(page).getByText('The second one')).toBeVisible();
  // It was read here: nothing was sent, and nothing in the code was opened or asked for.
  expect(outside).toEqual([]);
  expect(page.context().pages()).toHaveLength(1);
  expect(new URL(page.url()).pathname).toBe(HERE);
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr scanner: what is in a code can be copied, a key only when asked for, and a link says where it goes', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { const kept: string[] = (window as unknown as { kept: string[] }).kept = []; navigator.clipboard.writeText = async (t: string) => void kept.push(t); });
  const kept = () => page.evaluate(() => (window as unknown as { kept: string[] }).kept);
  await choose(page, picture(WIFI));
  await reads(page, 'Joins the Wi-Fi Garden Cafe');
  await page.getByRole('button', { name: 'Copy: Password' }).click();
  await expect(codes(page).getByRole('status')).toHaveText('Password copied');
  await page.getByRole('button', { name: 'Copy all' }).click();
  await expect(codes(page).getByRole('status')).toHaveText('All of it copied');
  expect(await kept()).toEqual(['lemon-tree-4410', WIFI]);
  await expect(page.getByRole('link', { name: 'Open link' })).toHaveCount(0);

  const trap = 'https://yourbank.com.m7x.example/login';
  await choose(page, picture(trap));
  await reads(page, 'Opens yourbank.com.m7x.example');
  const go = page.getByRole('link', { name: 'Open link' });
  await expect(go).toHaveAttribute('href', trap);
  await expect(go).toHaveAttribute('target', '_blank');
  await expect(go).toHaveAttribute('rel', /noopener noreferrer/);
  await expect(codes(page).getByText('this site belongs to m7x.example, whatever stands in front of it')).toBeVisible();
  await expect(codes(page).locator('dd').first().locator('strong')).toHaveText('m7x.example');

  await choose(page, picture('otpauth://totp/Example:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example'));
  await reads(page, 'Adds Example to the app that makes your sign-in codes');
  await expect(codes(page).getByText('Whoever has this code can make the same sign-in codes as you.')).toBeVisible();
  await expect(codes(page).getByText('JBSWY3DPEHPK3PXP')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Make it again' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Show it' }).click();
  await expect(codes(page).getByText('JBSWY3DPEHPK3PXP', { exact: true })).toBeVisible();
});

test('qr scanner: makes a code again in the tool, and the password travels in the tab only', async ({ page }) => {
  const errors = pageErrors(page);
  await open(page);
  await choose(page, picture(WIFI, { blur: 0.55, moved: [0.8, 30], turned: [18, 12, -20] }));
  await reads(page, 'Joins the Wi-Fi Garden Cafe');
  const again = page.getByRole('link', { name: 'Make it again' }), address = (await again.getAttribute('href'))!;
  expect(Buffer.from(address.split('#s=')[1], 'base64url').toString() + address).not.toContain('lemon');
  await again.click();
  await page.waitForURL('**/tools/qr-code');
  await expect(page.getByLabel('Name of the network')).toHaveValue('Garden Cafe');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('lemon-tree-4410');
  await expect(page.getByRole('img', { name: 'QR code. Joins the Wi-Fi Garden Cafe' })).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain('lemon');
  expect(errors).toEqual([]);
});

test('qr scanner: only its own page may ask for the camera', async ({ page, request }) => {
  for (const path of ['/', '/tools/qr-code', '/tools/qr-code/wifi-qr-code', '/privacy']) expect((await request.get(path)).headers()['permissions-policy'], path).toBe('camera=(), microphone=(), geolocation=()');
  expect((await request.get(HERE)).headers()['permissions-policy']).toBe('camera=(self), microphone=(), geolocation=()');
  await page.goto('/privacy');
  await expect(page.getByText('One page can use your camera, the one that reads QR codes, and only once you press its button.')).toBeVisible();
});

/** A film in place of a camera: a wall, and after a while a code in front of it. */
const film = (page: Page, text: string, after: number) => {
  const { data, width, height } = photo(encode(text, 'M')!, { px: 9, turned: [10, -12, 6] });
  return page.addInitScript(([rgba, width, height, after]) => {
    const w = window as unknown as { tracks: MediaStreamTrack[]; asked: MediaStreamConstraints[] };
    w.tracks = [];
    w.asked = [];
    MediaDevices.prototype.getUserMedia = async (asked) => {
      w.asked.push(asked!);
      const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }), g = c.getContext('2d')!, code = Object.assign(document.createElement('canvas'), { width, height }), start = performance.now();
      code.getContext('2d')!.putImageData(new ImageData(Uint8ClampedArray.from(atob(rgba), (s) => s.charCodeAt(0)), width, height), 0, 0);
      const draw = () => { g.fillStyle = '#A8A092'; g.fillRect(0, 0, 1280, 720); if (performance.now() - start > after) g.drawImage(code, 400, 100, 520, 520); };
      draw();
      setInterval(draw, 60);
      const stream = c.captureStream(20);
      w.tracks.push(...stream.getTracks());
      return stream;
    };
  }, [Buffer.from(data as Uint8ClampedArray).toString('base64'), width, height, after] as const);
};
const tracks = (page: Page) => page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map((t) => t.readyState));

test('qr scanner: the camera goes on when asked, and off as soon as a code is read or nobody looks', async ({ page }) => {
  const errors = pageErrors(page);
  await film(page, LINK, 900);
  await open(page);
  expect(await tracks(page)).toEqual([]);
  await page.getByRole('button', { name: 'Use the camera' }).click();
  await expect(status(page)).toHaveText('Hold a QR code in front of the camera');
  await expect(page.getByLabel('What the camera sees')).toBeVisible();
  await expect(status(page)).toHaveText('1 QR code in this picture', { timeout: 20_000 });
  await reads(page, 'Opens garden-cafe.example');
  await expect(page.locator('video')).toHaveCount(0);
  expect(await tracks(page)).toEqual(['ended']);
  expect(await page.evaluate(() => (window as unknown as { asked: MediaStreamConstraints[] }).asked[0])).toMatchObject({ video: { facingMode: { ideal: 'environment' } } });
  // Stopped by hand; by another window in front; by a picture that is dropped meanwhile.
  const on = async () => { await page.getByRole('button', { name: 'Use the camera' }).click(); await expect.poll(async () => (await tracks(page)).at(-1)).toBe('live'); };
  await on();
  await page.getByRole('button', { name: 'Stop the camera' }).click();
  await expect.poll(async () => (await tracks(page)).at(-1)).toBe('ended');
  await on();
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });
  await expect.poll(async () => (await tracks(page)).at(-1)).toBe('ended');
  await on();
  // Large enough to take longer than the camera needs for one look.
  await give(page, 'drop', picture('Instead of the camera', { px: 13, blur: 0.4 }));
  await expect(codes(page).getByText('Instead of the camera')).toBeVisible();
  expect(await tracks(page)).toEqual(['ended', 'ended', 'ended', 'ended']);
  expect(errors).toEqual([]);
});

test('qr scanner: says what to do when there is no camera, or it may not be used', async ({ page }) => {
  await page.addInitScript(() => { MediaDevices.prototype.getUserMedia = async () => { throw new DOMException('no', (window as unknown as { why: string }).why); }; });
  await open(page);
  for (const [why, says] of [['NotAllowedError', 'Your browser may not use the camera here.'], ['NotFoundError', 'There is no camera here.'], ['NotReadableError', 'Another app is using the camera.'], ['AbortError', 'The camera did not start.']]) {
    await page.evaluate((why) => { (window as unknown as { why: string }).why = why; }, why);
    await page.getByRole('button', { name: 'Use the camera' }).click();
    await expect(status(page)).toContainText(says);
    await expect(page.getByLabel('What the camera sees')).toHaveCount(0);
    // The way with a picture is still there.
    await choose(page, picture(LINK));
    await reads(page, 'Opens garden-cafe.example');
    await expect(status(page)).toHaveText('1 QR code in this picture');
  }
});

test('qr scanner: whoever comes from another page of the site can use the camera too', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium keeps the rules of the first page');
  await film(page, LINK, 0);
  await page.goto('/tools/qr-code/qr-code-no-expiration');
  await page.getByRole('link', { name: 'QR code scanner' }).first().click();
  await page.waitForURL(`**${HERE}`);
  await live(page, 'input[aria-label="A picture with a QR code"]');
  const allowed = () => page.evaluate(() => (document as unknown as { featurePolicy: { allowsFeature: (what: string) => boolean } }).featurePolicy.allowsFeature('camera'));
  expect(await allowed()).toBe(false);
  await page.getByRole('button', { name: 'Use the camera' }).click();
  // The page loads once more, and goes on by itself.
  await reads(page, 'Opens garden-cafe.example');
  expect(await allowed()).toBe(true);
});

test('qr code: the tool takes over what is in another code', async ({ page }) => {
  const errors = pageErrors(page);
  await page.goto('/tools/qr-code');
  await expect(page.getByRole('button', { name: 'From another code' })).toBeVisible();
  const tell = page.locator('[data-sonner-toast]').first(), drawn = async () => { const c = await page.getByRole('main').getByRole('img').first().screenshot({ scale: 'css' }); return c.length > 0; };
  await choose(page, picture(WIFI));
  await expect(tell).toHaveText('Taken over: Joins the Wi-Fi Garden Cafe');
  await expect(page.getByLabel('Name of the network')).toHaveValue('Garden Cafe');
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('lemon-tree-4410');
  await expect(page.getByRole('group', { name: 'Kind of content' }).getByRole('button', { name: 'Wi-Fi', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await drawn()).toBe(true);
  // One step back brings back what was there.
  await page.waitForTimeout(450);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('group', { name: 'Kind of content' }).getByRole('button', { name: 'Link', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await choose(page, picture('otpauth://totp/Example:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example'));
  await expect(tell).toContainText('This code is a key, and those are not made again.');
  await expect(page.getByRole('group', { name: 'Kind of content' }).getByRole('button', { name: 'Link', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await choose(page, { name: 'wall.png', mimeType: 'image/png', buffer: png(photo({ size: 21, dark: new Uint8Array(441) })) });
  await expect(tell).toContainText('No QR code found in this picture.');
  expect(errors).toEqual([]);
});

test('qr scanner: the pictures of this file are read by another program as well', () => {
  for (const text of [LINK, WIFI]) { const { data, width, height } = photo(encode(text, 'M')!, { px: 5, blur: 0.2, noise: 2, turned: [4, -6, 3] }); expect(readPixels(data, width, height)).toBe(text); }
});
