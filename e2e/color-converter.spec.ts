import { readFile } from 'node:fs/promises';
import { axe } from './axe';
import { pageErrors } from './errors';
import { expect, test, type Page } from '@playwright/test';
import { CONVERTER_PAGES } from '../src/data/converter-pages';
import { NOTATIONS, channels, mostChroma, read, readColour, toHex, write, type Notation } from '../src/tools/color-converter/convert';
import { TAILWIND } from '../src/tools/color-converter/nearest';
import { readAny } from '../src/tools/color-converter/settings';
import { convertFile, fileName } from '../src/tools/color-converter/stylesheet';

/** The same colours in every run, spread over all there are. */
const HEXES = Array.from({ length: 1500 }, (_, i) => `#${((i * 11184.81 + i * i * 7919) % 0x1000000 | 0).toString(16).padStart(6, '0').toUpperCase()}`);

test('colours are read as the browser reads them', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'One browser is enough to check numbers against');
  const texts = [
    '#3B5BFF', '#abc', '#0001', '#3B5BFF80', 'rgb(59 91 255)', 'rgba(59, 91, 255, .4)', 'rgb(23% 36% 100% / 40%)', 'rgb(300 -20 10)', 'hsl(230 100% 62%)', 'hsla(230deg, 100%, 62%, 0.5)', 'hsl(0.6turn 80% 40%)',
    'hsl(-30 60% 50%)', 'hwb(230 23% 0%)', 'hwb(0 60% 60%)', 'oklch(55.64% 0.2441 268.25)', 'oklch(0.7 0.3 150 / 0.5)', 'oklch(70% 50% 4.2rad)', 'oklab(60% 0.1 -0.2)', 'lab(45% 34 -86)', 'lab(50% 40% -60%)', 'lch(45% 93 291)', 'lch(80% 60% 90)',
    'color(srgb 0.23 0.36 1)', 'color(srgb-linear 0.1 0.2 0.9 / 0.3)', 'color(display-p3 1 0.2 0.1)', 'color(display-p3 0 1 0)', 'rebeccapurple', 'royalblue', 'transparent', 'oklch(none 0.1 30)',
  ];
  await page.goto('/privacy');
  const said = await page.evaluate((all) => all.map((css) => {
    const e = document.body.appendChild(document.createElement('i'));
    e.style.color = `color(from ${css} srgb r g b / alpha)`;
    const text = getComputedStyle(e).color;
    e.remove();
    return text.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);
  }), texts);
  texts.forEach((text, i) => {
    const mine = readColour(text)!, [r, g, b, alpha = 1] = said[i];
    channels(mine).forEach((v, k) => expect(v, `${text}: ${'rgb'[k]}`).toBeCloseTo([r, g, b][k], 2));
    expect(mine.a, text).toBeCloseTo(alpha, 2);
  });
  // And the browser reads what is written as the same colour, also one that needs a newer screen.
  for (const text of ['#3B5BFF', '#0891B280', 'color(display-p3 1 0.2 0.1)', 'oklch(80% 0.25 150)']) for (const to of ['oklch', 'oklab', 'lch', 'lab', 'p3'] as const) {
    const css = write(readColour(text)!, to);
    const back = await page.evaluate((c) => { const e = document.body.appendChild(document.createElement('i')); e.style.color = `color(from ${c} srgb r g b / alpha)`; const t = getComputedStyle(e).color; e.remove(); return t.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number); }, css);
    channels(readColour(text)!).forEach((v, k) => expect(back[k], `${css}`).toBeCloseTo(v, 1.9));
  }
});

test('a hex code comes back unchanged from every notation, with commas too', () => {
  const lost: string[] = [];
  for (const hex of [...HEXES, '#000000', '#FFFFFF', '#010101', '#FEFEFE']) {
    const colour = readColour(hex)!;
    for (const { id } of NOTATIONS) for (const commas of id === 'rgb' || id === 'hsl' ? [false, true] : [false]) {
      const text = write(colour, id, commas);
      if (toHex(readColour(text)!) !== hex) lost.push(`${hex} ${text}`);
    }
  }
  expect(lost).toEqual([]);
  // Seen through as well, to the nearest of 1000 steps.
  for (const { id } of NOTATIONS) expect(toHex(readColour(write(readColour('#3B5BFF80')!, id))!), id).toBe('#3B5BFF80');
});

