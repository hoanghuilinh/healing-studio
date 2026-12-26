import type { Page } from '@playwright/test';

/** What is on screen, in pixels of the device: `k` of them to one of the page. */
export interface Shot { w: number; h: number; k: number; at: (x: number, y: number) => number[] }

/** `wide`: only that much of it, from the left. */
export async function shot(page: Page, scale: 'css' | 'device' = 'css', wide = page.viewportSize()!.width): Promise<Shot> {
  const png = (await page.screenshot({ scale, clip: { x: 0, y: 0, width: wide, height: page.viewportSize()!.height } })).toString('base64');
  const [w, h, bytes] = await page.evaluate(async (src) => {
    const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d')!; x.drawImage(i, 0, 0);
    const { data } = x.getImageData(0, 0, c.width, c.height);
    let s = ''; for (let k = 0; k < data.length; k += 0x8000) s += String.fromCharCode(...data.subarray(k, k + 0x8000));
    return [c.width, c.height, btoa(s)] as const;
  }, png);
  const data = Buffer.from(bytes, 'base64');
  return { w, h, k: w / wide, at: (x, y) => { const i = (Math.round(y) * w + Math.round(x)) * 4; return [data[i], data[i + 1], data[i + 2]]; } };
}

/** The largest difference between two colors, in one of red, green and blue. */
export const far = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
export const asUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
