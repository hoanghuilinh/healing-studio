// What the tests of Transparent background and of its pages share.
import { expect, type Page } from '@playwright/test';
import { live } from './live';
import { give } from './paste';

export const HREF = '/tools/transparent-background', stage = '[role=application]';
/** A picture drawn in the page: `draw` is code that has a 2D context `g`, on white unless it is to be see-through. */
export async function drawn(page: Page, name: string, width: number, height: number, draw: string, { type = 'image/png', clear = false } = {}) {
  const b64 = await page.evaluate(async ([width, height, draw, type, clear]) => {
    const c = Object.assign(document.createElement('canvas'), { width, height }), g = c.getContext('2d')!;
    if (!clear) { g.fillStyle = '#fff'; g.fillRect(0, 0, width, height); }
    new Function('g', draw)(g);
    return c.toDataURL(type, 0.92).split(',')[1];
  }, [width, height, draw, type, clear] as const);
  return { name, mimeType: type, buffer: Buffer.from(b64, 'base64') };
}
/** What is on the stage is what was asked for. */
export const ready = (page: Page) => expect(page.locator(`${stage}[aria-busy=false]`)).toBeVisible({ timeout: 20_000 });
export async function open(page: Page, width = 1280, height = 860) {
  await page.setViewportSize({ width, height });
  await page.goto(HREF);
  await live(page, stage);
  await ready(page);
}
export async function bring(page: Page, file: Awaited<ReturnType<typeof drawn>>) {
  await give(page, 'drop', [file]);
  await expect(page.getByText(`${file.name.replace(/\.\w+$/, '')}, `)).toBeAttached();
  await ready(page);
}
export async function save(page: Page, name: string | RegExp = 'Download') {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name, exact: true }).first().click()]);
  return { name: file.suggestedFilename(), data: Buffer.concat(await (await file.createReadStream()).toArray()) };
}
/** The pixels of a PNG. */
export async function pixels(page: Page, png: Buffer) {
  expect(png.toString('hex', 0, 8)).toBe('89504e470d0a1a0a');
  const { width, height, b64 } = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const { naturalWidth: width, naturalHeight: height } = img, g = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0);
    const { data } = g.getImageData(0, 0, width, height); let s = ''; for (let i = 0; i < data.length; i += 32768) s += String.fromCharCode(...data.subarray(i, i + 32768));
    return { width, height, b64: btoa(s) };
  }, png.toString('base64'));
  const data = Buffer.from(b64, 'base64');
  return { width, height, data, at: (x: number, y: number) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)] };
}
export const chip = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true });
