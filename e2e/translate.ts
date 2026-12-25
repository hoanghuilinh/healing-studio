import type { Page } from '@playwright/test';

export const WAYS = ['chrome', 'safari', 'firefox'] as const;

/** What the translator below makes of some words: a tilde on the last letter of each. */
export const told = (words: string) => words.replace(/\p{L}\p{M}*(?=[^\p{L}\p{M}]|$)/gu, (l) => `${l}\u0303`);

/**
 * Translates a page, and goes on with what comes into it, as the browsers do it. None of the functions that `src/lib/translated.ts` stands
 * before is used here: a real translator runs apart from the page and has its own.
 * Returns what turns it off again, with the page in English as before (Chrome only).
 */
export async function translate(page: Page, how: (typeof WAYS)[number]): Promise<() => Promise<void>> {
  await page.evaluate((way) => {
    const say = (t: string) => t.replace(/\p{L}\p{M}*(?=[^\p{L}\p{M}]|$)/gu, (l) => `${l}\u0303`);
    const pieces = () => {
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), found: Text[] = [];
      while (walk.nextNode()) { const t = walk.currentNode as Text; if (t.data.trim() && !t.parentElement!.closest('script, style, svg, code, kbd, pre, textarea, noscript, title, font, [translate=no]')) found.push(t); }
      return found;
    };
    const stand = (box: Element) => [...box.childNodes].map((n) => [n, n instanceof Text ? n.data : ''] as const);
    const same = (box: Element, was: ReturnType<typeof stand>) => box.isConnected && box.childNodes.length === was.length && stand(box).every(([n, words], i) => n === was[i][0] && words === was[i][1]);
    const shown = new Map<Node, Text>(), known = new WeakMap<Text, string>();
    let work: () => (() => void) | undefined;

    // Chrome: a <font> before each piece, then the piece goes. It never looks at a piece twice, nor again into an element with a label that it has translated.
    if (way === 'chrome') {
      const shut = new WeakSet<Element>(), inside = (e: Element | null): boolean => !!e && (shut.has(e) || inside(e.parentElement));
      document.documentElement.classList.add('translated-ltr');
      work = () => {
        const list = pieces().filter((t) => !known.has(t) && !inside(t.parentElement)).map((t) => [t, t.data] as const);
        for (const [t, words] of list) known.set(t, words);
        for (const e of document.querySelectorAll('[aria-label], [title], [placeholder]')) shut.add(e);
        return list.length ? () => {
          for (const [t, words] of list) if (t.parentNode) { const font = document.createElement('font'); font.append(say(words)); t.before(font); t.remove(); shown.set(font, t); }
        } : undefined;
      };
    } else {
      work = () => {
        const boxes = new Map(pieces().filter((t) => known.get(t) !== t.data).map((t) => [t.parentElement!, stand(t.parentElement!)]));
        return boxes.size ? () => {
          for (const [box, was] of boxes) if (same(box, was)) {
            const kids = [...box.childNodes], now: Node[] = [], said = new Map<Text, string>();
            for (const n of kids) {
              const last = now.at(-1);
              // Safari: a new piece for each. Firefox: what stands side by side becomes one, the first; the other pieces are dropped, and so are the comments.
              if (!(n instanceof Text)) { if (way === 'safari' || n.nodeType === 1) now.push(n); }
              else if (way === 'safari') { const t = new Text(); said.set(t, n.data); now.push(t); }
              else if (last instanceof Text) said.set(last, said.get(last) + n.data);
              else { said.set(n, n.data); now.push(n); }
            }
            for (const [t, words] of said) { t.data = say(words); known.set(t, t.data); }
            for (const n of kids.reverse()) n.remove();
            for (const n of now) box.append(n);
          }
        } : undefined;
      };
    }

    // The words are away for a moment, as if a server translated them.
    let timer = 0;
    const next = () => { if (!timer) { const then = work(); if (then) timer = window.setTimeout(() => { then(); timer = 0; next(); }, 20); } };
    const watch = new MutationObserver(next);
    watch.observe(document.body, { childList: true, subtree: true, characterData: true });
    next();
    Object.assign(window, { inEnglish: () => {
      watch.disconnect(); clearTimeout(timer);
      document.documentElement.classList.remove('translated-ltr');
      for (const [font, t] of shown) if (font.parentNode) (font as HTMLElement).replaceWith(t);
    } });
  }, how);
  return () => page.evaluate(() => (window as unknown as { inEnglish: () => void }).inEnglish());
}
