/**
 * Leaves the keyboard where it was when the thing it was on goes away: a color that is removed, a view that gives
 * way to another. Browsers put it on the page itself then, where a screen reader begins from the top.
 * Those who press with a mouse or a finger notice nothing of it.
 */
const CONTROLS = 'a[href], button, input, select, textarea, [tabindex]';
/**
 * Below 1024px, or zoomed in, the picture and the actions of a tool lie over its panels, and the actions over the words below
 * it. Browsers leave a control where it is when some of it shows: Firefox always, all of them in a row that scrolls sideways.
 * One reached with the keyboard comes into full view, up to its scroll margin (globals.css), and a box to tick with its words.
 * Not what opens over the page.
 */
const COVERED = ':is(.tool main, .tool ~ :is(section, footer)) :is(a, button, summary, [type=checkbox]):focus-visible';
const usable = (e: HTMLElement) => e.tabIndex >= 0 && !e.matches(':disabled, [aria-hidden=true]') && !e.closest('[inert]') && e.getClientRects().length > 0;
const within = (n: Node | null) => (n instanceof Element ? [n, ...n.querySelectorAll(CONTROLS)].filter((e): e is HTMLElement => e instanceof HTMLElement && e.matches(CONTROLS)) : []);
const same = (a: Element, b: Element) => a.tagName === b.tagName && a.textContent === b.textContent && a.getAttribute('aria-label') === b.getAttribute('aria-label');

function nextTo(was: HTMLElement, records: MutationRecord[]) {
  const gap = records.find((r) => [...r.removedNodes].some((n) => n.contains(was)));
  // What opens over the page comes and goes at its end, and hands the keyboard back by itself.
  if (!gap || gap.target === document.body || !gap.target.isConnected) return;
  const gone = [...gap.removedNodes].find((n) => n.contains(was))!, nth = within(gone).indexOf(was);
  const added = records.flatMap((r) => [...r.addedNodes]).filter((n) => n.isConnected);
  // The same view, built anew. Or another one in its place.
  const again = added.flatMap(within).find((e) => usable(e) && same(e, was));
  if (again) return again;
  const instead = added.filter((n) => n.parentNode === gap.target).flatMap(within).find(usable);
  if (instead) return instead;
  // The next one of a list, or else the one before, at the control for the same thing.
  const one = (n: Node) => { const all = within(n), at = all[nth]; return at && usable(at) ? at : all.find(usable); };
  for (let next = gap.nextSibling; next; next = next.nextSibling) { const e = one(next); if (e) return e; }
  for (let last = gap.previousSibling; last; last = last.previousSibling) { const e = one(last); if (e) return e; }
  for (let up = gap.target as Element; up.parentElement && !up.matches('main, header, [role=dialog]'); up = up.parentElement) {
    for (let next = up.nextElementSibling; next; next = next.nextElementSibling) { const e = within(next).find(usable); if (e) return e; }
  }
}

export function keepPlace() {
  let on: HTMLElement | null = null, keys = false, looks = false;
  const see = new MutationObserver((records) => {
    if (keys && on && !on.isConnected && document.activeElement === document.body) nextTo(on, records)?.focus();
  });
  document.addEventListener('focusin', (e) => { on = e.target as HTMLElement; if (on.matches(COVERED)) (on.closest('label') ?? on).scrollIntoView({ block: 'nearest' }); }, true);
  document.addEventListener('pointerdown', () => { keys = false; }, true);
  document.addEventListener('keydown', () => {
    keys = true;
    if (!looks) { looks = true; see.observe(document.body, { childList: true, subtree: true }); }
  }, true);
}
