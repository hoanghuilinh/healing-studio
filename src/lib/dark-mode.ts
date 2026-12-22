/** How dark mode is switched on in exported CSS: by the system, or by a `dark` class on the page. */
export type DarkBy = 'system' | 'class';

/** One set of custom properties for light, one for dark. Each line is "name: value". */
export function modes(light: string[], dark: string[], by: DarkBy = 'system'): string {
  const lines = (all: string[], pad: string) => all.map((l) => `${pad}--${l};`).join('\n');
  const root = `:root {\n${lines(light, '  ')}\n}\n`;
  if (!dark.length) return root;
  return by === 'class'
    ? `${root}\n.dark {\n${lines(dark, '  ')}\n}\n`
    : `${root}\n@media (prefers-color-scheme: dark) {\n  :root {\n${lines(dark, '    ')}\n  }\n}\n`;
}
