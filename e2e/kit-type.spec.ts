import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { compile } from 'tailwindcss';
import { kitCode, kitFiles } from '../src/tools/design-kit/files';
import { DEFAULTS, isKit, kitOf, type KitSettings } from '../src/tools/design-kit/kit';
import { typeCode } from '../src/tools/type-scale/export';
import { nameOf, rolesOf, sizeAt, stepsOf } from '../src/tools/type-scale/scale';
import { DEFAULTS as TYPE, PRESETS } from '../src/tools/type-scale/settings';

// Type in the design kit: the scale of the other tool goes into every file, and the sample is set in it.

const NOTHING = { colour: null, shadow: null, motion: null, loader: null, sound: null, glass: null, shimmer: null, type: null };
const own = { ...TYPE, ...PRESETS.find((p) => p.id === 'landing')!.set, heading: 'serif' as const, weight: 500 };
const kit = (patch: Partial<KitSettings>) => kitOf({ ...DEFAULTS, ...patch }, { ...NOTHING, type: own });
const chip = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true });

test('design kit: type is the person’s own, a ready-made one or none, and kits from before have none', () => {
  expect(isKit(DEFAULTS) && isKit({ ...DEFAULTS, type: undefined }) && isKit({ ...DEFAULTS, type: 'none' }) && isKit({ ...DEFAULTS, type: 'article' })).toBe(true);
  expect(isKit({ ...DEFAULTS, type: 'nothing' })).toBe(false);
  expect(kit({}).type).toEqual(own);
  expect(kitOf(DEFAULTS, NOTHING).type).toEqual(TYPE);
  // Ready-made ones are the same for everybody, whatever fonts they last chose.
  expect(kit({ type: 'app' }).type).toEqual({ ...TYPE, ...PRESETS.find((p) => p.id === 'app')!.set });
  for (const type of ['none', undefined]) {
    const plain = kit({ type });
    expect(plain.type).toBeNull();
    for (const [name, text] of kitFiles(plain)) expect(text, name).not.toMatch(/--text-|--leading-|--font-|## Type/);
  }
});

test('design kit: the same rules for text as in the files of Type scale', () => {
  const part = (text: string, from: string) => text.slice(text.indexOf(from));
  const css = typeCode(own, 'css'), theme = typeCode(own, 'tailwind');
  expect(kitCode(kit({}), 'css')).toContain(part(css, ':root'));
  expect(kitCode(kit({}), 'tailwind')).toContain(part(theme, '@theme'));
  expect(kitCode(kit({}), 'tailwind').match(/@import "tailwindcss"/g)).toHaveLength(1);
  const guide = kitCode(kit({}), 'guide');
  expect(guide).toContain('| `--text-6xl` |'.replace('6xl', nameOf(own.up)));
  expect(guide.indexOf('## Colours')).toBeLessThan(guide.indexOf('## Type'));
  expect(guide.indexOf('## Type')).toBeLessThan(guide.indexOf('## Shadows'));
});

test('design kit: comes from Type scale by its link, shows in the sample, and goes with None', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // A kit from before type was in it.
  await page.addInitScript(() => { if (!sessionStorage.getItem('been')) { sessionStorage.setItem('been', '1'); localStorage.setItem('gs-design-kit-draft-v1', JSON.stringify({ colour: 'green', shadow: 'soft', motion: 'calm', radius: 12, dark: 'class' })); } });
  await page.goto('/tools/design-kit');
  await expect(chip(page, 'Type', 'None')).toHaveAttribute('aria-pressed', 'true');
  const code = page.getByRole('region', { name: 'CSS code' }), sample = page.getByRole('region', { name: 'Sample, light' });
  await expect(code).not.toContainText('--text-');
  await expect(sample.getByText('Good morning, Sam')).toHaveCount(0);

  await page.goto('/tools/type-scale#start=landing');
  await chip(page, 'Font of the headings', 'Serif').click();
  await page.getByRole('main').getByRole('link', { name: 'Design kit', exact: true }).first().click();
  await expect(page).toHaveURL(/\/tools\/design-kit$/);
  await expect(chip(page, 'Type', 'Yours')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Colours', 'Green')).toHaveAttribute('aria-pressed', 'true'); // the rest of the kit is as it was
  await expect(code).toContainText('--font-heading: ui-serif');

  // The sample is a small screen: each size is what a page as wide would show.
  const set = { ...TYPE, ...PRESETS.find((p) => p.id === 'landing')!.set }, roles = rolesOf(set);
  const width = await sample.evaluate((s) => { const c = getComputedStyle(s); return s.clientWidth - Number.parseFloat(c.paddingLeft) - Number.parseFloat(c.paddingRight); });
  for (const [words, role] of [['Good morning, Sam', 'h1'], ['12,480', 'h2'], ['Three reports are waiting for you.', 'body'], ['Visitors this week', 'small'], ['success', 'caption']] as const) {
    const px = Number.parseFloat(await sample.getByText(words, { exact: true }).evaluate((e) => getComputedStyle(e).fontSize));
    expect(px, words).toBeCloseTo(sizeAt(set, stepsOf(set).find((x) => x.step === roles[role])!, width), 1);
  }
  expect(await sample.getByText('Good morning, Sam').evaluate((e) => getComputedStyle(e).fontFamily)).toContain('ui-serif');

  // The Tailwind theme gives the sizes of the CSS, on a page of its own.
  const css = (await code.textContent())!;
  await chip(page, 'Format', 'Tailwind').click();
  const theme = (await page.getByRole('region', { name: 'Tailwind code' }).textContent())!;
  await chip(page, 'Type', 'None').click();
  await expect(sample.getByText('Good morning, Sam')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Tailwind code' })).not.toContainText('--text-');
  const names = stepsOf(set).map((x) => x.name);
  const built = (await compile(theme, { loadStylesheet: async () => ({ path: '', base: '', content: readFileSync('node_modules/tailwindcss/index.css', 'utf8') }) })).build(names.map((n) => `text-${n}`));
  const sizes = async () => page.locator('p, h1, h2, h3, h4').evaluateAll((all) => all.map((e) => { const c = getComputedStyle(e); return [c.fontSize, c.lineHeight, c.letterSpacing, c.fontFamily].join(' | '); }));
  const headings = '<h1>x</h1><h2>x</h2><h3>x</h3><h4>x</h4>';
  await page.setContent(`<style>${css}</style>${names.map((n) => `<p style="font-size: var(--text-${n}); line-height: var(--leading-${n}); letter-spacing: var(--tracking-${n})">x</p>`).join('')}${headings}`);
  const plain = await sizes();
  await page.setContent(`<style>${built}</style>${names.map((n) => `<p class="text-${n}">x</p>`).join('')}${headings}`);
  expect(await sizes()).toEqual(plain);
  expect(new Set(plain).size).toBeGreaterThan(8);
});

test('design kit: a font that is not on this device is said, and every tool leads to the kit', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((s) => localStorage.setItem('gs-type-scale-draft-v1', s), JSON.stringify({ ...TYPE, text: 'own', textName: 'No Such Font' }));
  await page.goto('/tools/design-kit');
  await expect(page.getByText('“No Such Font” is not on this device')).toBeVisible();
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('--font-text: "No Such Font", system-ui');
  await chip(page, 'Type', 'Article').click();
  await expect(page.getByText('is not on this device')).toHaveCount(0);

  for (const [tool, part, group] of [['color-scale', 'colour', 'Colours'], ['shadow', 'shadow', 'Shadows'], ['easing', 'motion', 'Motion'], ['loader', 'loader', 'Loader'], ['ui-sounds', 'sound', 'Sounds'], ['glass', 'glass', 'Glass'], ['type-scale', 'type', 'Type']] as const) {
    await page.goto(`/tools/${tool}`);
    const link = page.getByRole('main').getByRole('link', { name: 'Design kit', exact: true }).first();
    await expect(link, tool).toHaveAttribute('href', `/tools/design-kit?yours=${part}`);
    await link.click();
    await expect(page, tool).toHaveURL(/\/tools\/design-kit$/);
    await expect(chip(page, group, 'Yours'), tool).toHaveAttribute('aria-pressed', 'true');
  }
});
