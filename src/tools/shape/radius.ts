// A blob made of nothing but border-radius: the four places where its line touches the sides of the box say all of it.

/** Where the line touches each side, in percent: from the left on the top and the bottom, from the top on the other two. */
export interface Touch { top: number; right: number; bottom: number; left: number }
export type Side = keyof Touch;
export const SIDES: { id: Side; label: string }[] = [{ id: 'top', label: 'Top' }, { id: 'right', label: 'Right' }, { id: 'bottom', label: 'Bottom' }, { id: 'left', label: 'Left' }];

const eight = ({ top: t, right: r, bottom: b, left: l }: Touch) => [[t, 100 - t, 100 - b, b], [l, r, 100 - r, 100 - l]];
export const radiusOf = (at: Touch) => eight(at).map((four) => four.map((v) => `${v}%`).join(' ')).join(' / ');
/** The shape it goes to and back from: each place on the other side of the middle. */
export const turned = ({ top, right, bottom, left }: Touch): Touch => ({ top: 100 - top, right: 100 - right, bottom: 100 - bottom, left: 100 - left });
export const anyTouch = (random: () => number): Touch => { const v = () => 25 + Math.round(random() * 50); return { top: v(), right: v(), bottom: v(), left: v() }; };

export type Way = 'still' | 'turns' | 'changes';
export const WAYS: { id: Way; label: string; note: string }[] = [
  { id: 'still', label: 'Still', note: 'It works on any box, a photo too.' },
  { id: 'turns', label: 'Turns', note: 'It looks as if it changed its shape, and costs the browser nothing: it is painted once. What stands in the box turns with it.' },
  { id: 'changes', label: 'Changes', note: 'It goes to another shape and back. What stands in the box stays where it is.' },
];
export interface RadiusBlob { at: Touch; way: Way; seconds: number; colour: string; second: string }

const fill = (b: RadiusBlob) => `linear-gradient(135deg, ${b.colour}, ${b.second})`;
const frames = (b: RadiusBlob) => (b.way === 'turns' ? '  to { transform: rotate(1turn); }' : `  50% { border-radius: ${radiusOf(turned(b.at))}; }`);
const run = (b: RadiusBlob) => `blob-${b.way} ${b.seconds}s ${b.way === 'turns' ? 'linear' : 'ease-in-out'} infinite`;

export const radiusCss = (b: RadiusBlob) => `.blob {
  aspect-ratio: 1;
  border-radius: ${radiusOf(b.at)};
  background: ${fill(b)};
}
${b.way === 'still' ? '' : `@media (prefers-reduced-motion: no-preference) {
  .blob { animation: ${run(b)}; }
}
@keyframes blob-${b.way} {
${frames(b)}
}
`}`;
const spaced = (css: string) => css.replace(/ /g, '_');
/** Classes for the element, and for one that moves a line or two in the CSS file. Without /srgb Tailwind 4 mixes the two colors in OKLab, which is another gradient than the one in the CSS. */
export const radiusTailwind = (b: RadiusBlob) => ({
  classes: `aspect-square rounded-[${spaced(radiusOf(b.at)).replace('_/_', '/')}] bg-linear-135/srgb from-[${b.colour.toLowerCase()}] to-[${b.second.toLowerCase()}]${b.way === 'still' ? '' : ` motion-safe:animate-blob-${b.way}`}`,
  css: b.way === 'still' ? '' : `@theme {
  --animate-blob-${b.way}: ${run(b)};
  @keyframes blob-${b.way} {
  ${frames(b)}
  }
}
`,
});
