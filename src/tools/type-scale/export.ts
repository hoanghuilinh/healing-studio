// The type scale as files for a project.
import { modes } from '@/lib/dark-mode';
import { pxText, rolesOf, nameOf, sizeCss, stepsOf, type Role, type Step } from './scale';
import { familyOf, type Settings } from './settings';

export type TypeFormat = 'css' | 'tailwind' | 'tokens' | 'guide';
export const TYPE_FORMATS: { id: TypeFormat; label: string; file: string; mime: string; note: string }[] = [
  { id: 'css', label: 'CSS', file: 'type-scale.css', mime: 'text/css', note: 'Variables for every size with its line height and letter spacing, and rules that give them to your text and headings.' },
  { id: 'tailwind', label: 'Tailwind', file: 'type-scale.tailwind.css', mime: 'text/css', note: 'A Tailwind 4 theme. Each text- class sets the size, line height and letter spacing. Tailwind’s own sizes are gone, so nobody picks one by mistake.' },
  { id: 'tokens', label: 'Tokens', file: 'type-scale.tokens.json', mime: 'application/json', note: 'JSON in the Design Tokens Community Group format, with the pixels for a small and a large screen.' },
  { id: 'guide', label: 'AI guide', file: 'TYPOGRAPHY.md', mime: 'text/markdown', note: 'Which size is for what, with the rules, for Claude, Cursor or any coding assistant.' },
];

const tag = (step: number) => nameOf(step);
const em = (v: number) => (v === 0 ? '0' : `${v}em`);

/** How the scale came about, in a line. */
export function storyOf(s: Settings): string {
  const { small, large } = s;
  return s.fluid ? `${small.base}px × ${small.ratio} at ${small.width}px, growing to ${large.base}px × ${large.ratio} at ${large.width}px` : `${small.base}px × ${small.ratio}`;
}

/** What people do with each size, by the roles that take it. */
const USES: Record<Role, string> = {
  display: 'the one big line of a landing page', h1: 'page titles (`h1`)', h2: 'section titles (`h2`)', h3: 'titles in a section (`h3`), card titles', h4: 'small titles (`h4`)',
  lead: 'the first paragraph under a title', body: 'running text, buttons, fields', small: 'labels, captions, table rows', caption: 'badges and legal lines, nothing people must read',
};
export function useOf(s: Settings, step: number): string {
  const roles = rolesOf(s), used = (Object.keys(USES) as Role[]).filter((r) => roles[r] === step).map((r) => USES[r]);
  const text = used.length ? used.join(', ') : 'large numbers and quotes';
  return text[0].toUpperCase() + text.slice(1);
}

const HEADINGS = ['h1', 'h2', 'h3', 'h4'] as const;
const set = (name: string) => `font-size: var(--text-${name}); line-height: var(--leading-${name}); letter-spacing: var(--tracking-${name});`;

/** Every variable: the fonts, then the sizes with their line heights and letter spacing, small to large. */
export function typeVars(s: Settings): string[] {
  const all = stepsOf(s).reverse();
  return [
    `font-text: ${familyOf(s, 'text')}`, `font-heading: ${familyOf(s, 'heading')}`,
    ...all.map((x) => `text-${x.name}: ${sizeCss(s, x)}`), ...all.map((x) => `leading-${x.name}: ${x.leading}`), ...all.map((x) => `tracking-${x.name}: ${em(x.tracking)}`),
  ];
}

/** Without a title, like the theme and the guide below, so that it can be part of a longer file. */
export function typeCss(s: Settings): string {
  const roles = rolesOf(s);
  return `${modes(typeVars(s), [])}${s.fluid && s.by === 'container' ? '\n/* The sizes follow the nearest box with this class. */\n.type-box {\n  container-type: inline-size;\n}\n' : ''}
body {
  font-family: var(--font-text);
  ${set('base').replaceAll('; ', ';\n  ')}
}

h1, h2, h3, h4 {
  font-family: var(--font-heading);
  font-weight: ${s.weight};
  text-wrap: balance;
}
${HEADINGS.map((h) => `${h} { ${set(tag(roles[h]))} }`).join('\n')}
${s.down ? `small, figcaption { ${set(tag(roles.small))} }\n` : ''}`;
}

