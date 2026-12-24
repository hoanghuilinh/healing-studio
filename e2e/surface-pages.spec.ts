import { axe } from './axe';
import { expect, test } from '@playwright/test';
import { COLLECTIONS } from '../src/data/collections';
import { examplesOf } from '../src/data/examples';
import { EASING_PAGES } from '../src/data/easing-pages';
import { GLASS_PAGES } from '../src/data/glass-pages';
import { SCALE_PAGES } from '../src/data/scale-pages';
import { SHADOW_PAGES } from '../src/data/shadow-pages';
import { SHIMMER_PAGES } from '../src/data/shimmer-pages';
import { SOUND_PAGES } from '../src/data/sound-pages';
import { isMotionSet } from '../src/tools/easing/easing';
import { contrast } from '../src/engine/color';
import { isSettings, scalesOf } from '../src/tools/color-scale/settings';
import { isSounds } from '../src/tools/ui-sounds/sounds';
import { isShadow } from '../src/tools/shadow/shadow';
import { isGlass, readingOf } from '../src/tools/glass/glass';
import { isShimmer, readingOf as wordsOf } from '../src/tools/shimmer/shimmer';
import { settled } from './settled';

const URLS = [...GLASS_PAGES.map((p) => `/tools/glass/${p.slug}`), ...SHIMMER_PAGES.map((p) => `/tools/shimmer/${p.slug}`),
  ...SHADOW_PAGES.map((p) => `/tools/shadow/${p.slug}`), ...EASING_PAGES.map((p) => `/tools/easing/${p.slug}`),
  ...SCALE_PAGES.map((p) => `/tools/color-scale/${p.slug}`), ...SOUND_PAGES.map((p) => `/tools/ui-sounds/${p.slug}`)];

test('example pages: every look is one the tool accepts, and its text reads', () => {
  for (const p of GLASS_PAGES) p.looks.forEach(({ set }, i) => {
    expect(isGlass(set), `${p.slug} ${i}`).toBe(true);
    // The code holds both modes, so both have to read.
    for (const c of [set.light, set.dark]) expect(readingOf(c, set.fill).ratio, `${p.slug} ${i}`).toBeGreaterThanOrEqual(4.5);
  });
  for (const p of SHIMMER_PAGES) p.looks.forEach(({ set }, i) => {
    expect(isShimmer(set), `${p.slug} ${i}`).toBe(true);
    for (const dark of [false, true]) expect(wordsOf(set, dark) ?? 21, `${p.slug} ${i}`).toBeGreaterThanOrEqual(4.5);
  });
  for (const p of SHADOW_PAGES) p.looks.forEach(({ set }, i) => expect(isShadow(set), `${p.slug} ${i}`).toBe(true));
  for (const p of EASING_PAGES) p.looks.forEach(({ set }, i) => expect(isMotionSet(set), `${p.slug} ${i}`).toBe(true));
  for (const p of SOUND_PAGES) p.looks.forEach(({ set }, i) => expect(isSounds(set), `${p.slug} ${i}`).toBe(true));
  // The pages say that step 600 carries text on white, also when it is the colour itself.
  for (const p of SCALE_PAGES) p.looks.forEach(({ set }, i) => {
    expect(isSettings(set), `${p.slug} ${i}`).toBe(true);
    expect(contrast(scalesOf(set)[0].shades.find((s) => s.step === 600)!.hex, '#FFFFFF'), `${p.slug} ${i}`).toBeGreaterThanOrEqual(4.5);
  });
});

test('example pages: in the sitemap, each with its own title, card, questions and code', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const titles = new Set<string>();
  await Promise.all(URLS.map(async (url) => {
    expect(sitemap).toContain(`${url}</loc>`);
    const res = await request.get(url), html = await res.text();
    expect(res.status()).toBe(200);
    titles.add(html.match(/<title>([^<]+)/)![1]);
    expect(html).toMatch(new RegExp(`rel="canonical" href="[^"]*${url}"`));
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain({ glass: 'prefers-reduced-transparency', shimmer: '@keyframes', shadow: 'box-shadow: var(', easing: '--ease-enter', 'color-scale': '-600: #', 'ui-sounds': 'export function play' }[url.split('/')[2]]!);
    expect((await request.get(`/og/${url.split('/').slice(2).join('-')}.jpg`)).status(), url).toBe(200);
  }));
  expect(titles.size).toBe(URLS.length);
  for (const tool of ['glass', 'shimmer', 'shadow', 'easing', 'color-scale', 'ui-sounds']) for (const slug of ['no-such-page', 'x.y']) expect((await request.get(`/tools/${tool}/${slug}`)).status(), slug).toBe(404);
});

