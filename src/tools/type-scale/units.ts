// Sizes from one unit to another. `around` is what a relative unit is measured by, in px: the
// text size of the browser for rem, the text around it for em.
export const UNITS = {
  px: { label: 'Pixels', px: () => 1 },
  rem: { label: 'REM', px: (around: number) => around },
  em: { label: 'EM', px: (around: number) => around },
  // 72 points and 96 pixels both make an inch.
  pt: { label: 'Points', px: () => 96 / 72 },
} as const;
export type Unit = keyof typeof UNITS;

export const convert = (value: number, from: Unit, to: Unit, around = 16) => (value * UNITS[from].px(around)) / UNITS[to].px(around);
/** The line height nearest to `px` on a grid of 4px that is no less than the text itself. */
export const onGrid = (px: number, size: number) => { const near = Math.round(px / 4) * 4; return near < size ? near + 4 : near; };
export const say = (value: number, unit: Unit) => `${+value.toFixed(4) + 0}${unit}`;
