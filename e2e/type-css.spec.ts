import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { convertUnits } from '../src/tools/type-scale/css-units';
import { stepsOf, type Scale } from '../src/tools/type-scale/scale';
import { PRESETS } from '../src/tools/type-scale/settings';
import { EXAMPLE, fileName, isStylesheet, nearestScale, onScale, readSizes } from '../src/tools/type-scale/stylesheet';
import { axe } from './axe';
import { pageErrors } from './errors';

// Sizes people have already: read out of their CSS, held against a scale, and written back. And px into rem for a whole file.

/** One size on every screen. */
const plain = (base: number, ratio: number, up: number, down: number): Scale => ({ ...PRESETS.find((p) => p.id === 'app')!.set, small: { width: 360, base, ratio }, up, down });
const SCALE = plain(16, 1.25, 7, 2);
const sizesOf = (css: string) => readSizes(css).sizes.map((s) => `${s.px}x${s.uses}`).join(' ');

test('finds the sizes of text in a stylesheet, however they are written', () => {
  expect(sizesOf('a { font-size: 14px } b { FONT-SIZE: 1px; font-size:1.5rem!important } c { font-size: .875rem; }')).toBe('24x1 14x2');
  expect(sizesOf('a { font: 600 18px/1.5 Inter, sans-serif } b { font: normal normal 12pt Arial } c { font: inherit; font-family: x }')).toBe('18x1 16x1');
  expect(sizesOf('a { font-size: small } b { font-size: clamp(1rem, calc(1rem + (2vw - 1px)), 2.5rem) }')).toBe('40x1 13x1');
  expect(sizesOf('/* font-size: 30px */ a { font-size: 0; } b { font-size: 1px } c { line-height: 20px; padding: 14px; font-size-adjust: 0.5 }')).toBe('');
  // With 1rem at 10px. The size of html itself is not a size of text.
  expect(readSizes('html { font-size: 62.5%; } body { font-size: 1.6em } h1 { font-size: 3.2rem }')).toEqual({ sizes: [{ px: 32, uses: 1 }], left: 1, root: 10, body: 16 });
  expect(readSizes('a { font-size: 1.2em } b { font-size: 90% } c { font-size: 4vw } d { font-size: calc(1rem + 1vw) } e { font-size: var(--x); } f { font-size: inherit } g { font: 1em/1 x }').left).toBe(5);
});

test('finds them in variables, classes, components and tokens too', () => {
  // By its name, as often as it is used; or by its use, through other variables.
  expect(sizesOf(':root { --font-size-sm: 14px; --text-color: #333; --text-lg--line-height: 28px; --radius: 12px } a { font-size: var(--font-size-sm) } b { font-size: var(--font-size-sm) }')).toBe('14x2');
  expect(sizesOf(':root { --size-3: 20px; --size-9: 90px; --title: var(--size-3) } h2 { font-size: var(--title) }')).toBe('20x1');
  expect(sizesOf('$base: 16px; $font-sizes: (sm: 13px, lg: 1.5rem); $gap: 40px; a { font-size: $base; &:hover { font-size: 17px } }')).toBe('24x1 17x1 16x1 13x1');
  expect(sizesOf('<p class="text-[13px] md:text-lg font-medium text-gray-500" style="font-size:22px">text-sm</p>')).toBe('22x1 18x1 13x1');
  expect(sizesOf("const s = { title: { fontSize: 22, lineHeight: 28 }, note: { fontSize: '13px' } }; const t = cn('text-sm/6', on && 'text-xl')")).toBe('22x1 20x1 14x1 13x1');
  // A theme's own sizes are what its classes stand for.
  expect(sizesOf('@theme { --text-sm: 13px; --text-sm--line-height: 20px } a { @apply text-sm md:text-base; }')).toBe('16x1 13x2');
  expect(sizesOf("module.exports = { fontSize: { sm: '0.8rem', base: ['1rem', '1.5rem'], xl: ['20px', { lineHeight: '30px', letterSpacing: '9px' }] } }")).toBe('20x1 16x1 12.8x1');
  expect(sizesOf('{ "fontSizes": [{ "slug": "s", "size": "13px" }], "h1": { "fontSize": "33px", "lineHeight": "40px" }, "font-size": { "sm": { "$value": { "value": 14, "unit": "px" } } } }')).toBe('33x1 14x1 13x1');
  expect(sizesOf(EXAMPLE).split(' ')).toHaveLength(13);
});

