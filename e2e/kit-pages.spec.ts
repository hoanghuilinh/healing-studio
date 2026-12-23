import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { KIT_PAGES, kitImage } from '../src/data/kit-pages';
import { contrast, hexToLab, labToHex } from '../src/engine/color';
import { NOTHING, kitCode, kitOf, shownVars } from '../src/tools/design-kit/files';
import { COLOURS, KIT_FORMATS, isKit } from '../src/tools/design-kit/kit';
import { axe } from './axe';

/** The variables of a theme, by the line its block starts with. */
const block = (css: string, start: string): Record<string, string> => Object.fromEntries([...css.split(`\n${start}`)[1].split('\n}')[0].matchAll(/--([a-z0-9-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
/** Ready-made colours, and typed ones from pale to nearly black. */
const BRANDS = [...COLOURS.map((c) => c.id), '#FFC83D', '#00E5FF', '#22C55E', '#F5D0FE', '#0D6EFD', '#EC4899', '#1E3A8A', '#111111'];
const WHITE = '#FFFFFF', BLACK = '#000000';

test('design kit pages: kits of ready-made parts, pictures, sitemap and 404', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const there = async (src: string) => expect((await request.get(src)).status(), src).toBe(200);
  for (const p of KIT_PAGES) {
    expect(sitemap).toContain(`/tools/design-kit/${p.slug}</loc>`);
    await there(`/og/kit-${p.slug}.jpg`);
    for (const [i, l] of p.looks.entries()) {
      expect(isKit(l.set) && !Object.values(l.set).includes('own'), `${p.slug} ${i}`).toBe(true);
      await there(kitImage(p.slug, i).src);
    }
  }
  expect((await request.get('/tools/design-kit/nothing')).status()).toBe(404);
});

test('design kit pages: the tool opens on the same file as the page shows', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const { slug, format } of KIT_PAGES) {
    const { file, label, dark } = KIT_FORMATS.find((f) => f.id === format)!;
    await page.goto(`/tools/design-kit/${slug}`);
    const shown = await page.getByRole('region', { name: file, exact: true }).textContent();
    await page.getByRole('link', { name: 'Open the design kit' }).click();
    await expect(page).toHaveURL(/\/tools\/design-kit$/);
    expect(await page.getByRole('region', { name: `${label} code` }).textContent(), slug).toBe(shown);
    // How dark mode is turned on has the name it has in that library.
    await expect(page.getByRole('group', { name: 'Dark mode' }).getByRole('button', { name: dark ?? '.dark class', exact: true }), slug).toBeVisible();
  }
});

test('design kit: the shadcn/ui file has every name shadcn/ui reads, and text on each colour reads', () => {
  const blocks = (css: string) => [':root {', '.dark {'].map((s) => block(css, s));
  const theirs = blocks(readFileSync('src/app/globals.css', 'utf8'));
  for (const c of COLOURS) {
    const ours = blocks(kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, colour: c.id }, NOTHING), 'shadcn'));
    ours.forEach((mode, i) => {
      expect(Object.keys(mode).sort()).toEqual(Object.keys(theirs[i]).sort());
      for (const [back, text] of [...Object.keys(mode).filter((n) => n.endsWith('-foreground')).map((n) => [n.replace('-foreground', ''), n]), ['background', 'foreground'], ['background', 'muted-foreground'], ['background', 'destructive']]) {
        expect(contrast(mode[back], mode[text]), `${c.id} ${i ? 'dark' : 'light'}: ${text} on ${back}`).toBeGreaterThanOrEqual(4.5);
      }
      // The destructive button: its text on a tenth of the same colour over the page.
      const tint = `#${[1, 3, 5].map((k) => Math.round(parseInt(mode.destructive.slice(k, k + 2), 16) * 0.1 + parseInt(mode.background.slice(k, k + 2), 16) * 0.9).toString(16).padStart(2, '0')).join('')}`;
      expect(contrast(tint, mode.destructive), `${c.id} ${i ? 'dark' : 'light'}: destructive button`).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test('design kit: the two daisyUI themes are whole, and text on each colour reads', () => {
  const filled = ['primary', 'secondary', 'accent', 'neutral', 'info', 'success', 'warning', 'error'];
  // Every name a theme of daisyUI 5 has.
  const names = [...['100', '200', '300', 'content'].map((n) => `color-base-${n}`), ...filled.flatMap((n) => [`color-${n}`, `color-${n}-content`]), 'radius-selector', 'radius-field', 'radius-box', 'size-selector', 'size-field', 'border', 'depth', 'noise'];
  for (const colour of BRANDS) {
    const css = kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, colour }, NOTHING), 'daisyui');
    for (const mode of ['light', 'dark']) {
      const theme = block(css, `@plugin "daisyui/theme" {\n  name: "${mode}";`), said = (what: string) => `${colour} ${mode}: ${what}`;
      expect(Object.keys(theme)).toEqual(names);
      for (const n of filled) expect(contrast(theme[`color-${n}`], theme[`color-${n}-content`]), said(n)).toBeGreaterThanOrEqual(4.5);
      for (const n of ['100', '200', '300']) expect(contrast(theme[`color-base-${n}`], theme['color-base-content']), said(n)).toBeGreaterThanOrEqual(n === '300' ? 6 : 7);
      // Its soft buttons, alerts and badges: the colour as text on 8% of itself over a card.
      for (const n of ['secondary', 'accent', 'info', 'success', 'warning', 'error']) {
        const [own, card] = [hexToLab(theme[`color-${n}`]), hexToLab(theme['color-base-100'])];
        expect(contrast(labToHex([0, 1, 2].map((i) => own[i] * 0.08 + card[i] * 0.92) as [number, number, number]), theme[`color-${n}`]), said(`soft ${n}`)).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
  // Dark mode as the kit has it.
  const [byClass, bySystem] = (['class', 'system'] as const).map((dark) => kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, dark }, NOTHING), 'daisyui'));
  expect(byClass).toContain('prefersdark: false;');
  expect(bySystem).toContain('prefersdark: true;');
});

test('design kit: text reads on every colour of the Bootstrap file, quiet text and links too', () => {
  for (const colour of BRANDS) {
    const css = kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, colour }, NOTHING), 'bootstrap');
    const day = block(css, ':root,\n[data-bs-theme=light] {'), night = { ...day, ...block(css, '[data-bs-theme=dark] {') };
    for (const [mode, v] of [['light', day], ['dark', night]] as const) {
      const reads = (text: string, back: string, what: string) => expect(contrast(text, back), `${colour} ${mode}: ${what}`).toBeGreaterThanOrEqual(4.5);
      for (const back of ['bs-body-bg', 'surface', 'bs-tertiary-bg', 'bs-secondary-bg']) for (const text of ['bs-body-color', 'bs-emphasis-color', 'bs-secondary-color', 'bs-link-color']) reads(v[text], v[back], `${text} on ${back}`);
      for (const c of ['primary', 'secondary', 'success', 'info', 'warning', 'danger']) {
        reads(v[`on-${c}`], v[`bs-${c}`], c);
        if (c !== 'secondary') reads(v[`on-${c}`], v[`${c}-hover`], `${c} under the pointer`);
        reads(v[`bs-${c}-text-emphasis`], v[`bs-${c}-bg-subtle`], `${c} subtle`);
      }
      // The numbers Bootstrap puts an opacity to are those of the colour beside them.
      for (const [name, numbers] of Object.entries(v).filter(([n]) => n.endsWith('-rgb'))) expect(numbers, name).toBe([1, 3, 5].map((i) => parseInt(v[name.slice(0, -4)].slice(i, i + 2), 16)).join(', '));
    }
    // .bg-primary and the others are the same in both modes: white text on them, dark on warning and info, and on a bright brand.
    const [bright] = [day['on-primary'] === BLACK];
    for (const c of ['primary', 'secondary', 'success', 'danger', 'warning', 'info']) {
      const hex = `#${new RegExp(`\\.bg-${c} \\{ background-color: rgba\\((\\d+), (\\d+), (\\d+),`).exec(css)!.slice(1).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
      expect(contrast(hex, c === 'warning' || c === 'info' || (bright && c === 'primary') ? BLACK : WHITE), `${colour}: bg-${c}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  const [byClass, bySystem] = (['class', 'system'] as const).map((dark) => kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, dark }, NOTHING), 'bootstrap'));
  expect(byClass).not.toContain('<script>');
  expect(bySystem).toContain("matchMedia('(prefers-color-scheme: dark)')");
});

