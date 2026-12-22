// The text sizes of systems people work with, for the pages about them.

/** Tailwind CSS 4, from its theme.css (a test compares the two): size and line height in rem. */
export const TAILWIND_TEXT: [name: string, size: number, line: number][] = [
  ['xs', 0.75, 1], ['sm', 0.875, 1.25], ['base', 1, 1.5], ['lg', 1.125, 1.75], ['xl', 1.25, 1.75], ['2xl', 1.5, 2], ['3xl', 1.875, 2.25],
  ['4xl', 2.25, 2.5], ['5xl', 3, 3], ['6xl', 3.75, 3.75], ['7xl', 4.5, 4.5], ['8xl', 6, 6], ['9xl', 8, 8],
];
export const TAILWIND_LEADING: [string, number][] = [['none', 1], ['tight', 1.25], ['snug', 1.375], ['normal', 1.5], ['relaxed', 1.625], ['loose', 2]];
/** In em. */
export const TAILWIND_TRACKING: [string, number][] = [['tighter', -0.05], ['tight', -0.025], ['normal', 0], ['wide', 0.025], ['wider', 0.05], ['widest', 0.1]];
export const TAILWIND_WEIGHTS: [string, number][] = [['thin', 100], ['extralight', 200], ['light', 300], ['normal', 400], ['medium', 500], ['semibold', 600], ['bold', 700], ['extrabold', 800], ['black', 900]];
/** In rem. */
export const TAILWIND_BREAKPOINTS: [string, number][] = [['sm', 40], ['md', 48], ['lg', 64], ['xl', 80], ['2xl', 96]];
export const TAILWIND_CONTAINERS: [string, number][] = [['3xs', 16], ['2xs', 18], ['xs', 20], ['sm', 24], ['md', 28], ['lg', 32], ['xl', 36], ['2xl', 42], ['3xl', 48], ['4xl', 56], ['5xl', 64], ['6xl', 72], ['7xl', 80]];

/** What browsers give headings, from the HTML standard: size, and margin above and below, in em. */
export const BROWSER_HEADINGS: [tag: string, size: number, margin: number][] = [['h1', 2, 0.67], ['h2', 1.5, 0.83], ['h3', 1.17, 1], ['h4', 1, 1.33], ['h5', 0.83, 1.67], ['h6', 0.67, 2.33]];

export interface AppleStyle { name: string; swift: string; size: number; line: number; weight: 'Regular' | 'Semibold'; /** Letter spacing of SF Pro at that size, in points. */ spacing: number }
/** Apple’s Human Interface Guidelines, iOS and iPadOS at the size people start with (“Large”), in points. */
export const IOS_STYLES: AppleStyle[] = [
  { name: 'Large Title', swift: '.largeTitle', size: 34, line: 41, weight: 'Regular', spacing: 0.4 },
  { name: 'Title 1', swift: '.title', size: 28, line: 34, weight: 'Regular', spacing: 0.38 },
  { name: 'Title 2', swift: '.title2', size: 22, line: 28, weight: 'Regular', spacing: -0.26 },
  { name: 'Title 3', swift: '.title3', size: 20, line: 25, weight: 'Regular', spacing: -0.45 },
  { name: 'Headline', swift: '.headline', size: 17, line: 22, weight: 'Semibold', spacing: -0.43 },
  { name: 'Body', swift: '.body', size: 17, line: 22, weight: 'Regular', spacing: -0.43 },
  { name: 'Callout', swift: '.callout', size: 16, line: 21, weight: 'Regular', spacing: -0.31 },
  { name: 'Subhead', swift: '.subheadline', size: 15, line: 20, weight: 'Regular', spacing: -0.23 },
  { name: 'Footnote', swift: '.footnote', size: 13, line: 18, weight: 'Regular', spacing: -0.08 },
  { name: 'Caption 1', swift: '.caption', size: 12, line: 16, weight: 'Regular', spacing: 0 },
  { name: 'Caption 2', swift: '.caption2', size: 11, line: 13, weight: 'Regular', spacing: 0.06 },
];
/** The same styles, in the same order, for each text size people can choose. AX1 to AX5 are the larger accessibility sizes. */
export const IOS_SIZES: [setting: string, sizes: number[]][] = [
  ['xSmall', [31, 25, 19, 17, 14, 14, 13, 12, 12, 11, 11]],
  ['Small', [32, 26, 20, 18, 15, 15, 14, 13, 12, 11, 11]],
  ['Medium', [33, 27, 21, 19, 16, 16, 15, 14, 12, 11, 11]],
  ['Large', [34, 28, 22, 20, 17, 17, 16, 15, 13, 12, 11]],
  ['xLarge', [36, 30, 24, 22, 19, 19, 18, 17, 15, 14, 13]],
  ['xxLarge', [38, 32, 26, 24, 21, 21, 20, 19, 17, 16, 15]],
  ['xxxLarge', [40, 34, 28, 26, 23, 23, 22, 21, 19, 18, 17]],
  ['AX1', [44, 38, 34, 31, 28, 28, 26, 25, 23, 22, 20]],
  ['AX2', [48, 43, 39, 37, 33, 33, 32, 30, 27, 26, 24]],
  ['AX3', [52, 48, 44, 43, 40, 40, 38, 36, 33, 32, 29]],
  ['AX4', [56, 53, 50, 49, 47, 47, 44, 42, 38, 37, 34]],
  ['AX5', [60, 58, 56, 55, 53, 53, 51, 49, 44, 43, 40]],
];

