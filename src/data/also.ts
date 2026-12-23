// Where a page leads on to: pages of other tools that help with the same piece of work. One list for
// all of them, so that a link can go both ways.
export interface Way { href: string; title: string; note: string }
const way = (href: string, title: string, note: string): Way => ({ href, title, note });

const G = '/tools/css-gradient', C = '/tools/contrast-checker', S = '/tools/shimmer';
const W = {
  gradientText: way(`${G}/gradient-text`, 'Gradient text', 'Words in the colors of a gradient, with the lines that keep them there on paper.'),
  gradientBorder: way(`${G}/gradient-border`, 'Gradient border', 'A colorful edge with round corners, solid or see-through inside.'),
  gradientButton: way(`${G}/gradient-button`, 'Gradient button', 'Colors that slide, deepen or glow under the pointer.'),
  tailwindGradient: way(`${G}/tailwind-gradient`, 'Tailwind gradient', 'Pick colors by name, copy the classes for version 3 or 4.'),
  toTailwind: way(`${G}/css-gradient-to-tailwind`, 'CSS gradient to Tailwind', 'Paste a gradient, get its classes, or the other way round.'),
  overlay: way(`${G}/image-overlay`, 'Image overlay', 'A shade that carries white words on any photo, even a white one.'),
  moving: way(`${G}/animated-gradient`, 'Animated gradient', 'Gradients that move, in a few lines of CSS.'),
  steps: way(`${G}/color-steps`, 'Color gradient steps', 'All the colors between two, as many as you need.'),
  studio: way('/tools/gradient', 'Gradient generator', '34 styles that CSS cannot draw, as a picture or a video.'),
  textShimmer: way(`${S}/text-shimmer`, 'Text shimmer', 'A light that runs through a line of text while something is on its way.'),
  buttonShine: way(`${S}/button-shine`, 'Button shine', 'One light that crosses a button every few seconds.'),
  contrast: way(C, 'Contrast checker', 'Whether two colors can be read together, and the nearest ones that can.'),
  onImage: way(`${C}/text-on-image-contrast-checker`, 'Text on image checker', 'Where words on your own photo cannot be read, and the weakest layer that helps.'),
  buttonContrast: way(`${C}/button-contrast-checker`, 'Button contrast checker', 'A label on its button, and which Tailwind colors carry a white one.'),
  paletteContrast: way(`${C}/color-palette-contrast-checker`, 'Palette contrast checker', 'Which colors of a palette may go on which, all pairs at once.'),
  coloredShadow: way('/tools/shadow/colored-shadow', 'Colored shadow', 'A glow in the color of the button or card above it.'),
  glassCard: way('/tools/glass/glass-card', 'Glass card', 'Frosted glass that stays readable on any background.'),
  easing: way('/tools/easing', 'Easing', 'The curve of a movement, drawn by hand and seen at work.'),
  scales: way('/tools/color-scale', 'Color scales', 'One brand color from 50 to 950, for light and for dark.'),
  tailwindColors: way('/tools/color-converter/tailwind-colors', 'Tailwind colors', 'Every one of them in HEX, RGB and OKLCH.'),
  tailwindTheme: way('/tools/design-kit/tailwind-theme-generator', 'Tailwind theme', 'Colors by role, type, shadows and corners in one file.'),
  imagePalette: way('/tools/image-palette', 'Image palette', 'The main colors of a photo or a logo.'),
  lineHeight: way('/tools/type-scale/line-height-calculator', 'Line height calculator', 'From px to the plain number CSS wants, with good ones for titles.'),
} as const;

const SCALES = ['blue', 'green', 'purple', 'orange', 'gray'].map((c) => `/tools/color-scale/${c}-color-palette`);
export const ALSO: Record<string, readonly Way[]> = {
  [W.gradientText.href]: [W.textShimmer, W.contrast, W.lineHeight],
  [W.gradientBorder.href]: [W.moving, W.coloredShadow, W.glassCard],
  [W.tailwindGradient.href]: [W.toTailwind, W.tailwindColors, W.tailwindTheme],
  [W.overlay.href]: [W.onImage, W.studio, W.imagePalette],
  [W.gradientButton.href]: [W.buttonShine, W.buttonContrast, W.easing],
  [W.moving.href]: [W.studio, W.textShimmer, W.easing],
  [W.toTailwind.href]: [W.tailwindGradient, W.tailwindColors, W.tailwindTheme],
  [W.steps.href]: [W.scales, W.paletteContrast, W.imagePalette],
  [W.textShimmer.href]: [W.gradientText, W.moving, W.lineHeight],
  [W.buttonShine.href]: [W.gradientButton, W.buttonContrast, W.easing],
  [W.onImage.href]: [W.overlay, W.glassCard, W.imagePalette],
  [W.buttonContrast.href]: [W.gradientButton, W.buttonShine, W.scales],
  [W.coloredShadow.href]: [W.gradientBorder, W.gradientButton, W.glassCard],
  [W.glassCard.href]: [W.gradientBorder, W.onImage, W.coloredShadow],
  [W.tailwindColors.href]: [W.tailwindGradient, W.toTailwind, W.tailwindTheme],
  ...Object.fromEntries(SCALES.map((s) => [s, [W.steps, W.paletteContrast, W.tailwindTheme]])),
};
