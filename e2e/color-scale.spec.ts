import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';

/** WCAG contrast with white, worked out here so the tool does not mark its own homework. */
const onWhite = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  return { name: file.suggestedFilename(), text: Buffer.concat(await (await file.createReadStream()).toArray()).toString() };
}
const cssOf = (text: string) => Object.fromEntries([...text.matchAll(/--([a-z0-9-]+): (#[0-9A-F]{6});/g)].map((m) => [m[1], m[2]]));

test('colour scales: steps keep their promise on any hue; own colour kept or not; every export', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  // Hard ones: a yellow, a pure blue, a pale pink, a near black.
  await page.goto('/tools/color-scale#c=FFD400-0000FF-FFE4EC-101418');
  await expect(page.getByRole('heading', { level: 1, name: 'Colour scales' })).toBeVisible();
  await expect(page).toHaveURL(/\/tools\/color-scale$/);

  // Kept: each colour is in its own scale, untouched.
  const kept = Object.values(cssOf((await save(page)).text));
  for (const hex of ['#FFD400', '#0000FF', '#FFE4EC', '#101418']) expect(kept).toContain(hex);

  await page.getByRole('checkbox', { name: /Keep my colour/ }).uncheck();
  const css = await save(page);
  expect(css.name).toBe('colour-scales.css');
  const all = cssOf(css.text);
  expect(Object.keys(all)).toHaveLength(5 * 11);
  for (const [name, hex] of Object.entries(all)) {
    const step = Number(name.match(/\d+$/)![0]);
    const least = step >= 700 ? 7 : step >= 600 ? 4.5 : step >= 500 ? 3 : 1;
    expect(onWhite(hex), `${name} ${hex}`).toBeGreaterThanOrEqual(least);
  }

  const format = page.getByRole('group', { name: 'Format' });
  await format.getByRole('button', { name: 'Tailwind' }).click();
  await page.getByRole('button', { name: 'OKLCH' }).click();
  expect((await save(page)).text).toMatch(/@theme \{\n {2}--color-[a-z]+-50: oklch\(/);
  await format.getByRole('button', { name: 'Tokens' }).click();
  const tokens = await save(page);
  expect(tokens.name).toBe('colour-scales.tokens.json');
  const { neutral } = JSON.parse(tokens.text);
  expect(neutral.$type).toBe('color');
  expect(neutral['600'].$value.hex).toBe(all['neutral-600'].toLowerCase());
  await format.getByRole('button', { name: 'SVG' }).click();
  expect((await save(page)).text.match(/<rect /g)).toHaveLength(55);
});

test('colour scales: add, name, remove and undo; contrast on other grounds; the draft comes back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/color-scale');
  const list = page.getByRole('list', { name: 'Your colours' });
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('group', { name: 'blue scale' })).toContainText('your colour is 600');

  // Two colours may ask for the same name: each still gets its own.
  await page.getByRole('textbox', { name: 'Name of colour 1' }).fill('My Brand');
  await page.getByRole('textbox', { name: 'Name of colour 2' }).fill('my brand');
  await expect(page.getByRole('group', { name: 'my-brand scale' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'my-brand-2 scale' })).toBeVisible();

  await list.getByRole('button', { name: 'Change my-brand,' }).click();
  await page.getByRole('textbox', { name: 'Hex code of my-brand' }).fill('#1FA36B');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^Copy my-brand 500/ })).toContainText('1FA36B');

  const row = page.getByRole('row', { name: /^950/ });
  await expect(row).toContainText('AAA');
  await page.getByRole('group', { name: 'Text on' }).getByRole('button', { name: 'Black' }).click();
  await expect(row).toContainText('Not for text');

  await page.getByRole('button', { name: 'Add colour' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(3);
  await page.getByRole('button', { name: 'Remove my-brand-2' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(list.getByRole('listitem')).toHaveCount(3);

  await page.reload();
  await expect(list.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('group', { name: 'my-brand scale' })).toContainText('your colour is 500');
});

test('colour scales: in an interface, and which text is hard to read', async ({ page }) => {
  await page.goto('/tools/color-scale#c=8F70A5');
  await page.getByRole('button', { name: 'In an interface' }).click();
  await expect(page.getByRole('img', { name: 'Sample interface, dark' })).toBeAttached();
  // This purple is step 600 but only 4.1:1 against white: said, and fixed by letting the step move.
  await expect(page.getByText(/button label, light \(4\.1:1\)/)).toBeVisible();
  await page.getByRole('checkbox', { name: /Keep my colour/ }).uncheck();
  await expect(page.getByText('All text here can be read.')).toBeVisible();
});

test('colour scales: roles in light and dark, and in every export', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/color-scale#c=8F70A5');
  await page.getByRole('button', { name: 'Roles', exact: true }).click();
  await expect(page.getByText(/^Hard to read: on-primary, light \(4\.1:1\)\./)).toBeVisible();
  await page.getByRole('checkbox', { name: /Keep my colour/ }).uncheck();
  await expect(page.getByText('Every role can be read.')).toBeVisible();
  await expect(page.getByRole('row', { name: /^primary-soft/ })).toContainText('100');

  // Off: the file is the scales alone, as before. On: every role points at a step that is in the file.
  expect((await save(page)).text).not.toContain('--page');
  await page.getByRole('checkbox', { name: /Export roles/ }).check();
  const css = (await save(page)).text;
  const [light, dark] = css.split('@media (prefers-color-scheme: dark)');
  const steps = new Set([...light.matchAll(/--([a-z-]+-\d+):/g)].map((m) => m[1]));
  for (const part of [light, dark]) {
    expect(part).toMatch(/--on-danger-soft: var\(--danger-\d+\);/);
    for (const [, name] of part.matchAll(/var\(--([a-z0-9-]+)\)/g)) expect(steps).toContain(name);
  }
  // Text on what it sits on, from the file itself.
  const hex = (part: string, id: string) => { const v = part.match(new RegExp(`--${id}: ([^;]+);`))![1]; return v[0] === '#' ? v : light.match(new RegExp(`${v.slice(4, -1)}: (#[0-9A-F]{6});`))![1]; };
  const ratio = (a: string, b: string) => { const x = onWhite(a), y = onWhite(b); return Math.max(x, y) / Math.min(x, y); };
  for (const part of [light, dark]) {
    for (const [ink, ground] of [['ink', 'page'], ['ink', 'fill'], ['ink-quiet', 'surface'], ['ink-quiet', 'page'], ['link', 'surface'], ...['primary', 'success', 'warning', 'danger', 'info'].flatMap((n) => [[`on-${n}`, n], [`on-${n}`, `${n}-hover`], [`on-${n}-soft`, `${n}-soft`]])]) {
      expect(ratio(hex(part, ink), hex(part, ground)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  const format = page.getByRole('group', { name: 'Format' });
  await format.getByRole('button', { name: 'Tokens' }).click();
  const tokens = JSON.parse((await save(page)).text);
  expect(tokens.role.dark.page.$value).toBe('{neutral.950}');
  expect(tokens.neutral['950'].$value.hex).toMatch(/^#/);
  await format.getByRole('button', { name: 'AI guide' }).click();
  expect((await save(page)).text).toContain('| `var(--primary)` |');
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /Export roles/ })).toBeChecked();
});

test('colour scales: the image palette sends its colours over', async ({ page }) => {
  await page.goto('/tools/image-palette');
  await expect(page.getByRole('list', { name: 'Colours' }).getByRole('listitem')).toHaveCount(6);
  const panels = page.getByRole('group', { name: 'Panels' });
  if (await panels.isVisible()) await panels.getByRole('button', { name: 'Palette' }).click();
  await page.getByRole('link', { name: 'Make colour scales' }).click();
  await expect(page).toHaveURL(/\/tools\/color-scale$/);
  await expect(page.getByRole('list', { name: 'Your colours' }).getByRole('listitem')).toHaveCount(6);
});

for (const theme of ['light', 'dark'] as const) {
  test(`colour scales: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/tools/color-scale');
    await page.getByRole('group', { name: 'neutral scale' }).waitFor();
    let { violations } = await axe(page);
    expect(violations.map((v) => `1280 ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.getByRole('button', { name: 'In an interface' }).click();
    ({ violations } = await axe(page));
    expect(violations.map((v) => `1280 interface ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.getByRole('button', { name: 'Roles', exact: true }).click();
    ({ violations } = await axe(page));
    expect(violations.map((v) => `1280 roles ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    await page.setViewportSize({ width: 375, height: 812 });
    const panels = page.getByRole('group', { name: 'Panels' });
    for (const name of ['Contrast', 'Export', 'Colours']) {
      await panels.getByRole('button', { name }).click();
      await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
      ({ violations } = await axe(page));
      expect(violations.map((v) => `375 ${name} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
    }
  });
}

test('colour scales: accents become plain letters, and a colour called Role keeps its scale', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/color-scale');
  const names = page.getByRole('list', { name: 'Your colours' }).getByRole('textbox');
  await names.first().fill('Đỏ tươi');
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('--do-tuoi-500:');
  await names.first().fill('Role');
  await page.getByRole('checkbox', { name: /Export roles/ }).check();
  await page.getByRole('group', { name: 'Format' }).getByRole('button', { name: 'Tokens' }).click();
  const tokens = JSON.parse((await page.getByRole('region', { name: 'Tokens code' }).textContent())!);
  for (const [, scale, step] of JSON.stringify(tokens.role).matchAll(/\{([a-z0-9-]+)\.(\d+)\}/g)) expect(tokens[scale]?.[step], `${scale}.${step}`).toBeTruthy();
});
