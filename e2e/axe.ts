import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * Runs axe once the page has settled: popovers, dialogs and list highlights fade in, and a
 * colour-contrast check made mid-fade sees half-transparent text (this made CI flaky).
 * Endless animations (spinners, the moving canvas) are not waited for.
 *
 * Code and values must not be translated by a browser either: where people write 0,24 it would make that of 0.24.
 * And the words of a result or a status stand in an element of their own: Orca passes over those that stand directly in it
 * when it reads the whole page, and says only "status bar".
 */
export async function axe(page: Page) {
  // Two frames first: WebKit starts an opening animation a frame late, and would look settled.
  await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))));
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity),
  );
  expect(await page.evaluate(() => [...document.querySelectorAll('.font-mono, .select-all')].filter((e) => !e.matches('input, textarea') && [e, ...e.querySelectorAll('*')].some((x) =>
    (x as HTMLElement).translate && !x.closest('code, kbd, .sr-only') && [...x.childNodes].some((n) => n instanceof Text && n.data.trim()))).map((e) => e.outerHTML.slice(0, 160))), 'says translate="no"').toEqual([]);
  expect(await page.evaluate(() => [...document.querySelectorAll('main :is(output, :is(p, div)[role=status]):not(.sr-only)')].filter((e) =>
    [...e.childNodes].some((n) => n instanceof Text && n.data.trim())).map((e) => e.outerHTML.slice(0, 160))), 'words in an element of their own').toEqual([]);
  // Large enough to press, and none on top of another (WCAG 2.2): axe leaves this one out unless asked.
  return new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
}
