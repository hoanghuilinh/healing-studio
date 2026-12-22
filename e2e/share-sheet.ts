import type { Page } from '@playwright/test';

export interface Shared { name: string; type: string; size: number }
interface Sheet { shared: Shared[][]; refuse: string }

/** Stands in for a phone or tablet with a share sheet, which no browser under test has. Call it before goto. */
export const shareSheet = (page: Page) => page.addInitScript(() => {
  const media = window.matchMedia.bind(window), sheet = window as unknown as Sheet;
  window.matchMedia = (q) => media(q === '(pointer: coarse)' ? 'all' : q);
  Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
  sheet.shared = [];
  sheet.refuse = '';
  navigator.canShare = (d) => !!d?.files?.length;
  navigator.share = async (d) => {
    const why = sheet.refuse;
    sheet.refuse = '';
    if (why) throw new DOMException('refused', why);
    sheet.shared.push(d!.files!.map((f) => ({ name: f.name, type: f.type, size: f.size })));
  };
});

/** What reached the sheet, one list for each time it opened. */
export const shared = (page: Page) => page.evaluate(() => (window as unknown as Sheet).shared);

/** The next time, the sheet does not open: 'NotAllowedError' (too long after the tap), 'AbortError' (closed). */
export const refuse = (page: Page, why: string) => page.evaluate((w) => { (window as unknown as Sheet).refuse = w; }, why);
