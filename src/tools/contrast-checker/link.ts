// How another tool opens this one with its colours, and how those are read again. Only that, so that
// the other tool loads nothing of this one.
export interface Named { hex: string; name?: string }
export const MAX_COLOURS = 16;

export const paletteLink = (colours: Named[]) =>
  `/tools/contrast-checker#palette=${encodeURIComponent(colours.slice(0, MAX_COLOURS).map((c) => (c.name ? `${c.name.replace(/[,:]/g, ' ')}:` : '') + c.hex.slice(1)).join(','))}`;

/** "Dusty rose:C08081,FFFFFF": each colour once. Null when it is written in another way. */
export function readPalette(text: string): Named[] | null {
  const found = new Map<string, Named>();
  for (const part of text.split(',')) {
    const [, name, hex] = /^(?:([^:]{1,40}):)?#?([0-9a-f]{6})$/i.exec(part.trim()) ?? [];
    if (!hex) return null;
    const key = `#${hex.toUpperCase()}`;
    if (!found.has(key)) found.set(key, name ? { hex: key, name } : { hex: key });
  }
  return [...found.values()];
}
