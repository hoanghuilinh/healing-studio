import { expect, test, type Page } from '@playwright/test';
import { KIT_PAGES } from '../src/data/kit-pages';
import { contrast } from '../src/engine/color';
import { paletteOf } from '../src/tools/color-scale/roles';
import { kitCode } from '../src/tools/design-kit/files';
import { COLOURS, DEFAULTS, NOTHING, SIZES, STARTS, isKit, kitOf, settled } from '../src/tools/design-kit/kit';
import { PRESETS as MOTIONS } from '../src/tools/easing/easing';
import { PRESETS as SHADOWS } from '../src/tools/shadow/shadow';
import { axe } from './axe';
import { pageErrors } from './errors';
import { live } from './live';

// A brand colour typed into the design kit, in the tool and on its pages, and "Yours" only for what somebody has made.

const chip = (page: Page, group: string, name: string) => page.getByRole('group', { name: group, exact: true }).getByRole('button', { name, exact: true });
const code = (page: Page, name = 'CSS') => page.getByRole('region', { name: `${name} code` });
const main = (page: Page) => page.getByRole('button', { name: /^Main color/ });
const rolesFor = (hex: string) => { const { roles } = paletteOf(kitOf({ ...DEFAULTS, colour: hex }, NOTHING).colour); return (id: string) => roles.find((r) => r.id === id)!; };
/** Types a colour into the picker of the tool. */
async function brand(page: Page, hex: string) {
  await main(page).click();
  await page.getByRole('textbox', { name: 'Hex code of Main' }).fill(hex);
  await page.keyboard.press('Escape');
}

test('design kit: a typed color is kept as #RRGGBB, and parts nobody has made are the first ready-made ones', () => {
  expect(isKit({ ...DEFAULTS, colour: '#FFC83D' })).toBe(true);
  for (const colour of ['#ffc83d', '#FFF', '#FFC83D80', 'FFC83D', 'red', '#FFC83D;}', null, 3]) expect(isKit({ ...DEFAULTS, colour }), `${colour}`).toBe(false);
  const first = { colour: COLOURS[0].id, type: SIZES[0].id, shadow: SHADOWS[0].id, motion: MOTIONS[0].id };
  expect(settled(DEFAULTS, NOTHING)).toMatchObject(first);
  expect(settled(DEFAULTS, { ...NOTHING, type: STARTS.type })).toMatchObject({ ...first, type: 'own' });
  expect(settled({ ...DEFAULTS, colour: '#FFC83D', shadow: SHADOWS[1].id }, NOTHING)).toMatchObject({ colour: '#FFC83D', shadow: SHADOWS[1].id });
  // Colours aside, they are what the other tools start with.
  const blue = { ...DEFAULTS, colour: 'blue' };
  expect(kitCode(kitOf(blue, NOTHING), 'css')).toBe(kitCode(kitOf(blue, STARTS), 'css'));
});

test('design kit: with any brand color, text reads on everything it is written on', () => {
  const wrong: string[] = [], levels = [0, 23, 46, 70, 93, 116, 139, 162, 185, 209, 232, 255];
  let exact = 0, all = 0;
  for (const r of levels) for (const g of levels) for (const b of levels) {
    const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase(), white = contrast(hex, '#FFFFFF'), role = rolesFor(hex);
    const { roles } = paletteOf(kitOf({ ...DEFAULTS, colour: hex }, NOTHING).colour), button = role('primary').light.hex;
    all++;
    for (const mode of ['light', 'dark'] as const) {
      for (const x of roles) if (x.min && x[mode].ratio! < x.min) wrong.push(`${hex} ${mode} ${x.id}: ${x[mode].ratio!.toFixed(2)}`);
      if (role('primary')[mode].hex === role('primary-hover')[mode].hex) wrong.push(`${hex} ${mode}: nothing happens under the pointer`);
    }
    // The person's own colour, wherever white or black text reads on it.
    if (white >= 4.5 || (white < 3 && white >= 1.3)) { exact++; if (button !== hex) wrong.push(`${hex}: the button is ${button}`); }
    if ((role('on-primary').light.hex === '#FFFFFF') !== contrast(button, '#FFFFFF') >= 4.5) wrong.push(`${hex}: the text of the button`);
  }
  expect(wrong).toEqual([]);
  expect(exact / all).toBeGreaterThan(0.7);
});

test('design kit: nobody has a Yours before they have made something, and it is there right after', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tools/design-kit');
  await expect(chip(page, 'Colors', 'Blue')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Shadows', SHADOWS[0].label)).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Type', SIZES[0].label)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Yours' })).toHaveCount(0);
  await expect(page.getByText('Make your own in Shadows')).toBeVisible();

  await page.goto('/tools/shadow');
  await page.getByRole('button', { name: 'Tinted' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('gs-shadow-draft-v1'))).toBeTruthy();
  await page.goto('/tools/design-kit');
  await expect(chip(page, 'Shadows', 'Yours')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Yours' })).toHaveCount(1);
  await expect(page.getByText('Yours comes from Shadows')).toBeVisible();
});