test('colours are understood however they are pasted', () => {
  const cases: [string, string, Notation | 'name'][] = [
    ['3b5bff', '#3B5BFF', 'hex'], ['  #3B5BFF;', '#3B5BFF', 'hex'], ['--brand: #3b5bff;', '#3B5BFF', 'hex'], ['color: rgb(59, 91, 255) !important;', '#3B5BFF', 'rgb'], ["'#3b5bff'", '#3B5BFF', 'hex'],
    ['59, 91, 255', '#3B5BFF', 'rgb'], ['59 91 255', '#3B5BFF', 'rgb'], ['0 84.2% 60.2%', '#EF4444', 'hsl'], ['0.5564 0.2441 268.25', '#3B5BFF', 'oklch'], ['55.64% 0.2441 268.25 / 50%', '#3B5BFF80', 'oklch'],
    ['Color(0xFF3B5BFF)', '#3B5BFF', 'compose'], ['0x803B5BFF', '#3B5BFF80', 'compose'], ['Color(red: 0.231, green: 0.357, blue: 1)', '#3B5BFF', 'swift'], ['UIColor(red: 59/255, green: 91/255, blue: 255/255, alpha: 1)', '#3B5BFF', 'swift'],
    ['hsb(230 77% 100%)', '#3B5BFF', 'hsb'], ['RebeccaPurple', '#663399', 'name'],
  ];
  for (const [text, hex, as] of cases) { const found = read(text); expect([text, found && toHex(found.colour), found?.as]).toEqual([text, hex, as]); }
  for (const text of ['', ' ', 'hello', '12', '#12', '#ggg', '1 2', 'rgb()', 'rgb(1 2)', 'url(#abc)', 'constructor', '__proto__', 'toString', 'color(red)', 'hsl(var(--x))']) expect(read(text), text).toBeNull();
  // The colours of Tailwind go by their names too.
  for (const text of ['blue-600', 'hover:bg-blue-600', 'var(--color-blue-600)', '--color-blue-600']) expect(toHex(readAny(text)!.colour), text).toBe('#155DFC');
  expect(toHex(readAny('bg-blue-600/50')!.colour)).toBe('#155DFC80');
  expect(readAny('blue-601')).toBeNull();
  expect(TAILWIND.length).toBeGreaterThan(240);
});

test('a whole file: colours change, everything else stays letter for letter', () => {
  const cases: [string, string][] = [
    // Themes with bare values, and the functions around them, change together.
    [':root { --p: 0 84.2% 60.2%; --r: 0.5rem; }\n.a { color: hsl(var(--p)); fill: hsl(var(--p) / 0.5); stroke: hsl(var(--p) / var(--o)) }',
      ':root { --p: #ef4444; --r: 0.5rem; }\n.a { color: var(--p); fill: color-mix(in oklab, var(--p) 50%, transparent); stroke: color-mix(in oklab, var(--p) calc(var(--o) * 100%), transparent) }'],
    // The way of Bootstrap, with commas.
    [':root { --bs-primary-rgb: 13, 110, 253; --ease: 0.4, 0, 0.2; }\n.b { color: rgba(var(--bs-primary-rgb), .75) }', ':root { --bs-primary-rgb: #0d6efd; --ease: 0.4, 0, 0.2; }\n.b { color: color-mix(in oklab, var(--bs-primary-rgb) 75%, transparent) }'],
    // Three numbers that nothing uses as a colour stay three numbers.
    [':root { --grid: 1 2 3; }', ':root { --grid: 1 2 3; }'],
    // Comments, links, the names of elements, and words that start like a colour.
    ['/* rgb(1 2 3) */ #add { color: rgb(1 2 3) } a[href="#abc"] { mask: url(#fade) } // hsl(0 0% 0%)\n<!-- rgb(1 2 3) --> <a href="#bad">', '/* rgb(1 2 3) */ #add { color: #010203 } a[href="#abc"] { mask: url(#fade) } // hsl(0 0% 0%)\n<!-- rgb(1 2 3) --> <a href="#bad">'],
    ['document.querySelector("#add"); go("https://x.dev/#abc"); const c = "rgb(1, 2, 3)"; to_rgb(1, 2, 3)', 'document.querySelector("#add"); go("https://x.dev/#abc"); const c = "#010203"; to_rgb(1, 2, 3)'],
    // A name is already as short as it gets; what is made of variables cannot be worked out.
    ['.c { color: white; fill: rgb(from var(--x) r g b); stroke: hsl(var(--gone)) }', '.c { color: white; fill: rgb(from var(--x) r g b); stroke: hsl(var(--gone)) }'],
  ];
  for (const [before, after] of cases) expect(convertFile(before, 'hex').text).toBe(after);
  // In the classes of Tailwind a space ends the class.
  expect(convertFile('<b class="bg-[#3b5bff] shadow-[0_0_4px_rgb(59_91_255/0.5)] [--x:#fff]">#3b5bff</b>', 'oklch').text)
    .toBe('<b class="bg-[oklch(55.64%_0.2441_268.25)] shadow-[0_0_4px_oklch(55.64%_0.2441_268.25_/_50%)] [--x:oklch(100%_0_0)]">oklch(55.64% 0.2441 268.25)</b>');
  // Once converted, there is nothing left to do.
  for (const [before] of cases) for (const to of ['oklch', 'hex', 'rgb', 'hsl', 'p3'] as const) { const { text } = convertFile(before, to); expect(convertFile(text, to)).toMatchObject({ text, changed: [] }); }
  expect(convertFile('.c { fill: rgb(from var(--x) r g b); color: oklch(70% 0.3 150) }', 'hex')).toMatchObject({ left: 1, cut: 1 });
  expect(['{"a":1}', '<svg/>', '<p>', 'a{}'].map(fileName)).toEqual(['colours.json', 'colours.svg', 'colours.html', 'colours.css']);
});

