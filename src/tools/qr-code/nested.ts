// A drawing of somebody's own, made ready to stand inside another one and to look there as it does by itself. It comes
// with the first SVG that has one. As a part of the file its stylesheet would speak for everything in it: a favicon
// says path{fill:red}, and so the whole code would be one red square.

/** How strong a selector is, as CSS counts: ids, then classes and the like, then names. */
const strength = (s: string) => [/#[\w-]+/g, /\.[\w-]+|\[[^\]]*\]|:[\w-]+/g, /(^|[\s>+~])[a-z]/gi].reduce((n, r) => n * 100 + (s.match(r)?.length ?? 0), 0);

export function nested(svg: SVGSVGElement) {
  const says: { one: string; style: string; at: number }[] = [], rest: string[] = [];
  const read = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) for (const one of rule.selectorText.split(/,(?![^(]*\))/)) says.push({ one, style: rule.style.cssText, at: strength(one) });
      else if (rule instanceof CSSGroupingRule) { if (!(rule instanceof CSSMediaRule) || matchMedia(rule.media.mediaText).matches) read(rule.cssRules); }
      else rest.push(rule.cssText); // Fonts and movements have names of their own.
    }
  };
  for (const el of Array.from(svg.querySelectorAll('style'))) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(el.textContent ?? '');
    read(sheet.cssRules);
    el.remove();
  }
  says.sort((a, b) => a.at - b.at);
  const parts = [svg, ...Array.from(svg.querySelectorAll<SVGElement>('*'))];
  // What is said last counts, and what a part says of itself comes after all rules.
  const told = parts.map((el) => [...says.filter(({ one }) => el.matches(one)).map(({ style }) => style), el.getAttribute('style')].filter(Boolean).join(';'));
  parts.forEach((el, i) => { if (told[i]) el.style.cssText = told[i]; });
  // By itself a drawing is seen, and as large as it is asked to be, whatever its style says.
  for (const p of ['width', 'height', 'display']) svg.style.removeProperty(p);
  for (const el of parts) if (el.hasAttribute('style')) { if (el.style.length) el.setAttribute('style', el.style.cssText.replace(/"(#[^"]+)"/g, '$1')); else el.removeAttribute('style'); }
  if (rest.length) svg.prepend(Object.assign(svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'style'), { textContent: rest.join('') }));
}
