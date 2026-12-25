/**
 * For a page that the browser translates.
 *
 * React keeps the pieces of text it made and goes on with them: it takes one away, puts something before it, gives it a new value. A translator
 * takes those pieces out of the page. Chrome puts a <font> with the translation in place of each, Safari a new piece of its own, and Firefox writes
 * the words of several into one and drops the others. A tool then stopped as soon as React came to such a piece ("The node to be removed is not a
 * child of this node"), and a new value went into a piece that nobody sees.
 *
 * So when a translator changes a box (an element with what stands in it), the box is kept in mind as React left it, and before React does something
 * to it, it is put back like that. The translator then translates it anew. Translators run apart from the page, with functions of their own: only
 * React and the page itself come through the ones below.
 */
interface Box {
  /** What React had in it, in order, with the comments it finds its way by. */
  kids: Node[];
  /** What the translator put there. */
  theirs: Set<Node>;
  /** The pieces of text it wrote into, with the words they had before. */
  were: Map<Text, string>;
}

const isText = (n: Node): n is Text => n.nodeType === 3;
/** Made by React, which leaves a mark on each of its nodes. */
const own = (n: Node) => Object.keys(n).some((key) => key.startsWith('__react'));
export function keepTranslated() {
  const proto = Node.prototype, { appendChild, insertBefore, removeChild } = proto, value = Object.getOwnPropertyDescriptor(proto, 'nodeValue')!;
  const boxes = new WeakMap<Node, Box>(), boxOf = new WeakMap<Node, Node>();
  /** What React took away or wrote into since the last look at what has changed. */
  const mine = new Set<Node>();
  /** The boxes in which there are new words for Chrome. */
  const again = new Set<Node>();
  /** Chrome, and the browsers made from it, say so on the page before they read it. React may take that word away, so its <font> counts too. */
  let fonts = false;
  const byChrome = () => fonts || document.documentElement.className.includes('translated-');

  const home = (box: Node) => {
    const seen = boxes.get(box);
    if (!seen) return;
    boxes.delete(box);
    for (const n of seen.theirs) if (n.parentNode === box) removeChild.call(box, n);
    for (const [text, was] of seen.were) { mine.add(text); text.data = was; }
    let next: Node | null = null;
    for (const kid of seen.kids.toReversed()) {
      let after = kid.nextSibling;
      while (after && !seen.kids.includes(after)) after = after.nextSibling;
      if (kid.parentNode !== box || after !== next) insertBefore.call(box, kid, next);
      next = kid;
    }
    const up = boxOf.get(box);
    if (up && box.parentNode !== up) home(up);
    if (byChrome()) again.add(box);
  };

  const look = (records: MutationRecord[]) => {
    const wrote = new Map<Text, string>(), changed = new Map<Node, MutationRecord[]>();
    for (const { type, target, oldValue, addedNodes, removedNodes } of records) {
      if (type === 'characterData') { if (isText(target) && !mine.has(target) && !wrote.has(target)) wrote.set(target, oldValue!); continue; }
      const font = [...addedNodes].some((n) => n.nodeName === 'FONT');
      if (font) fonts = true;
      if (font || boxes.has(target) || [...removedNodes].some((n) => n.parentNode !== target && !mine.has(n) && own(n))) changed.set(target, []);
    }
    if (changed.size) for (const r of records) if (r.type === 'childList') changed.get(r.target)?.push(r);
    for (const [box, list] of changed) {
      // What was in it before: every change taken back, the last one first.
      const before: Node[] = [...box.childNodes], place = (n: Node | null) => { const i = n ? before.indexOf(n) : -1; return i < 0 ? before.length : i; };
      for (const { addedNodes, removedNodes, nextSibling } of list.reverse()) {
        for (const n of addedNodes) before.splice(place(n), 1);
        before.splice(place(nextSibling), 0, ...removedNodes);
      }
      const here = (n: Node) => n.parentNode === box, lost = before.some((n) => !here(n) && !mine.has(n) && own(n));
      let seen = boxes.get(box);
      if (!seen) {
        const kids = before.filter((n) => !mine.has(n) && (own(n) || n.nodeType === 8));
        if (!kids.some(own)) continue; // One piece of text and nothing else: React sets that anew by its element.
        boxes.set(box, seen = { kids, theirs: new Set(), were: new Map() });
        for (const kid of kids) boxOf.set(kid, box);
      }
      for (const n of box.childNodes) if (!before.includes(n) && !own(n) && (lost || isText(n) || n.nodeName === 'FONT')) seen.theirs.add(n);
      // In the original language again, or emptied: nothing to keep in mind.
      if (![...seen.theirs].some(here) && (seen.kids.every(here) || !seen.kids.some(here))) boxes.delete(box);
    }
    for (const [text, was] of wrote) {
      const seen = boxes.get(boxOf.get(text)!);
      if (seen && !seen.were.has(text)) seen.were.set(text, was);
    }
    mine.clear();
  };
  const watch = new MutationObserver((records) => {
    look(records);
    if (!again.size) return;
    // Chrome never reads a piece twice, whatever is in it now, and what it has read may come out translated as it was then. So it gets copies.
    for (const box of again) if (box.isConnected) for (const n of [...box.childNodes]) if (isText(n) && own(n) && /\S/.test(n.data)) n.replaceWith(new Text(n.data));
    again.clear();
    look(watch.takeRecords());
  });
  watch.observe(document, { childList: true, subtree: true, characterData: true, characterDataOldValue: true });

  /** The page is about to do something to a box, and expects `kid` in it. */
  const ready = (box: Node, kid?: Node | null) => {
    home(box);
    if (kid && kid.parentNode !== box && own(kid)) { look(watch.takeRecords()); home(box); }
  };
  proto.removeChild = function <T extends Node>(this: Node, kid: T): T {
    ready(this, kid);
    mine.add(kid);
    // Wherever a translator may have put it. For what React did not make, all is as ever, errors included.
    if (kid && kid.parentNode !== this && own(kid)) { if (kid.parentNode) removeChild.call(kid.parentNode, kid); return kid; }
    return removeChild.call(this, kid) as T;
  };
  proto.insertBefore = function <T extends Node>(this: Node, kid: T, at: Node | null): T {
    ready(this, at);
    let next = at;
    if (at && own(at)) while (next && next.parentNode !== this) next = next.parentNode;
    return insertBefore.call(this, kid, next) as T;
  };
  proto.appendChild = function <T extends Node>(this: Node, kid: T): T {
    ready(this);
    return appendChild.call(this, kid) as T;
  };
  Object.defineProperty(proto, 'nodeValue', { ...value, set(this: Node, words: string | null) {
    if (isText(this)) {
      if (own(this)) {
        if (!this.parentNode) look(watch.takeRecords());
        const box = boxOf.get(this);
        if (box) home(box);
        mine.add(this);
        if (this.parentNode && byChrome()) again.add(this.parentNode);
      } else if (this.parentNode && own(this.parentNode) && byChrome()) return this.replaceWith(new Text(words ?? '')); // The only one in it: React does not hold on to it.
    }
    value.set!.call(this, words);
  } });
}
