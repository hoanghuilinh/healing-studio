import { expect, test, type Locator, type Page } from '@playwright/test';
import { inLatin, letterOf } from '../src/lib/typed';
import { said, type Kind } from '../src/tools/qr-code/words';
import { readWidths } from '../src/tools/image-compressor/widths';
import { pageErrors } from './errors';
import { live } from './live';
import { shot } from './shot';
import { translate } from './translate';

// The site is in English, and the people in front of it write in every script, on every keyboard, or read it translated.

test('numbers, colors and addresses are understood in the signs of any keyboard', () => {
  // Every digit that Unicode has, against what sorts numbers in the browser itself.
  const sorts = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }), wrong: string[] = [];
  let many = 0;
  for (let at = 0x80; at < 0x20000; at++) {
    const d = String.fromCodePoint(at);
    if (/\p{Nd}/u.test(d) && ++many && (!/^\d$/.test(inLatin(d)) || sorts.compare(inLatin(d), d))) wrong.push(`${at.toString(16)} ${d}: ${inLatin(d)}`);
  }
  expect(wrong).toEqual([]);
  expect(many).toBeGreaterThan(600);
  for (const [typed, plain] of [
    ['１６．５', '16.5'], ['＃ＦＦ００ａａ', '#FF00aa'], ['ー５', '-5'], ['−2,5', '-2,5'], ['١٦٫٥', '16.5'], ['۱۲٬۵۰۰', '12,500'], ['१६', '16'], ['ｒｇｂ（５９　９１　２５５）', 'rgb(59 91 255)'], ['\u202a+971 50 123 4567\u202c', '+971 50 123 4567'], ['rgb(1 2 3)', 'rgb(1 2 3)'],
  ]) expect(inLatin(typed), typed).toBe(plain);
  expect(readWidths('６４０、 ١٢٨٠', { min: 16, max: 6000 })).toEqual([640, 1280]);

  const code = (kind: Kind, words: Record<string, string>, password = '') => said({ kind, words, lock: 'WPA', hidden: false }, password).text;
  expect(code('phone', { number: '\u202a+٩٧١ ٥٠ ١٢٣ ٤٥٦٧\u202c' })).toBe('tel:+971501234567');
  expect(code('sms', { smsto: '+９１ ９８７６５ ４３２１０', sms: '१० बजे' })).toBe('SMSTO:+919876543210:१० बजे');
  expect(code('chat', { chatwith: '+۹۸ ۹۱۲ ۳۴۵ ۶۷۸۹' })).toBe('https://wa.me/989123456789');
  expect(code('contact', { first: 'Mai', tel: '+٢٠ ١٠ ١٢٣٤ ٥٦٧٨', mail: 'ｍａｉ＠ｅｘａｍｐｌｅ．ｃｏｍ' })).toMatch(/TEL;TYPE=CELL:\+201012345678\r\nEMAIL:mai@example\.com\r\n/);
  // Copied out of a chat, with something at the end that nobody sees.
  expect(code('email', { to: 'mai@example.com\u200b' })).toBe('mailto:mai@example.com');
  expect(code('link', { link: '\u200eexample.com/menu\u200b' })).toBe('https://example.com/menu');
  expect(code('link', { link: 'https://example.com/نمی\u200cخواهم' })).toBe(`https://example.com/${encodeURI('نمی\u200cخواهم')}`);
  // What is a name stays as it is written.
  expect(code('wifi', { network: 'Ｃａｆｅ１２' }, '１２３４５６７８')).toBe('WIFI:T:WPA;S:Ｃａｆｅ１２;P:１２３４５６７８;;');
});

/** A key as the browser reports it, where the keyboard writes another script. */
const key = (page: Page, key: string, code: string, keyCode: number, held = false) => page.evaluate(([key, code, keyCode, held]) => {
  const e = new KeyboardEvent('keydown', { key, code, ctrlKey: held, bubbles: true, cancelable: true });
  Object.defineProperty(e, 'keyCode', { value: keyCode });
  document.activeElement!.dispatchEvent(e);
}, [key, code, keyCode, held] as const);

test('the shortcuts work on a keyboard without Latin letters', async ({ page }) => {
  // Russian, Greek and Hebrew as Chromium says it; Arabic as Firefox does where there is no other keyboard; a German Z is where the Y is elsewhere.
  for (const [key, code, keyCode, is] of [['я', 'KeyZ', 90, 'z'], ['ζ', 'KeyZ', 90, 'z'], ['ז', 'KeyZ', 90, 'z'], ['ئ', 'KeyZ', 0, 'z'], ['z', 'KeyY', 90, 'z'], ['Z', 'KeyZ', 90, 'z'], [' ', 'Space', 32, 'space']] as const) expect(letterOf({ key, code, keyCode }), key).toBe(is);

  await page.goto('/tools/loader');
  await live(page, 'main button');
  const hop = page.getByRole('button', { name: 'Hop', exact: true });
  await hop.click();
  await expect(hop).toHaveAttribute('aria-pressed', 'true');
  await key(page, 'я', 'KeyZ', 90, true);
  await expect(hop).toHaveAttribute('aria-pressed', 'false');
  await key(page, 'ى', 'KeyY', 0, true);
  await expect(hop).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/tools/gradient');
  await live(page, 'main button');
  await key(page, 'л', 'KeyK', 75, true);
  await expect(page.getByRole('combobox', { name: 'Search styles, palettes and actions' })).toBeVisible();
});