export function typeTheme(s: Settings): string {
  const roles = rolesOf(s);
  return `@theme {
  --font-sans: ${familyOf(s, 'text')};
  --font-heading: ${familyOf(s, 'heading')};

  --text-*: initial;
${stepsOf(s).reverse().map((x) => `  --text-${x.name}: ${sizeCss(s, x)};\n  --text-${x.name}--line-height: ${x.leading};\n  --text-${x.name}--letter-spacing: ${em(x.tracking)};`).join('\n')}
}

@layer base {
  h1, h2, h3, h4 {
    font-family: var(--font-heading);
    font-weight: ${s.weight};
    text-wrap: balance;
  }
${HEADINGS.map((h) => `  ${h} { @apply text-${tag(roles[h])}; }`).join('\n')}
}
${s.fluid && s.by === 'container' ? '\n/* The sizes follow the nearest box with the class @container. */\n' : ''}`;
}

function tokens(s: Settings, steps: Step[]): string {
  const px = (value: number) => ({ $value: { value: +value.toFixed(3), unit: 'px' } }), all = [...steps].reverse();
  const each = <T,>(f: (x: Step) => T) => Object.fromEntries(all.map((x) => [x.name, f(x)]));
  const list = (css: string) => css.split(', ').map((f) => f.replaceAll('"', ''));
  const onBoth = <T,>(f: (x: Step, px: number) => T) => (s.fluid ? { small: each((x) => f(x, x.small)), large: each((x) => f(x, x.large)) } : each((x) => f(x, x.small)));
  return `${JSON.stringify({
    'font-family': { $type: 'fontFamily', text: { $value: list(familyOf(s, 'text')) }, heading: { $value: list(familyOf(s, 'heading')) } },
    'font-weight': { $type: 'fontWeight', text: { $value: 400 }, heading: { $value: s.weight } },
    'font-size': { $type: 'dimension', ...onBoth((x, size) => ({ ...px(size), $description: useOf(s, x.step).replaceAll('`', '') })) },
    'line-height': { $type: 'number', ...each((x) => ({ $value: x.leading })) },
    'letter-spacing': { $type: 'dimension', ...onBoth((x, size) => px(x.tracking * size)) },
  }, null, 2)}\n`;
}

export function typeGuide(s: Settings): string {
  const steps = stepsOf(s), { small, large } = s, roles = rolesOf(s);
  const sizes = s.fluid ? ['Phone', 'Large screen'] : ['Size'];
  return `${s.fluid
    ? `Every size is ${small.ratio} times the one before on a phone, and ${large.ratio} times on a large screen. Sizes grow by themselves with the ${s.by === 'container' ? 'box they are in' : 'screen'}, from ${small.width}px to ${large.width}px wide: do not change them in a media query.`
    : `Every size is ${small.ratio} times the one before.`} Use these variables; do not write any other \`font-size\`.

| Variable | ${sizes.join(' | ')} | Use it for |
| --- | ${sizes.map(() => '---').join(' | ')} | --- |
${steps.map((x) => `| \`--text-${x.name}\` | ${(s.fluid ? [x.small, x.large] : [x.small]).map((v) => `${pxText(v)}px`).join(' | ')} | ${useOf(s, x.step)} |`).join('\n')}

- A size comes with its line height and letter spacing: \`font-size: var(--text-xl); line-height: var(--leading-xl); letter-spacing: var(--tracking-xl)\`. In Tailwind, \`text-xl\` sets all three.
- Headings take \`var(--font-heading)\` at weight ${s.weight}. Running text is weight 400.
- Pick the tag for its meaning and the size for its look. One \`h1\` to a page, and no level left out.
- Text that belongs together differs by one size at most. A title is at least two sizes larger than its text, or it is bolder.
- Running text is \`${`--text-${nameOf(roles.body)}`}\`, 45 to 75 letters to a line: \`max-width: 65ch\`.
- Text in fields is 16px or more on a phone, or iPhones zoom in on them.
`;
}

export function typeCode(s: Settings, format: TypeFormat): string {
  const css = `/* ${storyOf(s)} */\n${typeCss(s)}`;
  if (format === 'css') return css;
  if (format === 'tailwind') return `@import "tailwindcss";\n\n/* ${storyOf(s)} */\n${typeTheme(s)}`;
  if (format === 'tokens') return tokens(s, stepsOf(s));
  return `# Typography\n\n${typeGuide(s)}\n## CSS\n\n\`\`\`css\n${css.trimEnd()}\n\`\`\`\n`;
}
