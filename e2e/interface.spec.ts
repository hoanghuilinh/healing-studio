import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { compile } from 'tailwindcss';

async function save(page: Page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download' }).click()]);
  return { name: file.suggestedFilename(), text: Buffer.concat(await (await file.createReadStream()).toArray()).toString() };
}
const format = (page: Page, name: string) => page.getByRole('group', { name: 'Format' }).getByRole('button', { name, exact: true }).click();

test('shadows: every level is higher than the last, and every export holds the same shadows', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/shadow');
  await expect(page.getByRole('heading', { level: 1, name: 'Shadows' })).toBeVisible();
  const css = await save(page);
  expect(css.name).toBe('shadows.css');
  const [light, dark] = css.text.split('@media (prefers-color-scheme: dark)').map((part) => [...part.matchAll(/--shadow-(\w+): ([^;]+);/g)]);
  expect(light.map((m) => m[1])).toEqual(['xs', 'sm', 'md', 'lg', 'xl']);
  expect(dark).toHaveLength(5);
  // The browser takes each value, and the last layer falls further at every level.
  const falls = await page.evaluate((all) => all.map((v) => {
    const d = document.createElement('div');
    d.style.boxShadow = v;
    return d.style.boxShadow ? Number(v.split(', ').at(-1)!.match(/^\S+ ([\d.]+)px/)![1]) : -1;
  }), light.map((m) => m[2]));
  expect(falls).toEqual([1, 2, 4, 8, 16]);
  await expect(page.getByRole('button', { name: 'Copy the light shadow md' })).toHaveCSS('box-shadow', /rgba\(16, 24, 40/);

  await format(page, 'Tailwind');
  const tw = (await save(page)).text;
  expect(tw).toContain('--shadow-md: var(--elevation-md);');
  expect(tw).toContain(`--elevation-md: ${light[2][2]};`);
  await format(page, 'Tokens');
  const tokens = await save(page);
  expect(tokens.name).toBe('shadows.tokens.json');
  const { shadow } = JSON.parse(tokens.text);
  expect(shadow.light.$type).toBe('shadow');
  expect(shadow.light.xl.$value).toHaveLength(4);
  expect(shadow.light.xl.$value.at(-1).offsetY).toEqual({ value: 16, unit: 'px' });
  await format(page, 'AI guide');
  const guide = await save(page);
  expect(guide.name).toBe('shadows.md');
  expect(guide.text).toContain('do not add a border');
});

test('shadows: light from the side, no edge, tint and layers; the draft comes back', async ({ page }) => {
  await page.goto('/tools/shadow');
  await page.getByRole('button', { name: 'Side light' }).click();
  await page.getByRole('checkbox', { name: /Hairline edge/ }).uncheck();
  await page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: '1' }).click();
  await page.getByRole('button', { name: /^Shadow color/ }).click();
  await page.getByRole('textbox', { name: 'Hex code of Shadow' }).fill('#C0392B');
  await page.keyboard.press('Escape');
  const tile = page.getByRole('button', { name: 'Copy the light shadow xl' });
  // One layer, falling to the right of a light on the left.
  await expect(tile).toHaveCSS('box-shadow', /^rgba\(192, 57, 43, 0\.2\) 13\.\d+px 19\.\d+px/);
  await page.reload();
  await expect(tile).toHaveCSS('box-shadow', /^rgba\(192, 57, 43, 0\.2\) 13\.\d+px 19\.\d+px/);
  await page.getByRole('button', { name: 'In an interface' }).click();
  await expect(page.getByRole('img', { name: 'Sample interface, dark' })).toBeAttached();
});

test('easing: curves and springs reach every export, and the browser takes them', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tools/easing');
  await expect(page.getByRole('heading', { level: 1, name: 'Easing' })).toBeVisible();
  const calm = (await save(page)).text;
  expect(calm).toContain('--ease-enter: cubic-bezier(0.2, 0.8, 0.2, 1);\n  --duration-enter: 260ms;');
  expect(calm).toContain('prefers-reduced-motion');

  await page.getByRole('button', { name: 'Playful' }).click();
  const css = await save(page);
  expect(css.name).toBe('motion.css');
  const spring = css.text.match(/--ease-enter: (linear\([^;]+\));/)![1];
  // It overshoots, ends at the end, and matches the spring worked out here step by step.
  const got = await page.evaluate((easing) => {
    const a = document.body.animate([{ marginLeft: '0px' }, { marginLeft: '1000px' }], { duration: 1000, easing, fill: 'both' });
    a.pause();
    const out = Array.from({ length: 51 }, (_, i) => { a.currentTime = i * 20; return parseFloat(getComputedStyle(document.body).marginLeft) / 1000; });
    a.cancel();
    return out;
  }, spring);
  const total = Number(css.text.match(/--duration-enter: (\d+)ms/)![1]) / 1000;
  await format(page, 'Motion');
  const ts = (await save(page)).text;
  const [k, c] = ts.match(/enter: \{ type: 'spring', stiffness: ([\d.]+), damping: ([\d.]+), mass: 1 \}/)!.slice(1).map(Number);
  let x = 0, v = 0;
  const dt = total / 50000;
  const want = [0];
  for (let i = 1; i <= 50000; i++) { v += (k * (1 - x) - c * v) * dt; x += v * dt; if (i % 1000 === 0) want.push(x); }
  got.forEach((g, i) => expect(Math.abs(g - want[i]), `at ${i * 2}%`).toBeLessThan(0.02));
  expect(Math.max(...got)).toBeGreaterThan(1.1);
  expect(got[50]).toBeCloseTo(1, 3);

  await format(page, 'SwiftUI');
  expect((await save(page)).text).toContain(`static let enter = Animation.interpolatingSpring(mass: 1, stiffness: ${k}, damping: ${c})`);
  await format(page, 'Tailwind');
  expect((await save(page)).text).toMatch(/--ease-move: linear\(.*\);\n {2}--transition-duration-move: \d+ms;/);
  await format(page, 'AI guide');
  expect((await save(page)).text).toContain('| `exit` | 180 ms |');
});