const field = (page: Page) => page.getByRole('main').getByRole('textbox', { name: 'Colour, in any format' });
const row = (page: Page, name: string) => page.getByRole('list', { name: 'This colour in every format' }).getByRole('button', { name: `Copy ${name}`, exact: false }).first();
const paste = (page: Page, text: string) => page.evaluate((t) => { const data = new DataTransfer(); data.setData('text', t); (document.activeElement ?? document.body).dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })); }, text);

test('one colour: type or paste it, copy any format; the draft and the recent colours stay', async ({ page, browserName }) => {
  const errors = pageErrors(page);
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/color-converter');
  await expect(row(page, 'HEX')).toContainText('#3B5BFF');
  await field(page).fill('royalblue');
  await expect(row(page, 'HEX')).toContainText('#4169E1');
  await field(page).fill('not a colour');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('This is not a colour');
  await expect(row(page, 'HEX')).toContainText('#4169E1');
  await field(page).fill('rgb(255 0 0 / 50%)');
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
  await expect(row(page, 'HEX')).toContainText('#FF000080');
  await expect(row(page, 'SwiftUI')).toContainText('Color(red: 1, green: 0, blue: 0, opacity: 0.5)');

  // Pasted anywhere, and copied from anywhere, in the format copied last.
  await page.getByRole('heading', { level: 1 }).click();
  await paste(page, '--primary: 221.2 83.2% 53.3%;');
  await expect(row(page, 'HEX')).toContainText('#2563EB');
  await expect(field(page)).toHaveValue('rgb(37 99 235)'); // in the notation typed last
  await row(page, 'HSL').click();
  await expect(page.getByRole('banner').getByRole('button', { name: 'Copy HSL' })).toBeVisible();
  if (browserName === 'chromium') {
    const kept = () => page.evaluate(() => navigator.clipboard.readText());
    expect(await kept()).toBe('hsl(221.2 83.2% 53.3%)');
    await page.getByRole('checkbox', { name: 'Commas in RGB and HSL' }).check();
    await page.keyboard.press('ControlOrMeta+c');
    await expect.poll(kept).toBe('hsl(221.2, 83.2%, 53.3%)');
  }
  await paste(page, 'nothing here');
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: 'There is no colour in what you pasted.' })).toBeVisible();

  // Only colours someone settled on, not every one on the way.
  const chosen = () => field(page).evaluate((f: HTMLInputElement) => f.value.slice(f.selectionStart!, f.selectionEnd!));
  await field(page).click(); // selects what is there, in Safari too
  await expect.poll(chosen).toBe(await field(page).inputValue());
  await field(page).click(); // and once more sets the caret
  await expect.poll(chosen).toBe('');
  await field(page).selectText();
  await page.keyboard.type('#0891B2');
  await field(page).blur();
  await expect(page.getByRole('button', { name: /^Use #/ }).first()).toHaveAccessibleName('Use #0891B2');
  expect(await page.getByRole('button', { name: /^Use #/ }).evaluateAll((all) => all.map((b) => b.getAttribute('title')))).toEqual(['#0891B2', '#2563EB', '#FF0000']);
  await page.reload();
  await expect(row(page, 'HEX')).toContainText('#0891B2');
  await expect(page.getByRole('banner').getByRole('button', { name: 'Copy HSL' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('one colour: chart and sliders stay within the screens chosen; stronger colours say what others see', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/color-converter');
  const point = page.getByRole('button', { name: /^Lightness \d+%, chroma/ }), chroma = async () => Number((await point.getAttribute('aria-label'))!.match(/chroma (\d\.\d+)/)![1]);
  await point.focus();
  await page.keyboard.press('ArrowUp');
  await expect(point).toHaveAccessibleName(/^Lightness 57%/);
  for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+ArrowRight');
  const { l, h } = readColour(await row(page, 'OKLCH').locator('span').last().innerText())!;
  expect(await chroma()).toBeCloseTo(mostChroma(l, h), 2);
  await expect(page.getByText('As HEX', { exact: true })).toHaveCount(0);
  const before = await chroma();
  await page.getByRole('button', { name: 'Wide colour screens' }).click();
  await expect.poll(chroma).toBeGreaterThan(before);
  await expect(page.getByText('As HEX', { exact: true })).toBeVisible();
  await expect(page.getByText(/^This is stronger than HEX/)).toBeVisible();
  await expect(row(page, 'SwiftUI')).toContainText('.displayP3');
  await page.getByRole('slider', { name: 'Chroma' }).focus();
  await page.keyboard.press('Home');
  await expect(row(page, 'OKLCH')).toContainText(/oklch\([\d.]+% 0 0\)/);

  // A strong colour that is pasted opens the wide screens by itself.
  await page.getByRole('button', { name: 'Every screen' }).click();
  await field(page).fill('color(display-p3 1 0.2 0.1)');
  await expect(page.getByRole('button', { name: 'Wide colour screens' })).toHaveAttribute('aria-pressed', 'true');
  await expect(row(page, 'Display P3')).toContainText('color(display-p3 1 0.2 0.1)');
  await field(page).fill('oklch(70% 0.37 150)');
  await expect(page.getByText(/^No screen shows a colour this strong/)).toBeVisible();

  // A link to a colour, put into the address of the open page. The one before is an undo away, and no saved version.
  await page.goto('/tools/color-converter#c=0891B2&to=hsl');
  await expect(row(page, 'HEX')).toContainText('#0891B2');
  await expect(page.getByRole('banner').getByRole('button', { name: 'Copy HSL' })).toBeVisible();
  await expect(page).toHaveURL(/\/tools\/color-converter$/);
  await page.goto('/privacy');
  await page.goto('/tools/color-converter#c=C2185B');
  await expect(row(page, 'HEX')).toContainText('#C2185B');
  await expect(page).toHaveURL(/\/tools\/color-converter$/);
  expect(await page.evaluate(() => localStorage.getItem('gs-color-converter-saved-v1'))).toBeNull();
  await page.getByRole('banner').getByRole('button', { name: /^Undo/ }).click();
  await expect(row(page, 'HEX')).toContainText('#0891B2');

  // With the mouse: the top left corner is white.
  const box = (await point.locator('..').boundingBox())!;
  await page.mouse.click(box.x + 1, box.y + 1);
  await expect(row(page, 'HEX')).toContainText(/#F[C-F]F[C-F]F[C-F]/);
});

test('a whole file: paste or drop it, see what changed, download it; it is not kept', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/color-converter');
  await page.getByRole('heading', { level: 1 }).click();
  await paste(page, ':root { --primary: 221.2 83.2% 53.3%; }\n.a { color: hsl(var(--primary)); fill: hsl(var(--gone)) } /* #fff */\n');
  const result = page.getByRole('region', { name: /^Your file in/ });
  await expect(page.getByRole('button', { name: 'A whole file' })).toHaveAttribute('aria-pressed', 'true');
  await expect(result).toHaveText(':root { --primary: oklch(54.6% 0.2153 262.87); }\n.a { color: var(--primary); fill: hsl(var(--gone)) } /* #fff */\n');
  await expect(page.getByRole('status').filter({ hasText: '1 colour changed.' })).toBeVisible();
  await expect(page.getByText('1 colour is worked out from variables')).toBeVisible();
  await expect(page.getByText('--primary held bare values')).toBeVisible();
  await page.getByRole('group', { name: 'Every colour in' }).getByRole('button', { name: 'HEX' }).click();
  await expect(result).toContainText('--primary: #2563eb;');

  await page.locator('input[type=file]').setInputFiles({ name: 'theme.css', mimeType: 'text/css', buffer: Buffer.from('a { color: rgb(1 2 3) }') });
  await expect(page.getByRole('textbox', { name: 'theme.css' })).toHaveValue('a { color: rgb(1 2 3) }');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  expect(file.suggestedFilename()).toBe('theme.css');
  expect(await readFile(await file.path(), 'utf8')).toBe('a { color: #010203 }');
  await page.locator('input[type=file]').setInputFiles({ name: 'picture.css', mimeType: 'text/css', buffer: Buffer.from([137, 80, 78, 71, 0, 0, 1]) });
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: 'This is not a text file' })).toBeVisible();

  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(stored).not.toContain('rgb(1 2 3)');
  expect(stored).not.toContain('--gone');
  await page.reload();
  await expect(page.getByRole('button', { name: 'One colour' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'A whole file' }).click();
  await expect(page.getByRole('textbox', { name: 'Your file' })).toHaveValue('');
  await expect(page.getByRole('banner').getByRole('button', { name: 'Download' })).toBeDisabled();
});

for (const theme of ['light', 'dark']) {
  test(`colour converter: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [width, height] of [[1280, 800], [375, 760]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/privacy');
      await page.goto('/tools/color-converter#c=color(display-p3%201%200.2%200.1)');
      await expect(page.getByText('As HEX', { exact: true })).toBeVisible();
      expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
      await page.goto('/tools/color-converter#file=oklch');
      await page.getByRole('button', { name: 'Try an example' }).click();
      await expect(page.getByText('5 colours changed.')).toBeAttached();
      expect((await axe(page)).violations.map((v) => v.id)).toEqual([]);
    }
  });
}

/* ---------- a page for each conversion ---------- */

const URLS = CONVERTER_PAGES.map((p) => `/tools/color-converter/${p.slug}`);

test('conversion pages: in the sitemap, each with its own title, card and questions', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text(), titles = new Set<string>();
  for (const url of URLS) {
    expect(sitemap).toContain(`${url}</loc>`);
    const res = await request.get(url), html = await res.text();
    expect(res.status()).toBe(200);
    titles.add(html.match(/<title>([^<]+)/)![1]);
    expect(html).toMatch(new RegExp(`rel="canonical" href="[^"]*${url}"`));
    expect(html).toContain('"@type":"FAQPage"');
    expect((await request.get(`/og/${url.split('/').slice(2).join('-')}.jpg`)).status(), url).toBe(200);
  }
  expect(titles.size).toBe(URLS.length);
  for (const slug of ['no-such-page', 'x.y']) expect((await request.get(`/tools/color-converter/${slug}`)).status()).toBe(404);
});

test('conversion pages: the converter on the page works, and goes on in the tool', async ({ page, browserName }) => {
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const p of CONVERTER_PAGES) if ('from' in p) {
    await page.goto(`/tools/color-converter/${p.slug}`);
    const main = page.getByRole('main'), out = main.locator('output');
    await expect(out).toHaveText(write(readColour(p.sample)!, p.to));
    await main.getByRole('textbox').fill('#C2185B');
    await expect(out).toHaveText(write(readColour('#C2185B')!, p.to));
  }
  await page.goto('/tools/color-converter/hex-to-rgb');
  await page.getByRole('main').getByRole('textbox').fill('#C2185B');
  if (browserName === 'chromium') {
    await page.getByRole('main').getByRole('button', { name: 'Copy' }).click();
    await expect(page.getByRole('main').getByText('Copied', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('rgb(194 24 91)');
  }
  await page.getByRole('link', { name: 'Change this color in the tool' }).click();
  await expect(row(page, 'HEX')).toContainText('#C2185B');
  await expect(page.getByRole('banner').getByRole('button', { name: 'Copy RGB' })).toBeVisible();
  await expect(page).toHaveURL(/\/tools\/color-converter$/);
  await page.goto('/tools/color-converter/hsl-to-hex');
  await page.getByRole('link', { name: 'Open it in the tool' }).click();
  await expect(row(page, 'HEX')).toContainText(toHex(readColour(CONVERTER_PAGES.flatMap((p) => 'from' in p && p.slug === 'hsl-to-hex' ? p.sample : [])[0])!));
  await page.goto('/tools/color-converter/css-to-oklch');
  await page.getByRole('link', { name: 'Open it in the tool' }).click();
  await expect(page.getByRole('button', { name: 'A whole file' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/\/tools\/color-converter$/);
});

test('conversion pages: the code on them does what it says', () => {
  const codeOf = (slug: string) => { const p = CONVERTER_PAGES.find((x) => x.slug === slug)!; if (!('code' in p)) throw new Error(slug); return p.code; };
  // The JavaScript as people copy it.
  const run = (slug: string) => new Function(`${codeOf(slug).text}\nreturn ${codeOf(slug).label};`)() as (...a: unknown[]) => string | number[];
  const wrong: string[] = [];
  const near = (a: string, b: string, why: string) => { if ([1, 3, 5].some((i) => !(Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 1))) wrong.push(`${why}: ${a}, not ${b}`); };
  const f = Object.fromEntries(['hex-to-oklch', 'oklch-to-hex', 'rgb-to-oklch', 'oklch-to-rgb', 'hsl-to-oklch', 'hex-to-rgb', 'rgb-to-hex', 'hex-to-hsl', 'hsl-to-hex', 'hex-to-p3'].map((s) => [s, run(s)]));
  for (const hex of [...HEXES.slice(0, 300), '#000000', '#FFFFFF', '#808080']) {
    const colour = readColour(hex)!, rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), hsl = f['hex-to-hsl'](hex) as number[];
    expect(f['hex-to-rgb'](hex)).toEqual(rgb);
    expect((f['rgb-to-hex'](...rgb) as string).toUpperCase()).toBe(hex);
    near((f['hsl-to-hex'](...hsl) as string).toUpperCase(), hex, 'hsl');
    near(toHex(readColour(f['hex-to-oklch'](hex) as string)!), hex, 'hex to oklch');
    near(toHex(readColour(f['rgb-to-oklch'](...rgb) as string)!), hex, 'rgb to oklch');
    near(toHex(readColour(f['hsl-to-oklch'](...hsl) as string)!), hex, 'hsl to oklch');
    near(toHex(readColour(f['hex-to-p3'](hex) as string)!), hex, 'p3');
    near((f['oklch-to-hex'](colour.l, colour.c, colour.h) as string).toUpperCase(), hex, 'oklch to hex');
    expect(f['oklch-to-rgb'](colour.l, colour.c, colour.h)).toEqual(rgb);
  }
  expect(wrong).toEqual([]);
  expect(codeOf('hex-to-flutter-color').text).toContain(write(readColour('#0468D7')!, 'compose'));
});

test('conversion pages: phone width, and no axe violations in both themes', async ({ page, browserName }) => {
  test.setTimeout(120_000);
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 760 });
    for (const url of URLS) {
      await page.goto(url);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(width);
    }
  }
  if (browserName !== 'chromium') return;
  for (const theme of ['light', 'dark']) for (const url of URLS) {
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.goto(url);
    expect((await axe(page)).violations.map((v) => `${url} ${theme}: ${v.id}`)).toEqual([]);
  }
});

test('Tailwind colours: every one is on the page, as the browser shows it', async ({ page, browserName }) => {
  await page.goto('/tools/color-converter/tailwind-colors');
  const rows = await page.getByRole('main').locator('table tr:has(td)').evaluateAll((all) => all.map((r) => [...r.children].map((c) => c.textContent!)));
  expect(rows.length).toBe(TAILWIND.filter((t) => t.name.includes('-')).length);
  for (const [step, hex, rgb, oklch] of rows) {
    expect(Number(step)).toBeGreaterThanOrEqual(50);
    expect(toHex(readColour(rgb)!)).toBe(hex);
    expect(toHex(readColour(oklch)!)).toBe(hex);
  }
  await expect(page.getByRole('region', { name: 'Tailwind theme in HEX' })).toContainText('--color-blue-600: #155DFC;');
  test.skip(browserName !== 'chromium', 'One browser is enough to check numbers against');
  const drawn = await page.evaluate((all) => all.map((css) => { const g = document.createElement('canvas').getContext('2d')!; g.fillStyle = css; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)]; }), rows.map((r) => r[3]));
  rows.forEach(([, hex], i) => [1, 3, 5].forEach((at, k) => expect(Math.abs(parseInt(hex.slice(at, at + 2), 16) - drawn[i][k]), `${rows[i][3]} ${hex}`).toBeLessThanOrEqual(1)));
});