test('the nearest scale is the one a file was made with, and a sensible one otherwise', () => {
  const css = (sizes: number[]) => sizes.map((v) => `a { font-size: ${v}px }`).join('\n');
  for (const [base, ratio, up, down] of [[16, 1.25, 5, 1], [16, 1.333, 4, 1], [18, 1.2, 6, 2], [15, 1.125, 7, 1]] as const) {
    const body = `body { font-size: ${base}px }\n`;
    expect(nearestScale(readSizes(body + css(stepsOf(plain(base, ratio, up, down)).map((x) => x.large))))).toEqual({ base, ratio, up, down });
  }
  expect(nearestScale(readSizes(css([12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72, 96, 128])))).toEqual({ base: 16, ratio: 1.25, up: 9, down: 1 }); // Tailwind's own
  // One huge number does not bend it.
  const usual = [13, 16, 20, 25, 31, 39];
  expect(nearestScale(readSizes(css([...usual, 400])))).toEqual(nearestScale(readSizes(css(usual))));
  expect(nearestScale(readSizes(css([14, 16])))).toBeNull();
});

test('the file comes back with every size on the scale, and nothing else in it changes', () => {
  const css = `@import url("https://example.com/a;b.css");\n/* 14px */\nbody { font: 400 15px/1.5 Inter; }\n.a:hover { font-size: 1.2em; padding: 14px; }\n.b { font-size:22px!important }\n`;
  expect(onScale(css, SCALE, false)).toBe(css.replace('15px', '1rem').replace('22px', '1.25rem'));
  const named = onScale(css, SCALE, true);
  // @import has to come first, or browsers leave it out.
  expect(named).toMatch(/^@import url\("https:\/\/example\.com\/a;b\.css"\);\n\n:root \{\n {2}--text-xs: 0\.625rem;\n/);
  expect(named).toContain('body { font: 400 var(--text-base)/1.5 Inter; }');
  expect(named).toContain('.b { font-size:var(--text-lg)!important }');
  for (const names of [false, true]) { const once = onScale(css, SCALE, names); expect(onScale(once, SCALE, names)).toBe(once); }

  // Variables it has keep their names, and other places take them.
  const own = onScale(':root { --font-size-sm: 14px; --text-lg: 40px; } .a { font-size: 13px } .b { font-size: 20px } .c { --own: 1px; font-size: 39px }', SCALE, true);
  expect(own).toContain(':root { --font-size-sm: 0.8125rem; --text-lg: 2.4375rem; } .a { font-size: var(--font-size-sm) } .b { font-size: 1.25rem } .c { --own: 1px; font-size: var(--text-lg) }');
  expect(own).not.toContain('--text-sm:');
  // A variable of one component is not there for the others.
  expect(onScale('.btn { --btn-font-size: 14px; } .a { font-size: 14px }', SCALE, true)).toContain('.a { font-size: var(--text-sm) }');

  // A fluid scale: held against the sizes for a large screen.
  expect(onScale('h1 { font-size: 44px }', PRESETS[0].set, false)).toMatch(/^h1 \{ font-size: clamp\([\d.]+rem, [\d.]+rem \+ [\d.]+vw, 2\.75rem\) \}$/);
  // 1rem is 10px here.
  expect(onScale('html { font-size: 62.5% } p { font-size: 15px }', SCALE, false)).toBe('html { font-size: 62.5% } p { font-size: 1.6rem }');
});

test('components, themes and tokens come back in their own words', () => {
  expect(onScale('<p className="text-[13px] md:text-lg hover:text-[22px]">', SCALE, true)).toBe('<p className="text-sm md:text-lg hover:text-lg">');
  expect(onScale("const s = { a: { fontSize: 15 }, b: { fontSize: '15px' } }", SCALE, true)).toBe("const s = { a: { fontSize: 16 }, b: { fontSize: 'var(--text-base)' } }");
  // Its own class stays: the size changes where the theme defines it. One it does not have gets the scale's.
  expect(onScale('@import "tailwindcss";\n@theme { --text-sm: 15px; }\n.a { @apply text-sm; font-size: 32px }', SCALE, true))
    .toMatch(/^@import "tailwindcss";\n\n@theme \{\n(?: {2}--text-[\da-z]+: [\d.]+rem;\n)+\}\n\n@theme \{ --text-sm: 1rem; \}\n\.a \{ @apply text-sm; font-size: var\(--text-2xl\) \}$/);
  expect(onScale('{ "fontSize": { "sm": { "value": "15px", "lineHeight": "24px" } } }', SCALE, true)).toBe('{ "fontSize": { "sm": { "value": "1rem", "lineHeight": "24px" } } }');
  expect([['a { b: c }', 'styles.css', true], ['{ "a": 1 }', 'tokens.json', false], ['<p>', 'page.html', false], ["import a from 'b';\nconst c = css`font-size: 14px;`", 'component.jsx', false]].map(([t, name, sheet]) => [fileName(t as string) === name, isStylesheet(t as string) === sheet])).toEqual(Array(4).fill([true, true]));
});

test('a long or broken file does not hold up the page', () => {
  const long = `${'/* a comment */\n'.repeat(4000)}${'.a { font-size: 14px; margin: calc(1px + (2px * 3)) }\n'.repeat(8000)}`, broken = `a { font-size: calc(((((${'('.repeat(3000)} } .b { fontSize: {{{{[[[ ${'x: "14px", '.repeat(5000)}`;
  const from = performance.now();
  for (const css of [long, broken]) { readSizes(css); onScale(css, SCALE, true); convertUnits(css, 'rem', 16); }
  expect(performance.now() - from).toBeLessThan(5000);
});

test('px into rem and back, for a whole stylesheet', () => {
  const css = `/* 12px */\n@media (min-width: 768px) { .a { padding: 12px -8px 0px; margin: calc(100% - 24px) auto; border: 1px solid; border-radius: 6px } }\n.w-12px:hover{ width:12px; background: url(a-12px.png) 4px; content: "12px"; box-shadow: 0 2px 8px #0002 } // 14px\n$gap: 16px; .b { &:hover { gap: $gap 10px; font: 14px/20px Arial; letter-spacing: -.5px } top: 1px }`;
  const most = convertUnits(css, 'rem', 16);
  expect(most).toEqual({ count: 10, text: `/* 12px */\n@media (min-width: 768px) { .a { padding: 0.75rem -0.5rem 0px; margin: calc(100% - 1.5rem) auto; border: 1px solid; border-radius: 6px } }\n.w-12px:hover{ width:0.75rem; background: url(a-12px.png) 0.25rem; content: "12px"; box-shadow: 0 2px 8px #0002 } // 14px\n$gap: 1rem; .b { &:hover { gap: $gap 0.625rem; font: 0.875rem/1.25rem Arial; letter-spacing: -0.0313rem } top: 1px }` });
  expect(convertUnits(css, 'rem', 16, 'text')).toEqual({ count: 3, text: css.replace('14px/20px', '0.875rem/1.25rem').replace('-.5px', '-0.0313rem') });
  expect(convertUnits(css, 'rem', 16, 'all').text).toContain('border: 0.0625rem solid; border-radius: 0.375rem');
  expect(convertUnits(most.text, 'px', 16).text).toBe(css.replace('-.5px', '-0.5px'));
  // In a media query rem goes by the browser, not by the size on html. In a container query it goes by the page.
  expect(convertUnits('@media (min-width: 48rem) { a { width: 1.5rem } } @container (width > 48rem) { b { width: 2rem } }', 'px', 10).text)
    .toBe('@media (min-width: 768px) { a { width: 15px } } @container (width > 480px) { b { width: 20px } }');
  expect(convertUnits('a{padding:20px}', 'rem', 10).text).toBe('a{padding:2rem}');
});

/* ---------- the tool ---------- */

const yours = (page: Page) => page.getByRole('region', { name: 'Your sizes' });
const written = (page: Page) => page.getByRole('region', { name: 'Your file code' });

test('type scale: your own CSS, its sizes on the scale, and the file with them', async ({ page }) => {
  const errors = pageErrors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/type-scale');
  await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: 'Your CSS' }).click();
  await expect(yours(page)).toContainText('See the sizes you have now');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await expect(yours(page).getByRole('status')).toContainText('13 sizes in your file, 7 on this scale');
  await yours(page).getByRole('button', { name: 'Use this scale' }).click();
  await expect(yours(page)).toContainText('This is the scale nearest to your sizes.');
  await expect(yours(page).getByRole('status')).toContainText('13 sizes in your file, 8 on this scale');
  await expect(yours(page).getByRole('row', { name: /^base 16px/ })).toHaveText('base 16px16px ×, times used: 115px ×, times used: 2');
  await expect(page.getByRole('slider', { name: 'Ratio' })).toHaveAttribute('aria-valuetext', 'Minor third, 1.2');
  // The file, with names and with numbers.
  await expect(written(page)).toContainText('h1 { font-size: var(--text-4xl); }');
  await expect(written(page)).toContainText('.quote cite { font-size: 0.8em; }');
  await page.getByRole('checkbox', { name: /Names, not numbers/ }).uncheck();
  await expect(written(page)).toContainText('h1 { font-size: 2.5rem; }');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download' }).filter({ visible: true }).click()]);
  expect(file.suggestedFilename()).toBe('styles.css');
  expect(readFileSync(await file.path(), 'utf8')).toBe(onScale(EXAMPLE, plain(16, 1.2, 6, 2), false));
  // The other formats are still the scale itself.
  await page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'Tailwind' }).click();
  await expect(page.getByRole('region', { name: 'Tailwind code' })).toContainText('--text-4xl: 2.5rem;');
  // One step back is the scale from before.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(yours(page).getByRole('button', { name: 'Use this scale' })).toBeVisible();
  // The text is not kept, and neither is the view for it.
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain('quote cite');
  await page.reload();
  await expect(page.getByRole('list', { name: 'Every size' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('type scale: a stylesheet may be dropped, opened or pasted anywhere; other files are turned away', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/type-scale');
  await expect(page.getByRole('list', { name: 'Every size' })).toBeVisible();
  const drop = (name: string, text: string) => page.evaluate(([name, text]) => {
    const data = new DataTransfer();
    data.items.add(new File([text], name));
    for (const type of ['dragenter', 'dragover', 'drop']) window.dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }));
  }, [name, text]);
  await drop('theme.scss', '$font-size-base: 15px;\n.a { font-size: 21px; }');
  await expect(page.getByLabel('theme.scss')).toHaveValue('$font-size-base: 15px;\n.a { font-size: 21px; }');
  await expect(yours(page).getByRole('status')).toContainText('2 sizes in your file, 2 on this scale');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download' }).filter({ visible: true }).click()]);
  expect(file.suggestedFilename()).toBe('theme.scss');
  await drop('photo.heic', 'a\0b');
  await expect(page.getByText('This is not a text file.')).toBeVisible();
  await expect(page.getByLabel('theme.scss')).toBeVisible();
  // Pasted while nothing is being typed.
  await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: 'Article' }).click();
  const paste = (text: string) => page.evaluate((t) => { const data = new DataTransfer(); data.setData('text', t); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })); }, text);
  await paste('nothing in here');
  await expect(page.getByRole('region', { name: /^Article/ })).toBeVisible();
  await paste('a { font-size: 33px }');
  await expect(page.getByLabel('Your CSS', { exact: true })).toHaveValue('a { font-size: 33px }');
  // Cleared, the export is the scale again.
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('--text-base');
  await expect(page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'Your file' })).toHaveCount(0);
});

