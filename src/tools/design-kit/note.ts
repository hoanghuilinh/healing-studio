/** What becomes of a kit's main colour, said under its field: whether the main buttons are exactly it. */
export function buttonNote(main: string, light: Record<string, string>, dark: Record<string, string>): string {
  const button = light['--primary'];
  if (button !== main) return `Main buttons take ${button}, the shade of it that white text reads on.`;
  const exactly = `Main buttons are exactly this color, with ${light['--on-primary'] === '#FFFFFF' ? 'white' : 'black'} text`;
  return dark['--primary'] === main ? `${exactly}, in light and in dark.` : `${exactly}. In dark mode they take a lighter shade of it.`;
}