test('design kit: Bootstrap reads the file: a button, a card and dark mode by its attribute', async ({ page }) => {
  // The part of Bootstrap 5.3 that this needs, in its own words.
  const theirs = `body { background-color: var(--bs-body-bg); color: var(--bs-body-color); }
    .btn { color: var(--bs-btn-color); background-color: var(--bs-btn-bg); border: 1px solid var(--bs-btn-border-color); border-radius: var(--bs-border-radius); }
    .btn:hover { color: var(--bs-btn-hover-color); background-color: var(--bs-btn-hover-bg); } .btn-primary { --bs-btn-color: #fff; --bs-btn-bg: #0d6efd; --bs-btn-hover-bg: #0b5ed7; }
    .card { --bs-card-bg: var(--bs-body-bg); background-color: var(--bs-card-bg); border-radius: var(--bs-card-border-radius); }`;
  const css = kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, colour: '#FFC83D', radius: 20 }, NOTHING), 'bootstrap');
  await page.setContent(`<style>${theirs}</style><style>${css}</style><body><button class="btn btn-primary">Go</button><div class="card"><h5 class="card-title">Title</h5></div>`);
  const seen = () => page.evaluate(() => { const of = (s: string) => getComputedStyle(document.querySelector(s)!); return [of('.btn').backgroundColor, of('.btn').color, of('.btn').borderRadius, of('.card').backgroundColor, of('.card').borderRadius, of('body').backgroundColor]; });
  const light = await seen();
  expect(light.slice(0, 5)).toEqual(['rgb(255, 200, 61)', 'rgb(0, 0, 0)', '14px', 'rgb(255, 255, 255)', '20px']);
  await page.evaluate(() => { document.documentElement.dataset.bsTheme = 'dark'; });
  const dark = await seen();
  expect(dark[5]).not.toBe(light[5]);
  expect(dark[3]).not.toBe(dark[5]);
});

