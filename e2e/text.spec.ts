import { expect, test, type Page } from '@playwright/test';
import { pieces, wrap } from '../src/lib/lines';

const title = (page: Page) => page.locator('input[maxlength="120"]').first();
const canvas = (page: Page) => page.locator('canvas').first();
/** How far the words reach: the first and last column with near-white pixels, 0 to 1. */
const reach = (page: Page) => canvas(page).evaluate((c: HTMLCanvasElement) => {
  const { width: w, height: h } = c, d = c.getContext('2d')!.getImageData(0, 0, w, h).data;
  let from = w, to = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (Math.min(d[i], d[i + 1], d[i + 2]) < 250) continue;
    const x = (i / 4) % w;
    from = Math.min(from, x); to = Math.max(to, x);
  }
  return [from / w, to / w];
});

async function open(page: Page) {
  await page.goto('/tools/screenshot');
  await page.getByRole('button', { name: 'Social image' }).click();
}

test('Vietnamese titles are drawn in one font', async ({ page }) => {
  await open(page);
  await title(page).fill('Đẹp, nhẹ, ổn định');
  // Once the font's Vietnamese part is in, any later drawing has it: the line must already be as wide as that.
  await page.evaluate(() => document.fonts.load(`700 40px ${getComputedStyle(document.body).fontFamily.split(',')[0]}`, 'Đẹp, nhẹ, ổn định'));
  await page.waitForTimeout(500);
  const [, shown] = await reach(page);
  await title(page).fill('Plain');
  await expect.poll(async () => (await reach(page))[1]).not.toBe(shown);
  await title(page).fill('Đẹp, nhẹ, ổn định');
  await page.waitForTimeout(500);
  // Letters from another font make the line about a twentieth narrower.
  expect(Math.abs((await reach(page))[1] - shown)).toBeLessThan(0.02);
});

test('long words and scripts without spaces stay inside the picture', async ({ page }) => {
  await open(page);
  for (const words of [
    'ブラウザだけで使える無料のデザインツールで美しいグラデーションを作成しましょう',
    'เครื่องมือออกแบบฟรีที่ทำงานในเบราว์เซอร์ของคุณโดยไม่ต้องติดตั้งอะไรเลย',
    'https://example.com/a-very-long-address-that-nobody-would-type-but-people-paste-all-the-time-into-boxes',
    'W'.repeat(120),
  ]) {
    await title(page).fill(words);
    await page.waitForTimeout(300);
    const [from, to] = await reach(page);
    expect(from, words).toBeGreaterThan(0.03);
    expect(to, words).toBeLessThan(0.97);
    expect(to, words).toBeGreaterThan(0.6);
  }
});

// French keyboards put such a space before a question mark: it once stood alone at the start of a line.
test('what comes along with a text out of a PDF is no letter, and no box on a picture', () => {
  const said = (text: string) => pieces(text).map((p) => p.text);
  expect(said('A docu\u0002ment, cop\ufffeied\u000bout\u0000 of a \u0007 PDF\ud83d')).toEqual(['A', 'document,', 'copied', 'out', 'of', 'a', 'PDF']);
  // Whole signs, and what joins or parts letters, stay.
  expect(said('👩\u200d💻 می\u200cخواهم co\u00adoperate')).toEqual(['👩\u200d💻', 'می\u200cخواهم', 'co\u00adoperate']);
});

test('words held together by a no-break space stay on one line', () => {
  const texts = (words: string) => pieces(words).map((p) => p.text), pen = { measureText: (words: string) => ({ width: words.length }) };
  expect(texts('Prêt\u00a0? Oui\u202f!')).toEqual(['Prêt\u00a0?', 'Oui\u202f!']);
  expect(wrap(pen, 'Only 12\u00a0MB left', 8)).toEqual(['Only', '12\u00a0MB', 'left']);
  expect(texts('東京\u00a05\u00a0月')).toEqual(['東京\u00a05\u00a0月']);
  // Text copied from another page can have nothing else between its words.
  expect(texts('A\u00a0whole\u00a0line\u00a0like\u00a0this')).toEqual(['A', 'whole', 'line', 'like', 'this']);
  expect(texts(' \u00a0 ')).toEqual([]);
});