test('Enter that takes a word out of an input method is not one for the page', async ({ page, browserName }) => {
  const errors = pageErrors(page);
  await page.goto('/tools/type-scale/px-to-rem');
  const main = page.getByRole('main'), field = main.getByRole('spinbutton').first(), rem = main.locator('output').first();
  await live(page, 'main input');
  if (browserName === 'chromium') {
    // Written as the system does it: the word stands in the field, and Enter takes it.
    const system = await page.context().newCDPSession(page), one = { type: 'rawKeyDown', windowsVirtualKeyCode: 229 } as const;
    await field.focus();
    for (const text of ['１', '１８']) { await system.send('Input.dispatchKeyEvent', { ...one, key: 'Process' }); await system.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length }); await expect(field).toHaveValue(text); }
    await system.send('Input.dispatchKeyEvent', { ...one, key: 'Enter' });
    await system.send('Input.insertText', { text: '１８' });
  } else { await field.fill('１８'); await key(page, 'Enter', 'Enter', 229); }
  await expect(field).toHaveValue('１８');
  await expect(rem).toHaveText('1.125rem');
  await field.press('Enter');
  await expect(field).toHaveValue('18');

  await page.goto('/tools/gradient');
  await live(page, 'main button');
  await page.locator('body').press('ControlOrMeta+k');
  const search = page.getByRole('combobox', { name: 'Search styles, palettes and actions' });
  await search.fill('silk');
  await key(page, 'Enter', 'Enter', 229);
  await expect(search).toBeVisible();
  await search.press('Enter');
  await expect(search).toHaveCount(0);
  await expect(page.getByRole('main').getByText('Silk · 4 colors', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

/** Where the words of a field stand: 0 is its left end, 1 its right one. */
async function middle(page: Page, field: Locator) {
  await field.blur();
  const box = (await field.boundingBox())!, { at, k } = await shot(page), ground = at((box.x + 6) * k, (box.y + box.height / 2) * k);
  let sum = 0, many = 0;
  for (let y = box.y + 8; y < box.y + box.height - 8; y++) for (let x = box.x + 8; x < box.x + box.width - 8; x++) if (Math.abs(at(x * k, y * k)[1] - ground[1]) > 60) { sum += (x - box.x) / box.width; many++; }
  return sum / many;
}

test('Arabic and Hebrew are written from the right, codes and numbers never', async ({ page }) => {
  await page.goto('/tools/css-gradient/gradient-text');
  await live(page, 'main input');
  const words = page.getByRole('textbox', { name: 'Your words' }), first = page.locator('main [data-gradient]').first();
  for (const [text, from] of [['مرحبا!', 'right'], ['שלום (1).', 'right'], ['Hello!', 'left'], ['+84 90 123', 'left']] as const) {
    await words.fill(text);
    await expect(first).toHaveText(text);
    const at = await middle(page, words);
    expect(from === 'right' ? at : 1 - at, text).toBeGreaterThan(0.6);
    expect(await first.evaluate((e) => getComputedStyle(e).direction), text).toBe(from === 'right' ? 'rtl' : 'ltr');
  }
});

test('a page translated into Arabic reads from the right, and nothing in it turns round that should not', async ({ page }) => {
  const errors = pageErrors(page);
  await page.goto('/tools/color-converter/hex-to-rgb');
  await live(page, 'main input');
  await translate(page, 'chrome');
  await expect(page.locator('main h1 font')).toHaveCount(1);
  // Google's translator says it on <html>, and leaves the direction of everything as it was.
  await page.evaluate(() => document.documentElement.classList.replace('translated-ltr', 'translated-rtl'));
  /** Whether the last sign of an element stands on the left of the first one, line for line. */
  const turned = (e: Locator) => e.evaluate((el) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), boxes: DOMRect[] = [], range = document.createRange();
    for (let t = walk.nextNode() as Text | null; t; t = walk.nextNode() as Text | null) for (let i = 0; i < t.length; i++) if (t.data[i].trim()) { range.setStart(t, i); range.setEnd(t, i + 1); boxes.push(range.getBoundingClientRect()); }
    const last = boxes.at(-1)!, line = boxes.filter((b) => Math.abs(b.top - last.top) < 8);
    return last.left < Math.min(...line.slice(0, -1).map((b) => b.left));
  });
  const main = page.getByRole('main'), sentence = main.locator('p:has(font)').filter({ hasText: /\.$/ }).first();
  expect(await turned(sentence)).toBe(true);
  for (const code of await main.locator('code:visible, output:visible').all()) expect(await turned(code), await code.innerText()).toBe(false);

  // Other translators turn every element that has words, and the sliders with them: those of the pages, and those of the tools.
  for (const path of ['shape/css-blob', 'loader']) {
    await page.goto(`/tools/${path}`);
    await live(page, 'main input[type=range]');
    await page.evaluate(() => { for (const e of document.querySelectorAll('body, body *')) if (!e.closest('svg')) (e as HTMLElement).dir = 'rtl'; });
    const slider = main.locator('input[type=range]').first(), track = main.locator('[data-slot=slider], input[type=range]').first();
    await track.scrollIntoViewIfNeeded();
    const share = () => slider.evaluate((e: HTMLInputElement) => (Number(e.value) - Number(e.min)) / (Number(e.max) - Number(e.min)));
    for (const to of [0.8, 0.2]) {
      const box = (await track.boundingBox())!;
      await page.mouse.click(box.x + box.width * to, box.y + box.height / 2);
      await expect.poll(async () => Math.abs(await share() - to), { message: `${path} at ${to}` }).toBeLessThan(0.12);
    }
  }
  expect(errors).toEqual([]);
});