/** Runs a theme file the way a JavaScript project does. Of the library there is only what the file takes from it. */
function run(code: string) {
  const given = { createTheme: (t: unknown) => t, colorsTuple: (c: unknown) => c, defaultVariantColorsResolver: (input: unknown) => input };
  const body = code.replace(/^import .*$/m, '').replace(/^export /gm, '');
  return new Function(...Object.keys(given), `${body}\nreturn { theme, resolver: typeof resolver === 'undefined' ? null : resolver };`)(...Object.values(given));
}

test('design kit: the Material UI theme is plain JavaScript, whole, and its text reads on every colour', () => {
  for (const colour of BRANDS) {
    const code = kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, colour }, NOTHING), 'mui'), { theme } = run(code);
    // Next.js takes a theme with functions in it only from a file that says so first.
    expect(code.startsWith(`'use client';`)).toBe(true);
    expect(theme.shadows).toHaveLength(25);
    const own = theme.components.MuiCssBaseline.styleOverrides;
    for (const [mode, vars] of [['light', own[':root']], ['dark', own[':root.dark']]] as const) {
      const { palette: p } = theme.colorSchemes[mode], reads = (text: string, back: string, what: string) => expect(contrast(text, back), `${colour} ${mode}: ${what}`).toBeGreaterThanOrEqual(4.5);
      for (const c of ['primary', 'secondary', 'error', 'warning', 'info', 'success']) for (const shade of ['main', 'dark']) reads(p[c].contrastText, p[c][shade], `${c}.${shade}`);
      for (const back of ['default', 'paper']) for (const text of [p.text.primary, p.text.secondary, p.primary.main, p.primary.dark]) reads(text, p.background[back], `${text} on ${back}`);
      for (const s of ['error', 'warning', 'info', 'success']) { reads(p.Alert[`${s}Color`], p.Alert[`${s}StandardBg`], `${s} alert`); reads(p.Alert[`${s}FilledColor`], p.Alert[`${s}FilledBg`], `filled ${s} alert`); }
      reads(p.SnackbarContent.color, p.SnackbarContent.bg, 'snackbar');
      // Where primary is a deeper shade, buttons have the colour itself.
      if (vars['--brand']) for (const back of ['--brand', '--brand-hover']) reads(vars['--on-brand'], vars[back], back);
      for (const size of ['sm', 'md', 'lg', 'xl']) expect(vars[`--shadow-${size}`], size).toBeTruthy();
    }
    if (colour === '#FFC83D') expect([own[':root']['--brand'], own[':root.dark']['--brand']]).toEqual([colour, colour]);
  }
  const system = kitCode(kitOf({ ...KIT_PAGES[0].looks[0].set, dark: 'system' }, NOTHING), 'mui'), { theme } = run(system);
  expect(theme.cssVariables.colorSchemeSelector).toBe('media');
  expect(theme.components.MuiCssBaseline.styleOverrides['@media (prefers-color-scheme: dark)'][':root']['--focus']).toMatch(/^#/);
});