test('example pages: phone width, axe in both themes, the box stops the light', async ({ page, browserName }) => {
  // The narrowest screen first (WCAG reflow), then a phone.
  await page.setViewportSize({ width: 320, height: 700 });
  for (const url of URLS) {
    await settled(page);
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(320);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  for (const theme of ['light', 'dark']) for (const url of URLS) {
    await page.addInitScript((t) => localStorage.setItem('gs-theme', t), theme);
    await settled(page);
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBe(375);
    if (/shimmer|easing/.test(url)) {
      const running = () => page.evaluate(() => document.querySelector('main')!.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
      expect(await running(), url).toBeGreaterThan(0);
      await page.getByRole('checkbox', { name: 'Pause the animations' }).check();
      await expect.poll(running, url).toBe(0);
    }
    if (browserName === 'chromium') expect((await axe(page)).violations.map((v) => `${url} ${theme}: ${v.id}`)).toEqual([]);
  }
});

test('example pages: a look opens in the tool', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/glass/dark-glass-panel');
  await page.getByRole('link', { name: 'Dark, fill 74%, blur 32 px, corners 20 px' }).click();
  await expect(page).toHaveURL(/\/tools\/glass$/);
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('blur(32px)');
  await page.goto('/tools/shimmer/button-shine');
  await page.getByRole('link', { name: 'Open it in the tool' }).click();
  await expect(page).toHaveURL(/\/tools\/shimmer$/);
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('.shimmer-button');
  await page.goto('/tools/easing/spring-animation');
  await page.getByRole('link', { name: 'Spring, 460 ms, bounce 50%' }).click();
  await expect(page).toHaveURL(/\/tools\/easing$/);
  await expect(page.getByRole('slider', { name: 'Bounce' })).toHaveAttribute('aria-valuetext', '50%');
  await page.goto('/tools/shadow/colored-shadow');
  await page.getByRole('link', { name: /^#0F6B5C on light/ }).click();
  await expect(page).toHaveURL(/\/tools\/shadow$/);
  await expect(page.getByRole('region', { name: 'CSS code' })).toContainText('rgb(15 107 92');
});

test('pages for a kind of maker: every example they link to is a page', async ({ request }) => {
  const links = new Set<string>();
  for (const c of COLLECTIONS) for (const { tool } of c.steps) for (const e of examplesOf(tool)) links.add(e.href);
  const html = await (await request.get('/for/app-makers')).text();
  expect(html).toContain('href="/tools/glass/glass-card"');
  expect(links.size).toBeGreaterThan(20);
  await Promise.all([...links].map(async (href) => expect((await request.get(href)).status(), href).toBe(200)));
});

test('modal animation: its CSS opens and closes a real dialog softly, and keeps it in its place', async ({ page, browserName }) => {
  await page.goto('/tools/easing/modal-animation');
  const css = await page.getByRole('region', { name: 'CSS code' }).textContent();
  // Ten times slower, to look inside. Far down a page, where a dialog that loses its place is nowhere to be seen.
  await page.setContent(`<!doctype html><style>${css!.replaceAll('ms;', '0ms;')}</style><div style="height: 4000px"></div><dialog>Hello</dialog>`);
  const state = () => page.evaluate(() => { const d = document.querySelector('dialog')!, s = getComputedStyle(d), box = d.getBoundingClientRect(); return { opacity: +s.opacity, display: s.display, run: d.getAnimations().length, middle: box.top + box.height / 2 - innerHeight / 2 }; });
  await page.evaluate(() => { scrollTo(0, 1500); document.querySelector('dialog')!.showModal(); });
  await expect.poll(async () => (await state()).opacity, { intervals: [50] }).toBeGreaterThan(0); // the first frame may take a while
  const opening = await state();
  expect(opening.opacity).toBeLessThan(1);
  expect(Math.abs(opening.middle)).toBeLessThan(2);
  await page.evaluate(() => { document.querySelector('dialog')!.getAnimations().forEach((a) => a.finish()); document.querySelector('dialog')!.close(); });
  await page.waitForTimeout(150);
  const closing = await state();
  if (browserName !== 'chromium' && closing.display === 'none') return; // closed at once, as the page says of Firefox and some versions of Safari
  expect(closing.display).toBe('block');
  expect(closing.run).toBeGreaterThan(0);
  expect(Math.abs(closing.middle)).toBeLessThan(2);
});

test('modal animation: paused, the dialog shows', async ({ page }) => {
  await page.goto('/tools/easing/modal-animation');
  await page.getByRole('checkbox', { name: 'Pause the animations' }).check();
  expect(await page.locator('[data-stage] [data-dialog]').evaluate((e) => [getComputedStyle(e).opacity, e.getAnimations().length])).toEqual(['1', 0]);
});

test('sound pages: play and download on the page, and the tool opens on that sound', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => {
    const w = window as unknown as { played: number };
    w.played = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a: []) { w.played++; return start.apply(this, a); };
  });
  await page.goto('/tools/ui-sounds/error-sound');
  const played = () => page.evaluate(() => (window as unknown as { played: number }).played);
  expect(await played()).toBe(0);
  await page.getByRole('button', { name: 'Play the error sound, Soft' }).click();
  await expect.poll(played).toBe(1);
  await page.getByRole('button', { name: 'Play the error sound, Arcade' }).click();
  await expect.poll(played).toBe(2);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'WAV' }).click()]);
  expect(file.suggestedFilename()).toBe('error-sound.wav');
  const code = await page.getByRole('region', { name: 'JavaScript code' }).textContent();
  expect(code).toContain('error');
  expect(code).not.toContain('success');
  await page.getByRole('link', { name: /^Arcade:/ }).click();
  await expect(page).toHaveURL(/\/tools\/ui-sounds$/);
  await expect(page.getByRole('button', { name: 'Arcade', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('palette pages: a look opens in the tool as your color', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/tools/color-scale/green-color-palette');
  await page.getByRole('link', { name: /^#0F766E at step/ }).click();
  await expect(page).toHaveURL(/\/tools\/color-scale$/);
  await expect(page.getByRole('button', { name: /^Change green, #0F766E/ })).toBeVisible();
});
