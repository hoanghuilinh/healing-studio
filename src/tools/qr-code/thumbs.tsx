// Small pictures of the looks: a corner of a code, large enough to see its squares.
import { useMemo } from 'react';
import { shapesOf, inksOf, type Drawing } from './drawing';
import { encode } from './encode';
import type { CornerId, Paint, Shape } from './settings';
import { CORNERS } from './settings';
import { markPaths } from './shapes';

const SAMPLE = encode('HEALING STUDIO', 'M')!;
const dark = (x: number, y: number) => SAMPLE.dark[y * SAMPLE.size + x] === 1;

/** `name` keeps their gradients apart. */
export function LookThumb({ look, name, ink, second, ground }: { look: Shape; name: string } & Paint) {
  const { body, marks }: Pick<Drawing, 'body' | 'marks'> = useMemo(() => shapesOf(SAMPLE.size, dark, look), [look]), inks = inksOf({ ink, second });
  return (
    <svg viewBox="-1.4 -1.4 14.4 14.4" preserveAspectRatio="xMinYMid" aria-hidden="true" className="block size-full" style={{ background: ground }} fill={second ? `url(#${name}-ink)` : ink}>
      {second && <linearGradient id={`${name}-ink`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="13" y2="13">{inks.map((c, i) => <stop key={i} offset={i / 4} stopColor={c} />)}</linearGradient>}
      <path d={body} />
      <path d={marks} />
    </svg>
  );
}

/** One corner mark: its frame in one shape, its middle in another. The part it is not about is faint. */
export function MarkThumb({ frame, middle, part }: { frame: CornerId; middle: CornerId; part: 'frame' | 'middle' }) {
  const paths = markPaths(7, 0, CORNERS[frame].r, CORNERS[middle].r);
  return (
    <svg viewBox="0 0 7 7" aria-hidden="true" className="size-5" fill="currentColor">
      <path d={paths.frame} opacity={part === 'frame' ? 1 : 0.35} />
      <path d={paths.middle} opacity={part === 'middle' ? 1 : 0.35} />
    </svg>
  );
}