test('design kit: a typed color is the buttons, says what became of it, and goes with Undo', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tools/design-kit');
  const send = page.getByRole('region', { name: 'Sample, light' }).getByRole('button', { name: 'Send', exact: true });
  const looks = () => send.evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.color]; });
  await expect(main(page)).toContainText(/#[0-9A-F]{6}/);

  await brand(page, '#FFC83D');
  await expect(page.getByText('Main buttons are exactly this color, with black text, in light and in dark.')).toBeVisible();
  await expect.poll(looks).toEqual(['rgb(255, 200, 61)', 'rgb(0, 0, 0)']);
  await expect(main(page)).toContainText('#FFC83D');
  for (const c of COLOURS) await expect(chip(page, 'Colors', c.label)).toHaveAttribute('aria-pressed', 'false');
  // Too bright to be seen as thin lines on white: the loader takes the shade of links.
  await chip(page, 'Format', 'Loader').click();
  await expect(code(page, 'Loader')).toContainText('color: var(--link)');

  await page.waitForTimeout(450);
  await brand(page, '#1E3A8A');
  await expect(page.getByText('Main buttons are exactly this color, with white text. In dark mode they take a lighter shade of it.')).toBeVisible();
  await expect.poll(looks).toEqual(['rgb(30, 58, 138)', 'rgb(255, 255, 255)']);

  await page.waitForTimeout(450);
  await brand(page, '#3B82F6');
  const note = page.getByText(/^Main buttons take #[0-9A-F]{6}, the shade of it that white text reads on\.$/);
  await expect(note).toBeVisible();
  const shade = /#[0-9A-F]{6}/.exec((await note.textContent())!)![0];
  await expect.poll(looks).toEqual([`rgb(${[1, 3, 5].map((i) => Number.parseInt(shade.slice(i, i + 2), 16)).join(', ')})`, 'rgb(255, 255, 255)']);
  await chip(page, 'Format', 'shadcn/ui').click();
  await expect(code(page, 'shadcn/ui')).toContainText(`--primary: ${shade};`);

  await page.getByRole('banner').getByRole('button', { name: 'Undo' }).click();
  await expect(main(page)).toContainText('#1E3A8A');
  await page.reload();
  await expect(main(page)).toContainText('#1E3A8A');
  await chip(page, 'Colors', 'Green').click();
  await expect(chip(page, 'Colors', 'Green')).toHaveAttribute('aria-pressed', 'true');
  await expect(main(page)).toContainText(rolesFor('green')('primary').light.hex);
});

test('design kit pages: the color typed there is in the file, the copy, and the tool', async ({ page, browserName }) => {
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = pageErrors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [slug, file, label, typed, hex] of [
    ['shadcn-theme-generator', 'design-kit.shadcn.css', 'shadcn/ui', '#ffc83d', '#FFC83D'], ['tailwind-theme-generator', 'design-kit.tailwind.css', 'Tailwind', 'rgb(30 58 138)', '#1E3A8A'],
    ['css-design-tokens', 'design-kit.css', 'CSS', 'teal-700', '#00786F'], ['design-md-generator', 'DESIGN.md', 'AI guide', '#3B82F6', '#3B82F6'],
    ['daisyui-theme-generator', 'design-kit.daisyui.css', 'daisyUI', 'hsl(330 81% 40%)', '#B91366'], ['bootstrap-theme-generator', 'design-kit.bootstrap.css', 'Bootstrap', 'gold', '#FFD700'],
    ['mui-theme-generator', 'design-kit.mui.ts', 'Material UI', 'yellow', '#FFFF00'], ['mantine-theme-generator', 'design-kit.mantine.ts', 'Mantine', '#0f766e', '#0F766E'],
  ] as const) {
    await page.goto(`/tools/design-kit/${slug}`);
    const shown = page.getByRole('region', { name: file, exact: true }), look = KIT_PAGES.find((p) => p.slug === slug)!;
    // Until something is typed it is the file of the page, written when the site was built.
    expect(await shown.textContent(), slug).toBe(kitCode(kitOf(look.looks[0].set, NOTHING), look.format));
    await page.getByRole('textbox', { name: 'Your brand color, in any format' }).fill(typed);
    await page.getByRole('group', { name: 'Corners' }).getByRole('button', { name: 'Round' }).click();
    const set = { ...look.looks[0].set, colour: hex, radius: 18 }, made = kitCode(kitOf(set, NOTHING), look.format);
    await expect.poll(() => shown.textContent(), { message: slug }).toBe(made);
    await expect(page.getByRole('main').getByRole('status').first()).toHaveText(/^Main buttons (are exactly this color|take #)/);

    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect(page.getByText('Copied', { exact: true })).toBeVisible();
    if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText()), slug).toBe(made);
    const [saved] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: file, exact: true }).click()]);
    expect(saved.suggestedFilename()).toBe(file);
    expect(Buffer.concat(await (await saved.createReadStream()).toArray()).toString('utf8'), slug).toBe(made);

    await page.getByRole('link', { name: 'Open the design kit' }).click();
    await expect(page).toHaveURL(/\/tools\/design-kit$/);
    await expect(main(page), slug).toContainText(hex);
    expect(await code(page, label).textContent(), slug).toBe(made);
  }
  expect(errors).toEqual([]);
});

