import { gzipSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import { live } from './live';
import { paste } from './paste';

const pick = (page: Page, name: string, mimeType: string, text: string | Buffer) => page.locator('input[type=file]').first().setInputFiles({ name, mimeType, buffer: Buffer.from(text) });
/** Drops a file on the page, with the type the system gave it. */
const drop = (page: Page, name: string, type: string) => page.evaluate(([n, t]) => {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(new File(['not a picture'], n, { type: t }));
  window.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
}, [name, type]);

/** What is a quarter of the way in, where every disc is: it grows with the picture. */
const drawn = (page: Page, name: string, dark: boolean) => expect.poll(() => page.evaluate(() => {
  const c = document.querySelector('canvas[aria-label="Preview with effects"]') as HTMLCanvasElement;
  const [r, , , a] = c.getContext('2d')!.getImageData(Math.floor(c.width / 4), Math.floor(c.height / 2), 1, 1).data;
  return a < 200 ? 'nothing' : r < 128 ? 'dark' : 'light';
}), name).toBe(dark ? 'dark' : 'light');

test('adding pictures: SVG icons open large, also without a namespace or a size', async ({ page }) => {
  await page.goto('/tools/image-effects');
  const disc = (as: string, dark: boolean) => `<${as} cx="12" cy="12" r="9" fill="${dark ? '#111111' : '#EEEEEE'}"/>`;
  let dark = false; // One is dark and the next one light, so that the one before will not do.
  for (const [name, open, size] of [
    ['copied', '<svg viewBox="0 0 24 24">', '1024×1024'],
    ['linked', '<svg viewBox="0 0 24 24"><defs><path id="a" d="M0 0h1"/></defs><use xlink:href="#a"/>', '1024×1024'],
    // As a page may write it, though no file may.
    ['loose', '<svg viewBox="0 0 24 24" width=24 height=24 class=icon hidden :class="big" @click="go" x-on:click.once="go"><title>Ring &nbsp; & more</title><sketch:page/>', '1024×1024'],
    ['late', '\n  <?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">', '1024×1024'],
    ['em', '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 48 24">', '1024×512'],
    ['small', '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">', '1024×1024'],
    ['large', '<svg xmlns="http://www.w3.org/2000/svg" width="800px" height="600px" viewBox="0 0 24 18">', '800×600'],
    // Inkscape and CorelDRAW count in millimeters, potrace in points.
    ['paper', '<svg xmlns="http://www.w3.org/2000/svg" width="5cm" height="25mm" viewBox="0 0 48 24">', '1024×512'],
    ['poster', '<svg xmlns="http://www.w3.org/2000/svg" width="10in" height="720pt" viewBox="0 0 24 24">', '960×960'],
  ]) {
    dark = !dark;
    await pick(page, `${name}.svg`, 'image/svg+xml', `${open}${disc('circle', dark)}</svg>`);
    await expect(page.getByText(`${name}, ${size}.`)).toBeVisible();
    await drawn(page, name, dark);
  }
  // With a prefix before the name of every part.
  await pick(page, 'prefixed.svg', 'image/svg+xml', `<s:svg xmlns:s="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${disc('s:circle', !dark)}</s:svg>`);
  await expect(page.getByText('prefixed, 1024×1024.')).toBeVisible();
  await drawn(page, 'prefixed', !dark);
  // Mirrored on a site with icons, which says so on the drawing itself, where Safari does not look: what was on the right is on the left.
  await pick(page, 'mirrored.svg', 'image/svg+xml', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="800px" height="800px" transform="matrix(-1, 0, 0, 1, 0, 0)"><path d="M12 0h12v24H12z" fill="${dark ? '#111111' : '#EEEEEE'}"/></svg>`);
  await expect(page.getByText('mirrored, 800×800.')).toBeVisible();
  await drawn(page, 'mirrored', dark);
});

// As drawing programs write them. One word too many in a stylesheet once took all colors of a drawing with it, and it opened black.
test('adding pictures: the SVG of a drawing program keeps its colors, whatever it was written in', async ({ page }) => {
  await page.goto('/tools/image-effects');
  const file = (style: string, first = '') => `${first}<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 24 24"><style type="text/css"><![CDATA[${style} .a{fill:#EEEEEE}]]></style><path d="M0 0h24v24H0z" fill="#111111"/><circle class="a" cx="12" cy="12" r="9"/></svg>`;
  const wide = `<?xml version="1.0" encoding="UTF-16"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n`;
  for (const [name, text] of [
    ['a font of Google', file(`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');`)],
    ['a font from a file', file('@font-face{font-family:Logo;src:url("fonts/logo.woff2") format("woff2")}')],
    ['a font in it', file('@font-face{font-family:Logo;src:url(data:font/woff2;base64,d09GMgABAAAAAA==)}')],
    ['a picture from outside', file('.b{background:url( https://example.com/a.png )}')],
    ['CorelDRAW', Buffer.from(`\ufeff${file('', wide)}`, 'utf16le')],
    ['packed', gzipSync(file(''))],
  ] as const) {
    await page.reload();
    await (name === 'packed' ? pick(page, `${name}.svgz`, 'image/svg+xml-compressed', text) : pick(page, `${name}.svg`, 'image/svg+xml', text));
    await expect(page.getByText(`${name}, 600×600.`)).toBeVisible();
    await drawn(page, name, false);
  }
});

// What is made with a picture is seen on other devices, so it does not go by the one it is made on.
test('adding pictures: an SVG looks the same on a device that is set to dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/tools/image-effects');
  const file = (style: string, fill = '', more = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"${more}><style>${style}</style><circle cx="12" cy="12" r="9"${fill}/></svg>`;
  for (const [name, dark, text] of [
    ['a favicon', true, file('circle{fill:#111111}@media (prefers-color-scheme: dark){circle{fill:#EEEEEE}}')],
    ['only for light', false, file('circle{fill:#111111}@media screen and (prefers-color-scheme:light){circle{fill:#EEEEEE}}')],
    ['an icon', true, file('', ' fill="currentColor"')],
    ['two in one', false, file(':root{color-scheme:light dark}circle{fill:light-dark(#EEEEEE,#111111)}')],
    ['hidden in its page', true, file('', ' fill="#111111"', ' style="display:none"')],
  ] as const) {
    await pick(page, `${name}.svg`, 'image/svg+xml', text);
    await expect(page.getByText(`${name}, 1024×1024.`)).toBeVisible();
    await drawn(page, name, dark);
  }
});

test('adding pictures: what an SVG has and no picture can hold is said', async ({ page }) => {
  await page.goto('/tools/image-effects');
  const said = page.locator('[data-sonner-toast]').filter({ hasText: 'left out' }), words = '<foreignObject width="24" height="9"><div xmlns="http://www.w3.org/1999/xhtml">Start</div></foreignObject>';
  const file = (inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 24 24"><rect width="24" height="24" fill="#eee"/>${inside}</svg>`;
  for (const [name, says, inside] of [
    ['diagrams', '', `<switch>${words}<text y="9">Start</text></switch>`], // with plain words beside them
    ['Mermaid', 'The words in this SVG are left out', words],
    ['Illustrator', 'A picture in this SVG is only a link', '<image width="24" height="24" xlink:href="Links/photo.jpg"/>'],
  ]) {
    await page.reload();
    await pick(page, `${name}.svg`, 'image/svg+xml', file(inside));
    await expect(page.getByText(`${name}, 1024×1024.`)).toBeVisible();
    if (says) await expect(said).toContainText(says); else await expect(said).toHaveCount(0);
  }
});

test('adding pictures: a file that cannot be used says why', async ({ page }) => {
  for (const [name, type, message] of [
    ['notes.pdf', 'application/pdf', /Use a PNG, JPG/],
    ['IMG_0001.HEIC', '', /could not be opened/], // by its name alone
    ['broken.png', 'image/png', /could not be opened/],
  ] as const) {
    await page.goto('/tools/screenshot');
    await page.locator('input[type=file]').waitFor({ state: 'attached' });
    await drop(page, name, type);
    await expect(page.locator('[data-sonner-toast]').filter({ hasText: message }), name).toBeVisible();
  }
});

// "Copy as SVG" in Figma and the copy button of an icon site hand over the code of the drawing, as words.
test('adding pictures: the code of an SVG can be pasted', async ({ page }) => {
  const code = (color: string) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">\n<circle cx="12" cy="12" r="9" fill="${color}"/>\n</svg>\n`;
  await page.goto('/tools/image-effects');
  await live(page, 'aside button');
  await paste(page, code('#111111'));
  await expect(page.getByText('image, 1024×1024.')).toBeVisible();
  await drawn(page, 'pasted', true);
  await paste(page, `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Made by hand -->\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n${code('#EEEEEE')}`);
  await drawn(page, 'with a head', false);
  // Other words are none.
  await paste(page, `See <svg></svg>, and ${code('#111111')}`);
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
  await drawn(page, 'words', false);

  // Tools that read colors out of words go on doing so, but where a picture is asked for it is one.
  await page.goto('/tools/contrast-checker#picture');
  await live(page, 'aside button');
  await paste(page, code('#111111'));
  await expect(page.getByText('image, 1024×1024.')).toBeVisible();
  await page.goto('/tools/color-converter');
  await live(page, 'aside button');
  await paste(page, code('#3366CC'));
  await expect(page.getByRole('main')).toContainText('#3366CC');
  await expect(page.getByText('image.svg')).toHaveCount(0);
});

// Firefox hands over the address of a picture that is dragged out of another page, and then opens it in place of this one.
test('what is dragged in from another page does not take the place of the tool', async ({ page }) => {
  /** Whether the page keeps the browser from doing its own. */
  const kept = (type: string, words: string, on = 'body') => page.evaluate(([type, words, on]) => {
    const dataTransfer = new DataTransfer(), at = document.querySelector(on)!;
    dataTransfer.setData(type, words);
    return ['dragover', 'drop'].map((name) => !at.dispatchEvent(new DragEvent(name, { dataTransfer, bubbles: true, cancelable: true })));
  }, [type, words, on]);
  const says = page.locator('[data-sonner-toast]'), LINK = 'That was only a link. Save the file first, then drop it here.';
  for (const tool of ['logo-intro', 'image-compressor', 'color-converter', 'type-scale']) {
    await page.goto(`/tools/${tool}`);
    await live(page, 'aside button');
    expect(await kept('text/plain', 'some words'), tool).toEqual([true, true]);
    await expect(says).toHaveCount(0);
    expect(await kept('text/uri-list', 'https://example.com/logo.png'), tool).toEqual([true, true]);
    await expect(says.filter({ hasText: LINK }), tool).toBeVisible();
  }
  // Words may be dropped into a field, and what begins in this page is left to the browser.
  expect(await kept('text/plain', 'some words', 'input:not([type=file], [type=range], [type=checkbox])')).toEqual([false, false]);
  await page.evaluate(() => document.querySelector('a')!.dispatchEvent(new DragEvent('dragstart', { bubbles: true })));
  expect(await kept('text/uri-list', 'https://example.com/')).toEqual([false, false]);
  await page.evaluate(() => document.querySelector('a')!.dispatchEvent(new DragEvent('dragend', { bubbles: true })));
  expect(await kept('text/uri-list', 'https://example.com/')).toEqual([true, true]);
  // On a page that leads to a tool.
  await page.goto('/tools/image-compressor/heic-to-jpg');
  await live(page, 'main input[type=file]');
  expect(await kept('text/uri-list', 'https://example.com/photo.heic')).toEqual([true, true]);
  await expect(page.getByRole('main').getByRole('alert')).toContainText(LINK);
});