test('easing: drag a handle, use its slider, pause, and the draft comes back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/easing');
  await page.getByRole('group', { name: 'Edit' }).getByRole('button', { name: 'Exit' }).click();
  const value = page.getByRole('listitem').filter({ hasText: 'Exit' }).locator('p').nth(1);
  await expect(value).toHaveText('cubic-bezier(0.6, 0, 0.9, 0.4)');
  const handle = page.locator('[data-handle="1"]');
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 60, box.y + box.height / 2 - 40, { steps: 4 });
  await page.mouse.up();
  await expect(value).toHaveText(/^cubic-bezier\(0\.3\d*, 0\.4\d*, 0\.9, 0\.4\)$/);
  await page.getByRole('slider', { name: 'Second handle, time' }).focus();
  await page.keyboard.press('Home');
  await expect(value).toHaveText(/^cubic-bezier\(0\.3\d*, 0\.4\d*, 0, 0\.4\)$/);
  const now = await value.textContent();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.reload();
  await expect(value).toHaveText(now!);
});

test('easing: waits for Play when the person prefers less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tools/easing');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  const moving = () => page.evaluate(() => document.querySelector('[aria-labelledby="canvas-name"]')!.getAnimations({ subtree: true }).length);
  await page.waitForTimeout(1500);
  expect(await moving()).toBe(0);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(moving).toBeGreaterThan(0);
});

test('design kit: takes your work from the other tools, and the sample works', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tools/shadow');
  await page.getByRole('button', { name: 'Tinted' }).click();
  await page.goto('/tools/easing');
  await page.getByRole('button', { name: 'Quick' }).click();
  await page.goto('/tools/color-scale#c=C2185B');
  await expect(page.getByRole('list', { name: 'Your colors' }).getByRole('listitem')).toHaveCount(1);
  await page.goto('/tools/design-kit');
  const code = page.getByRole('region', { name: 'CSS code' });
  await expect(code).toContainText('#C2185B');
  await expect(code).toContainText('58 91 255');
  await expect(code).toContainText('--duration-enter: 180ms');
  await page.getByRole('button', { name: 'Green' }).click();
  await expect(code).not.toContainText('#C2185B');

  const sample = page.getByRole('region', { name: 'Sample, light' });
  await sample.getByRole('button', { name: 'Options' }).click();
  await sample.getByRole('button', { name: 'Archive' }).click();
  await expect(sample.getByRole('button', { name: 'Options' })).toHaveAttribute('aria-expanded', 'false');
  await sample.getByRole('switch').click();
  await expect(sample.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  await sample.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(sample.getByRole('button', { name: 'Sending' })).toBeVisible();
  await expect(sample.getByRole('status')).toHaveText('Report sent');
});

test('design kit: glass and skeleton in the colors of the kit, also after Tailwind', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tools/design-kit');
  const css = async (name: string) => (await page.getByRole('region', { name: `${name} code` }).textContent())!;
  expect(await css('CSS')).not.toContain('.glass');
  await page.getByRole('group', { name: 'Glass' }).getByRole('button', { name: 'Clear' }).click();
  const plain = await css('CSS');
  // Clear is 16% on its own; a kit never goes below what text needs.
  expect(Number(/--glass-fill: rgb\([\d ]+\/ (\d+)%/.exec(plain)![1])).toBeGreaterThan(40);
  const sample = page.getByRole('region', { name: 'Sample, dark' });
  await sample.getByRole('button', { name: 'Refresh' }).click();
  await expect(sample.locator('[aria-busy=true]')).toBeVisible();
  await expect(sample.locator('[aria-busy=true]')).toHaveCount(0);
  await format(page, 'Tailwind');
  const tw = await css('Tailwind');
  const built = (await compile(tw, { loadStylesheet: async () => ({ path: '', base: '', content: readFileSync('node_modules/tailwindcss/index.css', 'utf8') }) })).build(['glass', 'skeleton']);
  const looks = [];
  for (const sheet of [plain, built]) {
    await page.setContent(`<style>${sheet}</style><div class="glass">x</div><div class="skeleton">x</div>`);
    looks.push(await page.locator('div').evaluateAll((all) => all.map((d) => { const c = getComputedStyle(d); return [c.backgroundColor, c.backgroundImage, c.color, c.borderRadius, c.backdropFilter, c.animationDuration].join(' | '); })));
  }
  expect(looks[0]).toEqual(looks[1]);
  expect(looks[0][0]).toContain('blur(8px)');
  expect(looks[0][1]).toContain('linear-gradient');
});

