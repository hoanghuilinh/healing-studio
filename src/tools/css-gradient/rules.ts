// Rules of CSS with more than one selector, written out for a stylesheet or as one class of Tailwind.
import { imagesOf } from './code';
import type { Gradient } from './gradient';

/** `of` is the selector, with & for the class. Without `of` it is what the class itself sets. */
export interface Rule { of?: string; set: string[]; media?: string; note?: string }

const lines = (all: string[], pad: string) => all.map((l) => `${pad}${l};\n`).join('');

/** `top` stands before the rules, `end` after them: what CSS only knows at the top level. */
export function sheetOf(name: string, rules: Rule[], top = '', end = ''): string {
  const all = rules.map(({ of = '&', set, media, note }) => {
    const one = (pad: string) => `${pad}${of.replaceAll('&', `.${name}`)} {\n${lines(set, `${pad}  `)}${pad}}\n`;
    return `${note ? `/* ${note} */\n` : ''}${media ? `@media ${media} {\n${one('  ')}}\n` : one('')}`;
  });
  return `${top && `${top}\n`}${all.join('\n')}${end && `\n${end}`}`;
}

export function classOf(name: string, rules: Rule[], top = '', end = ''): string {
  const all = rules.map(({ of = '&', set, media, note }) => {
    const said = note ? `  /* ${note} */\n` : '';
    if (of === '&') return `${said}${media ? `  @media ${media} {\n${lines(set, '    ')}  }\n` : lines(set, '  ')}`;
    return `${said}${media ? `  @media ${media} {\n    ${of} {\n${lines(set, '      ')}    }\n  }\n` : `  ${of} {\n${lines(set, '    ')}  }\n`}`;
  });
  return `@import "tailwindcss";\n\n${top && `${top}\n`}@utility ${name} {\n${all.join('\n')}}\n${end && `\n${end}`}`;
}

/**
 * A property that holds the gradient: for older browsers first where they need words of their own, then
 * for those of today. `today`: only for these, which are all that Tailwind 4 runs in.
 */
export function twice(g: Gradient, today: boolean, write: (image: string) => string): string[] {
  const { now, any } = imagesOf(g);
  return today || now === any ? [write(now)] : [write(any), write(now)];
}