test('design kit: the sample is there before what writes the files, which is asked for again when it is lost', async ({ page }) => {
  let asked = 0;
  await page.route(/\/_next\/static\/.*\.js/, async (r) => {
    const answer = await r.fetch(), body = await answer.text();
    // The piece with the files in it. The first time it does not arrive.
    if (body.includes('Names that do not start with bs') && !asked++) return r.fulfill({ status: 404, body: 'gone' });
    return r.fulfill({ response: answer, body });
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/design-kit');
  const all = page.getByRole('banner').getByRole('button', { name: 'Download all' });
  await expect(page.getByRole('region', { name: 'Sample, light' })).toBeVisible();
  await expect(all).toBeDisabled();
  await expect(code(page, 'CSS')).toContainText('--primary: ');
  await expect(all).toBeEnabled();
  // A script can still be on its way.
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('design kit pages: what is not a color changes nothing, and a lost connection is said', async ({ page }) => {
  await page.goto('/tools/design-kit/shadcn-theme-generator');
  const field = page.getByRole('textbox', { name: 'Your brand color, in any format' }), shown = page.getByRole('region', { name: 'design-kit.shadcn.css' }), before = await shown.textContent();
  await live(page, 'main input');
  // What makes a kit comes only when it is needed. Here it does not come.
  let away = true;
  await page.route(/\/_next\/static\/.*\.js/, (r) => (away ? r.fulfill({ status: 404, body: 'gone' }) : r.continue()));
  await field.fill('nothing');
  await field.press('Enter');
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy', exact: true })).toBeEnabled();

  await field.fill('#0F7B53');
  await expect(page.getByText('A part of this tool did not load. Try again, or reload the page.')).toBeVisible();
  // The file still shown is not the one asked for.
  await expect(page.getByRole('button', { name: 'Copy', exact: true })).toBeDisabled();
  expect(await shown.textContent()).toBe(before);
  away = false;
  await page.getByRole('group', { name: 'Corners' }).getByRole('button', { name: 'Small' }).click();
  await expect(shown).toContainText('--primary: #0F7B53;');
  await expect(shown).toContainText('--radius: 6px;');
  await expect(page.getByRole('button', { name: 'Copy', exact: true })).toBeEnabled();
});

test('design kit: takes the color of the color converter, and keeps the rest of the kit', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tools/design-kit');
  await chip(page, 'Shadows', SHADOWS[1].label).click();
  await page.waitForTimeout(450);
  await page.goto('/tools/color-converter#c=C2410C');
  await page.getByText('makes the buttons, grays and dark mode of an interface from this color').getByRole('link', { name: 'Design kit' }).click();
  await expect(page).toHaveURL(/\/tools\/design-kit$/);
  await expect(main(page)).toContainText('#C2410C');
  await expect(chip(page, 'Shadows', SHADOWS[1].label)).toHaveAttribute('aria-pressed', 'true');
  // An address made up by somebody else sets nothing it should not.
  for (const query of ['?colour=red', '?colour=FFC83D%3B%7D', '?corners=900', '?corners=-1', '?corners=', '?colour=']) {
    await page.goto(`/tools/design-kit${query}`);
    await expect(main(page), query).toContainText('#C2410C');
    await expect(page.getByRole('slider', { name: 'Corners' }), query).toHaveAttribute('aria-valuetext', `${DEFAULTS.radius} px`);
  }
});

for (const theme of ['light', 'dark']) {
  test(`design kit and its pages with a brand color: no axe violations, ${theme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/tools/design-kit/shadcn-theme-generator');
      await page.getByRole('textbox', { name: 'Your brand color, in any format' }).fill('#FFC83D');
      await expect(page.getByRole('region', { name: 'design-kit.shadcn.css' })).toContainText('#FFC83D');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), `page ${width}`).toEqual([]);
      await page.goto('/tools/design-kit?colour=FFC83D');
      await expect(main(page)).toContainText('#FFC83D');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect((await axe(page)).violations.map((v) => v.id), `tool ${width}`).toEqual([]);
    }
  });
}
