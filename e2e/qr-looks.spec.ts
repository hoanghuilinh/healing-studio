import { expect, test, type Page } from '@playwright/test';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as runtime from 'react/jsx-runtime';
import ts from 'typescript';
import { pageErrors, refusals } from './errors';
import { goOn, maker, open, press, save, stage, type } from './qr-maker';
import { readFile } from './read-qr';
import { APART, LOOK_READ, ON, PAIRS } from '../src/data/qr-measured';
import { QR_PAGES, qrPageBySlug } from '../src/data/qr-pages';
import { PART, PER, READY, hardOn, seenIn, veiled } from '../src/tools/qr-code/behind';
import { findingsOf } from '../src/tools/qr-code/check';
import { drawingOf, lightness } from '../src/tools/qr-code/drawing';
import { COLOURINGS, LOOKS } from '../src/tools/qr-code/looks';
import { DEFAULTS, type Settings } from '../src/tools/qr-code/settings';

// The pages under /tools/qr-code about how a code looks: a look of its own, colors, no background, and as an SVG.

const LINK = 'https://example.com/spring', SAYS = 'Opens example.com/spring';
const png = 'image/png', svg = 'image/svg+xml';
const set = (more: Partial<Settings>): Settings => ({ ...DEFAULTS, ...LOOKS[0].set, ...more });
/** How much the first pixel of a picture covers: 0 to 1. */
const corner = (page: Page, data: Buffer) => page.evaluate(async (b64) => {
  const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 1; g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, 1, 1).data[3] / 255;
}, data.toString('base64'));
const code = (page: Page) => maker(page).locator('[data-code]');

test('qr looks: another program reads what each page makes, and the tool goes on from it', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = pageErrors(page), refused = refusals(page);
  const steps: { slug: string; make: () => Promise<void>; covers?: number }[] = [
    {
      slug: 'custom-qr-code',
      make: async () => {
        const looks = maker(page).getByRole('list', { name: 'Looks' });
        await looks.getByRole('button', { name: 'Leaf' }).click();
        await expect(maker(page).getByRole('slider', { name: 'Size of the squares' })).toHaveCount(0); // they touch
        await looks.getByRole('button', { name: 'Fine dots' }).click();
        await maker(page).getByRole('group', { name: 'Corner marks' }).getByRole('button', { name: 'Square', exact: true }).click();
        await maker(page).getByRole('slider', { name: 'Size of the squares' }).fill('90');
        await press(page, 'Forest');
      },
    },
    { slug: 'colored-qr-code', make: async () => { await press(page, 'Ocean'); await maker(page).getByRole('checkbox', { name: /^Another color for the corner marks/ }).check(); await maker(page).getByRole('slider', { name: 'Angle' }).fill('45'); } },
    { slug: 'transparent-qr-code', covers: 0, make: async () => { await press(page, 'Brown paper'); } },
    { slug: 'transparent-qr-code', covers: 0.6, make: async () => { await press(page, 'A photo'); await press(page, 'Put a veil behind it'); await expect(maker(page).getByRole('slider', { name: 'How much the veil covers' })).toHaveValue('60'); } },
  ];
  for (const { slug, make, covers } of steps) {
    await open(page, slug);
    await type(page, 'Link', 'example.com/spring');
    await make();
    await expect(stage(page)).toHaveAccessibleName(`QR code. ${SAYS}`);
    await expect(maker(page).getByText(covers === undefined ? 'Easy to scan' : 'Easy to scan here', { exact: true })).toBeVisible();
    for (const format of ['PNG', 'SVG'] as const) {
      const { name, data } = await save(page, `Download ${format}`);
      expect(name).toBe(`example-com-spring-qr-code.${format.toLowerCase()}`);
      expect((await readFile(page, data, format === 'PNG' ? png : svg, 800)).says, `${slug}, ${format}`).toBe(LINK);
      if (format === 'PNG') expect(await corner(page, data), slug).toBeCloseTo(covers ?? 1, 2);
    }
    await goOn(page, `QR code. ${SAYS}`, slug);
  }
  expect(errors).toEqual([]);
  expect(refused).toEqual([]);
});