test('design kit: the Mantine theme has ten shades of each colour, and text reads on them in both modes', () => {
  for (const colour of BRANDS) {
    const kit = kitOf({ ...KIT_PAGES[0].looks[0].set, colour }, NOTHING), code = kitCode(kit, 'mantine'), { theme, resolver } = run(code), { colors } = theme;
    expect(code.startsWith(`'use client';`)).toBe(true);
    for (const [name, shades] of Object.entries<string[]>(colors)) { expect(shades, name).toHaveLength(10); expect(new Set(shades).size, `${colour}: ten different shades of ${name}`).toBe(10); for (const s of shades) expect(s, name).toMatch(/^#[0-9A-F]{6}$/); }
    // Words on what is filled: white, or black where Mantine finds the sixth shade light. The same in both modes.
    const wordsOn = (hex: string) => (contrast(hex, BLACK) * 0.05 - 0.05 > theme.luminanceThreshold ? BLACK : WHITE);
    const { light, dark } = resolver();
    for (const name of Object.keys(colors).filter((n) => n !== 'dark')) for (const shade of [6, 7]) expect(contrast(colors[name][shade], wordsOn(colors[name][6])), `${colour}: ${name}.${shade}`).toBeGreaterThanOrEqual(4.5);
    const button = colors.vivid ?? colors.brand, night = shownVars(kit, true, 'mantine');
    // The sample of dark mode has the button that comes out there.
    expect([night['--primary'], night['--on-primary']]).toEqual([colors.vivid ? button[6] : dark['--mantine-color-brand-filled'] ?? button[6], wordsOn(button[6])]);
    if (dark['--mantine-color-brand-filled']) expect(contrast(dark['--mantine-color-brand-filled'], wordsOn(colors.brand[6])), `${colour}: filled in dark mode`).toBeGreaterThanOrEqual(4.5);
    for (const [mode, vars] of [['light', light], ['dark', dark]] as const) {
      const value = (name: string): string => { const v = vars[`--mantine-color-${name}`] ?? name, step = /^var\(--mantine-color-(.+)\)$/.exec(v)?.[1]; return step ? value(step) : /^\w+-\d$/.test(v) ? colors[v.split('-')[0]][v.at(-1)] : v; };
      const [page, card, ink, quiet] = mode === 'light' ? [value('body'), WHITE, value('text'), value('dimmed')] : [colors.dark[7], colors.dark[6], colors.dark[0], colors.dark[2]];
      const reads = (text: string, back: string, what: string) => expect(contrast(text, back), `${colour} ${mode}: ${what}`).toBeGreaterThanOrEqual(4.5);
      for (const back of [page, card]) for (const text of [ink, quiet, value('anchor'), value('error'), value('placeholder')]) reads(text, back, `${text} on ${back}`);
      for (const name of ['brand', 'gray', 'red', 'green', 'yellow', 'blue']) for (const back of ['light', 'light-hover']) reads(value(`${name}-light-color`), value(`${name}-${back}`), `${name} ${back}`);
    }
  }
});

test('design kit pages: the names of the colors are those of the file, with the colors it has', async ({ page }) => {
  for (const { slug, format, looks, names, scales } of KIT_PAGES) {
    await page.goto(`/tools/design-kit/${slug}`);
    const list = page.locator('section', { has: page.getByRole('heading', { name: 'Its colors by name' }) }).getByRole('listitem');
    // The scale for bright colors is there only for those.
    await expect(list, slug).toHaveText(names?.map(([name, text]) => `${text && 'AaAa'}${name.replace(/^(bs|color)-/, '')}`) ?? scales?.map(([, label]) => label).filter((label) => label !== 'vivid') ?? []);
    if (!names && !scales) continue;
    // Its main color, before and after another one is typed.
    const main = names ? list.filter({ hasText: /^AaAaprimary(\.main)?$/ }).first().locator('span span').first() : list.first().locator('span span').nth(6), field = page.getByRole('textbox', { name: 'Your brand color, in any format' });
    const from = async () => (await main.evaluate((el) => getComputedStyle(el).backgroundColor)).match(/\d+/g)!.map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase();
    expect(kitCode(kitOf(looks[0].set, NOTHING), format), slug).toContain(await from());
    await field.fill('#1E3A8A');
    await expect.poll(from, { message: slug }).toBe('1E3A8A');
    if (!scales) continue;
    await field.fill('#FFC83D');
    await expect(list, slug).toHaveCount(scales.length);
    expect(await list.nth(1).locator('span span').nth(6).evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 200, 61)');
  }
});

for (const theme of ['light', 'dark']) {
  test(`design kit pages: no axe violations and nothing wider than a phone, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const [slug, width] of [['tailwind-theme-generator', 320], ['shadcn-theme-generator', 320], ['daisyui-theme-generator', 1280], ['bootstrap-theme-generator', 320], ['mui-theme-generator', 320], ['mantine-theme-generator', 320], ['design-md-generator', 320], ['css-design-tokens', 1280]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/tools/design-kit/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), slug).toEqual([]);
    }
  });
}