for (const theme of ['light', 'dark'] as const) {
  test(`type scale: your own CSS has no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 760 });
      // From another page: on the tool itself the same address would only open the view, with the text that is in it.
      await page.goto('/privacy');
      await page.goto('/tools/type-scale#css');
      await expect(page).toHaveURL(/\/tools\/type-scale$/);
      await expect(yours(page)).toContainText('See the sizes you have now');
      expect((await axe(page)).violations.map((v) => `${width} empty ${v.id}`)).toEqual([]);
      await page.getByRole('button', { name: 'Try an example' }).click();
      await expect(yours(page).getByRole('table')).toBeVisible();
      expect((await axe(page)).violations.map((v) => `${width} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

/* ---------- the pages ---------- */

test('the font size checker reads a file, takes it to the tool, and counts a page from its console', async ({ page }) => {
  await page.goto('/tools/type-scale/css-font-size-checker');
  const box = page.getByLabel('Your CSS'), main = page.getByRole('main'), table = page.getByRole('region', { name: 'Every size in it' });
  await expect(main).toContainText('13 sizes, 5 of them close to the one above');
  await expect(main).toContainText('9 sizes from 16px × 1.2, Minor third, come nearest.');
  await expect(table.getByRole('row', { name: /^28px/ })).toHaveText('28px1.75rem130px');

  // The line for the console, run on the page itself.
  const line = (await page.getByRole('region', { name: 'Copy the size of every text on a page' }).textContent())!;
  const copied = await page.evaluate((code) => { let got = ''; (window as unknown as { copy: (t: string) => void }).copy = (t) => { got = t; }; (0, eval)(code); return got; }, line);
  const seen = await page.evaluate(() => getComputedStyle(document.querySelector('h1')!).fontSize);
  expect(copied.split('\n').length).toBeGreaterThan(60);
  expect(copied).toContain(`font-size: ${seen};`);
  await box.fill(copied);
  const sizes = readSizes(copied).sizes;
  await expect(table.getByRole('row')).toHaveCount(sizes.length + 1);
  expect(sizes.reduce((n, s) => n + s.uses, 0)).toBe(copied.split('\n').length);

  await box.fill('a { font-size: 1.1em }');
  await expect(main).toContainText('There is no size of text in it that holds everywhere.');
  await box.fill('.mine { font-size: 23px }\n.b { font-size: 24px }');
  await expect(main).toContainText('2 sizes, 1 of them close to the one above');
  await page.getByRole('link', { name: 'Put them on a scale' }).click();
  await expect(page).toHaveURL(/\/tools\/type-scale$/);
  await expect(page.getByLabel('Your CSS')).toHaveValue('.mine { font-size: 23px }\n.b { font-size: 24px }');
  await expect(yours(page).getByRole('status')).toContainText('2 sizes in your file');
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});

test('px to rem and rem to px take a whole stylesheet', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/tools/type-scale/px-to-rem');
  const out = page.getByRole('region', { name: 'Your CSS in rem' }), part = page.getByRole('group', { name: 'What goes into rem' }), box = page.getByLabel('Your CSS', { exact: true });
  await expect(out).toContainText('padding: 1.5rem 1.25rem;');
  await expect(out).toContainText('border-radius: 12px;');
  await part.getByRole('button', { name: 'Text only' }).click();
  await expect(out).toContainText('padding: 24px 20px;');
  await part.getByRole('button', { name: 'Everything' }).click();
  await expect(out).toContainText('border-radius: 0.75rem;');
  // What is there is an example: going into it selects it, so that a file pasted takes its place.
  await box.click();
  await expect.poll(() => box.evaluate((el: HTMLTextAreaElement) => el.selectionEnd - el.selectionStart)).toBe((await box.inputValue()).length);
  await box.fill('.a { width: 30px }');
  await page.getByRole('spinbutton', { name: '1rem is' }).fill('10');
  await expect(out).toHaveText('.a { width: 3rem }');
  if (browserName === 'chromium') {
    await page.getByRole('button', { name: 'Copy the file' }).click();
    await expect(page.getByText('Copied', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('.a { width: 3rem }');
  }
  await page.goto('/tools/type-scale/rem-to-px');
  await expect(page.getByRole('region', { name: 'Your CSS in px' })).toContainText('@media (min-width: 768px) {\n  .card { padding: 32px; }\n}');
});
