// Frames around the codes in a picture, and their numbers. They lie on it, and count from its corners: 0 to 1.
import type { Read } from './read';

/** Where the camera is seen: upright on a phone, as it is held. */
export const VIEW = 'aspect-[3/4] max-h-[60svh] w-full rounded-xl bg-black sm:aspect-[4/3]';

export function Frames({ codes }: { codes: { corners: Read['corners']; size: number }[] }) {
  // A little outside its edge, so that the frame does not lie on the squares.
  const frames = codes.map(({ corners, size }) => { const [mx, my] = [0, 1].map((k) => corners.reduce((sum, c) => sum + c[k], 0) / 4), k = 1 + 4 / size; return corners.map(([x, y]) => [mx + (x - mx) * k, my + (y - my) * k]); });
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none" strokeLinejoin="round">
        {[['#FFFFFF', 'clamp(5px, 1.3cqw, 11px)'], ['#2F5BFF', 'clamp(2.5px, 0.65cqw, 6px)']].map(([stroke, strokeWidth]) => frames.map((f, i) => <path key={`${stroke}${i}`} d={`M${f.map((p) => p.map((n) => +n.toFixed(4)).join(' ')).join('L')}Z`} stroke={stroke} style={{ strokeWidth }} vectorEffect="non-scaling-stroke" />))}
      </svg>
      {frames.length > 1 && frames.map(([[x, y]], i) => (
        <span key={i} aria-hidden="true" className="absolute grid size-[1.6em] -translate-1/2 place-items-center rounded-full bg-[#2F5BFF] text-[clamp(0.6875rem,3cqw,2.25rem)] leading-none font-semibold text-white shadow-[0_0_0_0.12em_#fff]" style={{ left: `clamp(0.9em, ${(x * 100).toFixed(2)}%, 100% - 0.9em)`, top: `clamp(0.9em, ${(y * 100).toFixed(2)}%, 100% - 0.9em)` }}>{i + 1}</span>
      ))}
    </>
  );
}
