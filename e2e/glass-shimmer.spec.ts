import { axe } from './axe';
import { expect, test, type Page } from '@playwright/test';
import { ratioText } from '../src/engine/color';
import { readingOf } from '../src/tools/glass/glass';

const format = (page: Page, name: string) => page.getByRole('group', { name: 'Format' }).getByRole('button', { name, exact: true }).click();
const code = async (page: Page, name: string) => (await page.getByRole('region', { name: `${name} code` }).textContent())!;
const luminance = ([r, g, b]: number[]) => { const f = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };

test('glass: the exported class reads over black and over white, in both modes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/glass');
  await expect(page.getByRole('heading', { level: 1, name: 'Frosted glass' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.getByText('may not read').first()).toBeVisible();
  while (await page.getByRole('button', { name: /^Set the fill to/ }).count()) await page.getByRole('button', { name: /^Set the fill to/ }).first().click();
  await expect(page.getByText(/mode: reads/)).toHaveCount(2);
  const css = await code(page, 'CSS');
  expect(css).toContain('prefers-reduced-transparency');
  const other = await page.context().newPage();
  for (const scheme of ['light', 'dark'] as const) for (const behind of ['#000', '#fff']) {
    await other.emulateMedia({ colorScheme: scheme });
    await other.setContent(`<style>${css}</style><body style="margin:0;background:${behind}"><div class="glass" style="width:200px;height:200px"></div>`);
    const text = (await other.locator('.glass').evaluate((x) => getComputedStyle(x).color)).match(/\d+/g)!.map(Number);
    // What the browser really paints in the middle of the glass.
    const png = (await other.screenshot({ clip: { x: 90, y: 90, width: 20, height: 20 } })).toString('base64');
    const seen = await other.evaluate(async (b64) => { const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d')!; g.drawImage(i, 5, 5, 1, 1, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }, png);
    const [hi, lo] = [luminance(text), luminance(seen)].sort((a, b) => b - a);
    expect((hi + 0.05) / (lo + 0.05), `${scheme} over ${behind}: ${seen}`).toBeGreaterThan(4.4);
  }
});

test('glass: a picture of your own goes behind it and stays out of storage', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/glass');
  await page.getByLabel('Picture to put behind the glass').setInputFiles('public/gradients/bars-gradient.webp');
  await expect(page.getByRole('button', { name: 'Your picture' })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('[data-glass=dark]').evaluate((x) => x.style.background)).toContain('blob:');
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toMatch(/blob:|data:image/);
  await format(page, 'Tailwind');
  expect(await code(page, 'Tailwind')).toContain('@utility glass {');
  await page.getByRole('button', { name: 'A dark class' }).click();
  expect(await code(page, 'Tailwind')).toContain('.dark {');
});

test('shimmer: every kind moves, hides its light at both ends and stands still on request', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/shimmer');
  await expect(page.getByRole('heading', { level: 1, name: 'Shimmer' })).toBeVisible();
  const other = await page.context().newPage();
  for (const [kind, name] of [['Skeleton', 'skeleton'], ['Text', 'shimmer-text'], ['Button', 'shimmer-button']]) {
    await page.getByRole('group', { name: 'On', exact: true }).getByRole('button', { name: kind }).click();
    if (kind !== 'Skeleton') await expect(page.getByText(/mode: reads/)).toHaveCount(2);
    // The widest, most slanted light there is.
    for (const s of ['Width', 'Lean']) { await page.getByRole('slider', { name: s }).focus(); await page.keyboard.press('End'); }
    const css = await code(page, 'CSS');
    expect(css).not.toMatch(/NaN|undefined/);
    await other.emulateMedia({ reducedMotion: 'no-preference' });
    await other.setContent(`<style>${css}</style><body style="margin:0"><div class="${name}" style="width:200px;height:100px;border-radius:0">Words</div>`);
    const shot = async (at: number) => {
      await other.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }), at);
      return (await other.locator(`.${name}`).screenshot()).toString('base64');
    };
    const loop = await other.evaluate(() => Number(document.getAnimations()[0].effect!.getComputedTiming().duration));
    const start = await shot(0), pass = Number(/(\d[\d.]*)%, to/.exec(css)![1]) / 100 * loop;
    expect(await shot(pass / 2), `${kind}: the light is there half way`).not.toBe(start);
    expect(await shot(loop - 1), `${kind}: and gone at the end`).toBe(start);
    await other.emulateMedia({ reducedMotion: 'reduce' });
    expect(await other.evaluate(() => document.getAnimations().length)).toBe(0);
  }
  await page.getByRole('button', { name: 'Pause' }).click();
  expect(await page.evaluate(() => document.querySelector('main')!.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)).toBe(0);
  await format(page, 'AI guide');
  expect(await code(page, 'AI guide')).toContain('class="shimmer-button"');
});

for (const theme of ['light', 'dark'] as const) for (const width of [1280, 375]) {
  test(`glass and shimmer: axe and no sideways scroll, ${theme} ${width}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Accessibility runs once, in Chromium');
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await page.setViewportSize({ width, height: 812 });
    for (const [path, tabs] of [['glass', ['Text', 'Export']], ['shimmer', ['Words', 'Export']]] as const) {
      await page.goto(`/tools/${path}`);
      await page.getByRole('button', { name: 'Save and share' }).waitFor();
      for (const tab of width < 1024 ? [null, ...tabs] : [null]) {
        if (tab) await page.getByRole('tab', { name: tab }).or(page.getByRole('button', { name: tab, exact: true })).first().click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        expect((await axe(page)).violations.map((v) => `${path} ${tab}: ${v.id}`)).toEqual([]);
      }
    }
  });
}

test('glass: text reads on every colour once the fill is set, mid tones too', () => {
  for (let i = 0; i < 4096; i++) {
    const glass = `#${[i >> 8, (i >> 4) & 15, i & 15].map((n) => (n * 17).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
    const { need } = readingOf(glass, 50), after = readingOf(glass, need);
    expect(after.ratio, glass).toBeGreaterThanOrEqual(4.5);
  }
  expect(ratioText(4.47)).toBe('4.4:1');
});

test('shimmer: a skeleton and a button live in one project; standing still shows no light', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/shimmer');
  const alone = await code(page, 'CSS');
  await page.getByRole('group', { name: 'On', exact: true }).getByRole('button', { name: 'Button' }).click();
  const button = await code(page, 'CSS');
  const other = await page.context().newPage();
  const look = async (css: string) => {
    await other.setContent(`<style>${css}</style><div class="skeleton" style="width:200px;height:20px"></div>`);
    return other.locator('.skeleton').evaluate((x) => { const a = x.getAnimations()[0], c = getComputedStyle(x); return [c.backgroundImage, c.animationDuration, JSON.stringify(a && (a.effect as KeyframeEffect).getKeyframes().map((k) => k.offset))].join(); });
  };
  expect(await look(alone + button)).toBe(await look(alone));
  await other.emulateMedia({ reducedMotion: 'reduce' });
  expect(await look(alone)).toMatch(/^none/);
});
