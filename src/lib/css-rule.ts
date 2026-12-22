/** What one class sets, and what changes under a condition such as @media (...). */
export interface Rule { set: string[]; when: { at: string; note?: string; set: string[] }[] }

const lines = (all: string[], pad: string) => all.map((l) => `${pad}${l};\n`).join('');

/** Plain CSS, without nesting, so it also works in browsers from before 2023. */
export const asClass = (name: string, r: Rule) =>
  `.${name} {\n${lines(r.set, '  ')}}\n${r.when.map((w) => `\n${w.note ? `/* ${w.note} */\n` : ''}${w.at} {\n  .${name} {\n${lines(w.set, '    ')}  }\n}\n`).join('')}`;

/** A Tailwind 4 utility, which works with every variant (md:, hover:). */
export const asUtility = (name: string, r: Rule) =>
  `@utility ${name} {\n${lines(r.set, '  ')}${r.when.map((w) => `\n${w.note ? `  /* ${w.note} */\n` : ''}  ${w.at} {\n${lines(w.set, '    ')}  }\n`).join('')}}\n`;