/** Material Design 3, as in the tokens of Google’s own web components: size, line height and letter spacing in sp, and weight. */
export const MATERIAL_STYLES: [name: string, size: number, line: number, spacing: number, weight: number][] = [
  ['Display large', 57, 64, -0.25, 400], ['Display medium', 45, 52, 0, 400], ['Display small', 36, 44, 0, 400],
  ['Headline large', 32, 40, 0, 400], ['Headline medium', 28, 36, 0, 400], ['Headline small', 24, 32, 0, 400],
  ['Title large', 22, 28, 0, 400], ['Title medium', 16, 24, 0.15, 500], ['Title small', 14, 20, 0.1, 500],
  ['Body large', 16, 24, 0.5, 400], ['Body medium', 14, 20, 0.25, 400], ['Body small', 12, 16, 0.4, 400],
  ['Label large', 14, 20, 0.1, 500], ['Label medium', 12, 16, 0.5, 500], ['Label small', 11, 16, 0.5, 500],
];

/**
 * Counted with readSizes and nearestScale (src/tools/type-scale/stylesheet.ts) in the main CSS file of each
 * package on npm, on 22 December 2026. `on`: how many sizes are left once each has moved to the nearest scale.
 */
export const STYLESHEETS: { name: string; version: string; sizes: number; from: number; to: number; base: number; ratio: number; on: number }[] = [
  { name: 'Pico CSS', version: '2.1.1', sizes: 7, from: 14, to: 32, base: 16, ratio: 1.15, on: 7 },
  { name: 'Bulma', version: '1.0.4', sizes: 8, from: 12, to: 48, base: 16, ratio: 1.25, on: 7 },
  { name: 'Tachyons', version: '4.12.0', sizes: 9, from: 12, to: 96, base: 16, ratio: 1.25, on: 8 },
  { name: 'Bootstrap', version: '5.3.9', sizes: 13, from: 12, to: 80, base: 16, ratio: 1.25, on: 9 },
  { name: 'Element Plus', version: '2.14.10', sizes: 13, from: 12, to: 67, base: 16, ratio: 1.15, on: 9 },
  { name: 'Ant Design', version: '4.24.16', sizes: 17, from: 7, to: 72, base: 14, ratio: 1.2, on: 11 },
  { name: 'Foundation', version: '6.9.0', sizes: 18, from: 9.6, to: 48, base: 16, ratio: 1.25, on: 8 },
  { name: 'Primer CSS', version: '22.3.5', sizes: 18, from: 11, to: 96, base: 16, ratio: 1.15, on: 13 },
  { name: 'UIkit', version: '3.25.34', sizes: 21, from: 11, to: 500, base: 16, ratio: 1.22, on: 12 },
  { name: 'Fomantic UI', version: '2.9.4', sizes: 23, from: 9, to: 112, base: 14, ratio: 1.2, on: 12 },
  { name: 'Materialize', version: '2.4.0', sizes: 52, from: 10, to: 96, base: 16, ratio: 1.15, on: 14 },
];
