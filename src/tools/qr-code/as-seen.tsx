// A code as a scanner makes it out: its squares, in red those that it takes for something else, and in red a side without room. For the page that checks codes.
import type { Check } from './points';

const INK = '#17141F', WRONG = '#DC2626';

/** Turned as in the picture. `name`: what it says to somebody who does not see it; without one it is only an illustration. */
export function AsSeen({ drawing: { size, squares, off, lies = '', room }, name, className }: { drawing: Omit<Check['drawing'], 'lies'> & { lies?: string }; name?: string; className: string }) {
  const all = size + 8, half = size / 2, [top, right, below, left] = room.map((r) => 4 - r);
  const strip = (short: number, x: number, y: number, w: number, h: number) => short > 0 && <rect x={x} y={y} width={w} height={h} fill={short > 2 ? '#FCA5A5' : '#E4E4E7'} />;
  return (
    <svg viewBox={`-4 -4 ${all} ${all}`} {...(name ? { role: 'img', 'aria-label': name } : { 'aria-hidden': true })} className={`forced-color-adjust-none ${className}`}>
      <rect x={-4} y={-4} width={all} height={all} fill="#FFFFFF" />
      <g transform={lies && `translate(${half} ${half}) ${lies} translate(${-half} ${-half})`}>
        {strip(top, -4, -4, all, top)}
        {strip(right, size + 4 - right, -4, right, all)}
        {strip(below, -4, size + 4 - below, all, below)}
        {strip(left, -4, -4, left, all)}
        <path d={squares} fill={INK} />
        <path d={off} fill={WRONG} />
      </g>
    </svg>
  );
}