test('qr looks: Shuffle always finds another look and other colors, and each can be read', async ({ page }) => {
  await open(page, 'custom-qr-code');
  const pressed = (list: string) => maker(page).getByRole('list', { name: list }).locator('[aria-pressed="true"]').innerText();
  let before = [await pressed('Looks'), await pressed('Ready colors')];
  expect(before).toEqual(['Tiles', 'Grape']);
  for (let i = 0; i < 8; i++) {
    await press(page, 'Shuffle');
    const now = [await pressed('Looks'), await pressed('Ready colors')];
    expect([now[0] === before[0], now[1] === before[1]], `${before} and then ${now}`).toEqual([false, false]);
    before = now;
    expect((await readFile(page, Buffer.from(await stage(page).evaluate((el) => new XMLSerializer().serializeToString(el.querySelector('svg')!))), svg, 700)).says, `${now}`).toBe('https://healingstudio.vercel.app');
  }
});

test('qr looks: the SVG to copy is one shape for each color, in the size that is asked for, and works in HTML, React and as a URL', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = pageErrors(page), text = () => code(page).innerText();
  await open(page, 'svg-qr-code');
  await type(page, 'Link', 'example.com/spring');
  for (const [size, wide] of [['1,024 px', 1024], ['30 mm', 113], ['100 mm', 378]] as const) {
    await press(page, size);
    const { w, h, says } = await readFile(page, Buffer.from(await text()), svg, 700);
    // One pixel more or less: Safari cuts off what is behind the point.
    expect([Math.abs(w - wide) <= 1, w === h, says], `${size}: ${w}`).toEqual([true, true, LINK]);
  }
  await press(page, 'None');
  expect(await text()).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 [\d.]+ [\d.]+" role="img">/);
  // However many squares there are.
  for (const { name } of LOOKS) {
    await maker(page).getByRole('list', { name: 'Looks' }).getByRole('button', { name, exact: true }).click();
    expect((await text()).match(/<(path|rect|circle|use|image)\b/g)?.length, name).toBe(3);
  }
  await maker(page).getByRole('checkbox', { name: /^No background/ }).check();
  expect((await text()).match(/<path\b/g)?.length).toBe(2);
  await expect(maker(page).getByText(/in 2 shapes: the squares and the corner marks/)).toBeVisible();
  await press(page, 'Aurora');
  // The file is what is shown, and as large as it says.
  await press(page, '50 mm');
  const file = await save(page, 'Download'), shown = await text();
  expect([file.name, file.data.toString()]).toEqual(['example-com-spring-qr-code.svg', shown]);
  const said = Number(/([\d.]+) KB/.exec(await maker(page).getByText(/^This file has/).innerText())![1]) * 1000;
  expect(Math.abs(said - file.data.length) / file.data.length).toBeLessThan(0.05);
  expect((await readFile(page, file.data, svg, 700)).says).toBe(LINK);

  await press(page, 'Data URL');
  const url = await text();
  expect(url).toMatch(/^data:image\/svg\+xml[^\n"]*$/);
  await press(page, 'HTML');
  const html = await text();
  expect(html).toContain(`<a href="${LINK}">`);
  expect(html).toContain('src="example-com-spring-qr-code.svg" alt="QR code. Opens example.com/spring"');
  await press(page, 'React');
  const source = await text(), made = ts.transpileModule(source, { reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  expect(made.diagnostics).toEqual([]);
  const mod = { exports: {} as { QrCode: ComponentType<{ className?: string }> } }, warned: unknown[] = [], loud = console.error;
  new Function('module', 'exports', 'require', made.outputText)(mod, mod.exports, () => runtime);
  console.error = (...all) => warned.push(all);
  const markup = renderToStaticMarkup(createElement(mod.exports.QrCode, { className: 'w-40' }));
  console.error = loud;
  expect(warned).toEqual([]);
  expect(markup).toMatch(/^<svg viewBox="[^"]*" role="img" aria-label="QR code\. Opens example\.com\/spring" class="w-40">/);
  // All of them side by side, on white.
  await page.setContent(`<body style="margin:0;background:#fff"><img src="${url}" width="300" height="300" style="display:block"><div style="width:300px">${markup}</div>`);
  await page.locator('img').evaluate((i: HTMLImageElement) => i.decode());
  const { data } = await page.evaluate(() => ({ data: document.querySelector('div svg')!.outerHTML }));
  expect((await readFile(page, Buffer.from(data.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" ')), svg, 700)).says).toBe(LINK);
  expect((await readFile(page, Buffer.from(decodeURIComponent(url.slice(url.indexOf(',') + 1))), svg, 700)).says).toBe(LINK);
  expect(errors).toEqual([]);
});

test('qr looks: what somebody tries a code on is seen as it is, and the button puts it right', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = pageErrors(page), says = maker(page).getByRole('status').first(), fix = maker(page).getByRole('button', { name: /^(Put a|Cover more|Make the|Dark squares|Leave room)/ });
  await open(page, 'transparent-qr-code');
  const kept = () => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]));
  // The ready ones: what is written down about each is what there is behind the code.
  await page.addStyleTag({ content: 'main .bg-card [role=img] { visibility: hidden }' });
  const box = maker(page).locator('[role=img]').first().locator('..'), off: string[] = [];
  for (const { label, seen } of READY) {
    await press(page, label);
    if (label === 'A photo') await page.waitForLoadState('networkidle');
    await box.scrollIntoViewIfNeeded();
    const at = (await box.boundingBox())!, picture = await page.screenshot({ clip: at, scale: 'css' }), side = 33 * PER;
    const pixels = await page.evaluate(async ({ b64, side, part }) => {
      const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode();
      const c = document.createElement('canvas'), g = c.getContext('2d')!, wide = i.height * part; c.width = c.height = side; g.imageSmoothingQuality = 'high';
      g.drawImage(i, (i.width - wide) / 2, (i.height - wide) / 2, wide, wide, 0, 0, side, side);
      return Array.from(g.getImageData(0, 0, side, side).data);
    }, { b64: picture.toString('base64'), side, part: PART }), is = seenIn(pixels, side);
    for (const k of ['dark', 'light', 'busy'] as const) if (Math.abs(is[k] - seen[k]) > 0.08) off.push(`${label}: ${k} is ${is[k].toFixed(2)}, not ${seen[k]}`);
  }
  expect(off).toEqual([]);

  // Each with nothing behind it, and after a press.
  for (const [label, hard, veil] of [['A gradient', false, 0], ['Brown paper', false, 0], ['A photo', true, 60], ['Something dark', true, 60], ['A pattern', true, 70]] as const) {
    await press(page, 'Nothing');
    await press(page, label);
    await expect(says, label).toContainText(hard ? 'Hard to scan here.' : 'Easy to scan here');
    await expect(fix).toHaveCount(hard ? 1 : 0);
    if (!hard) continue;
    await fix.click();
    await expect(says, label).toContainText('Easy to scan here');
    await expect(maker(page).getByRole('slider', { name: 'How much the veil covers' })).toHaveValue(String(veil));
  }
  // White squares: not for half of the scanners, whatever is behind them.
  await press(page, 'Nothing');
  await press(page, 'Something dark');
  await type(page, 'Color of the squares, in any format', '#FFFFFF');
  await expect(says).toContainText('Half of the scanners we tried only read dark on light.');
  await fix.click();
  await expect(says).toContainText('Easy to scan here');
  // Pale ones are too close to white itself.
  await press(page, 'White');
  await type(page, 'Color of the squares, in any format', '#D9B98C');
  await expect(fix).toHaveText('Make the squares dark');
  await fix.click();
  await expect(says).toContainText('Easy to scan here');
  await maker(page).getByRole('slider', { name: 'Room around the squares' }).fill('0');
  await expect(says).toContainText('There is no room around the squares.');
  await fix.click();
  await expect(says).toContainText('Easy to scan here');

  // A picture of one's own is looked at the same way, and stays here.
  await press(page, 'Nothing');
  const input = maker(page).locator('input[type=file]');
  await input.setInputFiles('public/tools/sample-landscape.svg');
  await expect(maker(page).getByRole('button', { name: 'Your picture', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(says).toContainText('Hard to scan here.');
  await fix.click();
  await expect(says).toContainText('Easy to scan here');
  await press(page, 'Nothing');
  await input.setInputFiles({ name: 'paper.svg', mimeType: svg, buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#FDE68A"/></svg>') });
  await expect(says).toContainText('Easy to scan here');
  expect(await kept()).not.toMatch(/sample-landscape|paper\.svg|FDE68A/i);
  await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('no picture') });
  await expect(maker(page).getByRole('alert')).toBeVisible();
  expect(errors).toEqual([]);
});

test('qr looks: what a phone and a red light see of the colors', async ({ page }) => {
  await open(page, 'colored-qr-code');
  const seen = maker(page).getByRole('list', { name: 'Without its colors' }).getByRole('listitem'), numbers = async () => (await seen.allInnerTexts()).map((t) => Number(/(\d+) of 100 apart/.exec(t)![1]));
  await maker(page).getByRole('checkbox', { name: /^Gradient/ }).uncheck();
  await type(page, 'Background, in any format', '#FFFFFF');
  for (const [ink, phone, red] of [['#DC2626', 64, 14], ['#16A34A', 57, 91], ['#FACC15', 23, 2], ['#17141F', 91, 91]] as const) {
    await type(page, 'Color of the squares, in any format', ink);
    expect(await numbers(), ink).toEqual([phone, red]);
    expect(Math.round((1 - lightness(ink)) * 100)).toBe(phone);
    // The small pictures have no color left, and the squares in them are as light as the number says.
    for (const [i, apart] of [phone, red].entries()) {
      const hexes = new Set((await seen.nth(i).locator('svg').evaluate((el) => el.outerHTML)).match(/#[\da-f]{6}/gi)!.map((h) => h.toLowerCase()));
      expect([...hexes].every((h) => h.slice(1, 3) === h.slice(3, 5) && h.slice(3, 5) === h.slice(5))).toBe(true);
      expect(Math.abs(Math.min(...[...hexes].map((h) => parseInt(h.slice(1, 3), 16))) / 255 - (1 - apart / 100))).toBeLessThan(0.01);
    }
  }
  await type(page, 'Color of the squares, in any format', '#FFFFFF');
  await type(page, 'Background, in any format', '#17141F');
  await expect(seen.first()).toContainText('light on dark, which many scanners miss');
  // Too pale: one press keeps the color and makes it dark enough.
  await type(page, 'Background, in any format', '#FFFFFF');
  await type(page, 'Color of the squares, in any format', '#FACC15');
  await expect(maker(page).getByText('Hard to scan.')).toBeVisible();
  await maker(page).getByRole('status').first().locator('..').getByRole('button').click();
  await expect(maker(page).getByText('Easy to scan', { exact: true })).toBeVisible();
  expect((await numbers())[0]).toBeGreaterThanOrEqual(40);
});

test('qr looks: on a phone the code stays in view while somebody goes through what is below it', async ({ page }) => {
  test.setTimeout(90_000);
  for (const [slug, last] of [['custom-qr-code', 'Meadow'], ['colored-qr-code', 'Meadow'], ['transparent-qr-code', 'White'], ['svg-qr-code', 'Meadow'], ['qr-code-with-logo', 'Meadow']]) {
    await page.setViewportSize({ width: 375, height: 667 });
    await open(page, slug);
    const button = maker(page).getByRole('button', { name: last, exact: true }), before = await stage(page).evaluate((el) => el.innerHTML);
    await button.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight + 60));
    const at = (await stage(page).boundingBox())!, below = (await button.boundingBox())!;
    expect([at.y >= 0, at.y + at.height <= below.y, at.height < 240], `${slug}: ${JSON.stringify([at, below])}`).toEqual([true, true, true]);
    await button.click();
    await expect.poll(() => stage(page).evaluate((el) => el.innerHTML), { message: slug }).not.toBe(before);
    // On its side there is no room for that.
    await page.setViewportSize({ width: 667, height: 375 });
    await button.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 20));
    expect((await stage(page).boundingBox())!.y, slug).toBeLessThan(0);
  }
});

test('qr looks: the numbers in their words are the measured ones, and the check agrees with them', async ({ page }) => {
  expect(QR_PAGES.slice(8, 12).map((p) => p.slug)).toEqual(['custom-qr-code', 'colored-qr-code', 'transparent-qr-code', 'svg-qr-code']);
  const words = (slug: string, q: string) => qrPageBySlug(slug)!.faq.find((f) => f.q.startsWith(q))!.a, of = (name: string) => PAIRS.find((p) => p.name === name)!.of;
  expect(Object.keys(LOOK_READ)).toEqual(LOOKS.map((l) => l.name));
  expect(words('custom-qr-code', 'Which look')).toContain(`four scanners read ${LOOK_READ.Classic.bad}, and ${LOOK_READ['Fine dots'].bad} of one in Fine dots`);
  expect(words('colored-qr-code', 'Can I use yellow')).toContain(`black on yellow was read ${of('Black on yellow')} times where black on white was read 100 times. Yellow squares on white were read ${of('Yellow on white')} times`);
  expect(words('transparent-qr-code', 'How much room')).toContain(`on a photo, ${ON.plateWithoutRoom} of 100 pictures were read, and ${ON.noRoomOnDark} on a dark ground`);
  // "Down to 35 nothing happens."
  for (const { apart, of } of APART) expect(of >= 95, `${apart} apart: ${of}`).toBe(apart >= 35);
  // What the maker says of a pair is what was found: nothing about those read nearly always, "hard" about the others.
  for (const { name, ink, ground, of } of PAIRS) {
    const now = set({ ink, ground }), found = findingsOf(drawingOf(LINK, now)!, now);
    expect(found[0]?.grade ?? 0, `${name}: ${of}, ${JSON.stringify(found.map((f) => f.says))}`).toBe(of >= 95 ? 0 : 2);
  }
  for (const c of COLOURINGS) expect(findingsOf(drawingOf(LINK, set(c.set))!, set(c.set)), c.name).toEqual([]);
  // The same for what is behind a code.
  const [photo, pattern] = ['photo', 'pattern'].map((id) => READY.find((r) => r.id === id)!.seen), ink = lightness('#17141F');
  expect([ON.photo < 60, ON.veil >= 95, ON.patternWith40 < 60, ON.thickOnPattern >= 95]).toEqual([true, true, true, true]);
  expect([hardOn(photo, ink), hardOn(veiled(photo, '#FFFFFF', 0.6), ink), hardOn(veiled(pattern, '#FFFFFF', 0.4), ink), hardOn(veiled(pattern, '#FFFFFF', 0.8), ink)]).toEqual([2, 0, 2, 0]);
  // What the page draws of a red code in red light is as pale as a scanner sees it, and a white background goes away in the sample.
  await open(page, 'transparent-qr-code');
  const sample = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'In CSS' }) }).locator('[aria-hidden]').first();
  await sample.scrollIntoViewIfNeeded();
  const at = (await sample.boundingBox())!, drawn = await page.screenshot({ clip: { x: at.x + 12, y: at.y + 12, width: at.width - 24, height: at.height - 24 }, scale: 'css' }); // without its round corners
  expect(await page.evaluate(async (b64) => {
    const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode();
    const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = i.width; c.height = i.height; g.drawImage(i, 0, 0);
    const { data } = g.getImageData(0, 0, c.width, c.height); let white = 0;
    for (let k = 0; k < data.length; k += 4) if (data[k + 2] > 200) white++;
    return white;
  }, drawn.toString('base64'))).toBe(0);
});
