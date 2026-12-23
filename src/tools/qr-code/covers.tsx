// What lies on a code, over its picture: ink, scratches, a sticker.
import type { Cover } from './harm';

const v = (n: number) => +(n * 100).toFixed(2);
export const Covers = ({ of, className = 'absolute inset-0 size-full' }: { of: readonly Cover[]; className?: string }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
    {of.map(({ points, wide, color }, i) => {
      const d = `M${points.map(([x, y]) => `${v(x)} ${v(y)}`).join('L')}`;
      return wide ? <path key={i} d={points.length > 1 ? d : `${d}h0`} fill="none" stroke={color} strokeWidth={v(wide)} strokeLinecap="round" strokeLinejoin="round" />
        : <path key={i} d={`${d}z`} fill={color} stroke="rgb(0 0 0 / 0.18)" strokeWidth="0.4" />;
    })}
  </svg>
);