test('design kit: every file in a ZIP, the browser and Tailwind read them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tools/design-kit');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('banner').getByRole('button', { name: 'Download all' }).click()]);
  expect(file.suggestedFilename()).toBe('design-kit.zip');
  const zip = Buffer.concat(await (await file.createReadStream()).toArray()).toString('latin1');
  for (const name of ['design-kit.css', 'design-kit.tailwind.css', 'design-kit.shadcn.css', 'design-kit.daisyui.css', 'design-kit.bootstrap.css', 'design-kit.mui.ts', 'design-kit.mantine.ts', 'DESIGN.md', 'loader.html', 'loader.tsx']) expect(zip).toContain(name);
  // Sounds only when asked for: a file and a chapter in the guide.
  expect(zip).not.toContain('ui-sounds.js');
  await page.getByRole('group', { name: 'Sounds' }).getByRole('button', { name: 'Wood' }).click();
  await format(page, 'Sounds');
  await expect(page.getByRole('region', { name: 'Sounds code' })).toContainText('export function play');
  await format(page, 'AI guide');
  await expect(page.getByRole('region', { name: 'AI guide code' })).toContainText('## Sounds');
  await page.getByRole('group', { name: 'Sounds' }).getByRole('button', { name: 'None' }).click();
  await format(page, 'Loader');
  await expect(page.getByRole('region', { name: 'Loader code' })).toContainText('color: var(--primary)');
  await format(page, 'CSS');

  // The CSS on an empty page: every variable resolves, in light and in dark.
  const css = (await page.getByRole('region', { name: 'CSS code' }).textContent())!;
  await format(page, 'Tailwind');
  const tw = (await page.getByRole('region', { name: 'Tailwind code' }).textContent())!;
  await page.getByRole('button', { name: '.dark class' }).click();
  const twClass = (await page.getByRole('region', { name: 'Tailwind code' }).textContent())!;
  await format(page, 'AI guide');
  const guide = (await page.getByRole('region', { name: 'AI guide code' }).textContent())!;
  for (const [, name] of guide.matchAll(/var\(--([a-z0-9-]+)\)/g)) expect(css, name).toContain(`--${name}: `);

  const theme = async (source: string) => (await compile(source, { loadStylesheet: async () => ({ path: '', base: '', content: readFileSync('node_modules/tailwindcss/index.css', 'utf8') }) }))
    .build(['bg-page', 'bg-primary', 'text-on-primary', 'shadow-lg', 'rounded-md', 'ease-enter', 'duration-enter', 'dark:bg-fill']);
  const built = await theme(tw);
  const show = async () => {
    await page.setContent(`<style>${built}</style><div class="bg-primary text-on-primary shadow-lg rounded-md ease-enter duration-enter">x</div>`);
    return page.locator('div').evaluate((d) => { const s = getComputedStyle(d); return { back: s.backgroundColor, shadow: s.boxShadow, radius: s.borderRadius, ease: s.transitionTimingFunction, time: s.transitionDuration }; });
  };
  await page.emulateMedia({ colorScheme: 'light' });
  const light = await show();
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await show();
  expect(light).toMatchObject({ radius: '7px', ease: 'cubic-bezier(0.2, 0.8, 0.2, 1)', time: '0.26s' });
  expect(light.back).not.toBe('rgba(0, 0, 0, 0)');
  expect(dark.back).not.toBe(light.back);
  expect(dark.shadow).not.toBe(light.shadow);
  expect(await theme(twClass)).toMatch(/\.dark/);
});

for (const theme of ['light', 'dark'] as const) {
  for (const [path, first, views] of [['shadow', 'Shadow', ['Levels', 'Export', 'Shadow']], ['easing', 'Motion', ['Values', 'Export', 'Motion']], ['design-kit', 'Parts', ['Export', 'Parts']]] as const) {
    test(`${path}: no axe violations, ${theme}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
      await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/tools/${path}`);
      await page.getByRole('heading', { name: first, level: 2, exact: true }).waitFor();
      const check = async (where: string) => {
        const { violations } = await axe(page);
        expect(violations.map((v) => `${where} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
      };
      await check('1280');
      await page.getByRole('button', { name: { shadow: 'In an interface', easing: 'Springy', 'design-kit': 'Orange' }[path] }).click();
      await check('1280 second');
      await page.setViewportSize({ width: 375, height: 812 });
      for (const name of views) {
        await page.getByRole('group', { name: 'Panels' }).getByRole('button', { name }).click();
        await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
        await check(`375 ${name}`);
      }
    });
  }
}
