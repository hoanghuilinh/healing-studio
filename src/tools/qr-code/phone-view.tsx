// What a phone sees of a code from where somebody stands: its whole picture, with something beside the code whose size one knows,
// and the corner of the code enlarged, down to the pixels of the camera.
import type { ReactNode } from 'react';
import { sideOf, type Drawing } from './drawing';
import { grayUrl, seenBy } from './seen';
import type { Settings } from './settings';
import { ACROSS, SOME, pixelsEach } from './sizes';
import { short } from './svg';

/** The picture, in units of its own, and how many pixels of the camera the glass shows across. */
const W = 300, H = 400, MANY = 36, GLASS = { x: 208, y: 290, r: 78 };
/** What is beside it, by how far away one is: drawn in centimetres, standing on 0. */
const BESIDE: { until: number; name: string; ground: string; draw: ReactNode }[] = [
  { until: 0.22, name: 'a coin', ground: '#DCC9AE', draw: <><circle cx="1.2" cy="-1.2" r="1.2" fill="#C9963A" /><circle cx="1.2" cy="-1.2" r="0.95" fill="#E2B75C" /></> },
  { until: 0.55, name: 'a bank card', ground: '#DCC9AE', draw: <><rect y="-5.4" width="8.56" height="5.4" rx="0.32" fill="#3F5AA8" /><rect y="-4.7" width="8.56" height="1" fill="#1F2D5C" /><rect x="0.7" y="-2.7" width="1.2" height="0.95" rx="0.15" fill="#E4C97A" /></> },
  { until: 2.2, name: 'a sheet of paper', ground: '#CFD6DF', draw: <><rect y="-29.7" width="21" height="29.7" fill="#FFFFFF" /><path d="M3 -25h9M3 -21h15M3 -18h15M3 -15h15M3 -12h15M3 -9h8" stroke="#9AA3B2" strokeWidth="1" /></> },
  { until: Infinity, name: 'a door', ground: '#D6DAE0', draw: <><rect x="-500" width="9000" height="9000" fill="#A8998A" /><rect y="-205" width="90" height="205" fill="#8B5E3C" /><path d="M14 -188h62v72h-62zM14 -98h62v80h-62z" fill="#754C2F" /><circle cx="81" cy="-104" r="3.4" fill="#E4C97A" /></> },
];
export const besideAt = (metres: number) => BESIDE.find((b) => metres <= b.until)!;

/** `label`: what it shows, in words. `name` keeps it apart from another one on the page. */
export function PhoneView({ drawing, set, cm, metres, label, name, className }: { drawing: Drawing; set: Settings; cm: number; metres: number; label: string; name: string; className: string }) {
  const side = sideOf(drawing, set), each = pixelsEach(drawing, set, cm, metres), unit = W / (metres * 100), wide = cm * unit, x = (W - wide) / 2, y = Math.max(20, 128 - wide / 2), beside = besideAt(metres);
  // The part that the glass shows: how large it is in the picture, and where the corner of the code lies in it.
  const part = (MANY / ACROSS) * W, corner = (set.margin / side) * wide, seen = { x: x + corner + part * 0.3, y: y + corner + part * 0.3 }, r = part / 2;
  const far = Math.hypot(GLASS.x - seen.x, GLASS.y - seen.y), lean = Math.atan2(GLASS.y - seen.y, GLASS.x - seen.x), open = Math.acos((r - GLASS.r) / far), edge = (c: { x: number; y: number }, by: number, turn: number) => `${short(c.x + by * Math.cos(turn))} ${short(c.y + by * Math.sin(turn))}`;
  const tip = Math.min(14, wide / 3), a = x - 6, b = y - 6, e = wide + 12;
  return (
    <svg viewBox="-9 -9 318 418" role="img" aria-label={label} className={className}>
      <defs>
        <clipPath id={`${name}-screen`}><rect width={W} height={H} rx="30" /></clipPath>
        <clipPath id={`${name}-glass`}><circle cx={GLASS.x} cy={GLASS.y} r={GLASS.r} /></clipPath>
      </defs>
      <rect x="-8.5" y="-8.5" width={W + 17} height={H + 17} rx="38" fill="#17141F" stroke="#8A8794" />
      <g clipPath={`url(#${name}-screen)`}>
        <rect width={W} height={H} fill={beside.ground} />
        <g transform={`translate(24 372) scale(${short(unit)})`}>{beside.draw}</g>
        <g transform={`translate(${short(x)} ${short(y)}) scale(${wide / side})`}>
          <path fill={set.ground} d={`M0 0h${side}v${side}H0z`} />
          <path fill={set.ink} d={drawing.body + drawing.marks} transform={`translate(${set.margin} ${set.margin})`} />
        </g>
        {/* As the camera of a phone marks a code that it has read. */}
        {each >= SOME && <path d={`M${a} ${b + tip}v${-tip}h${tip}M${a + e - tip} ${b}h${tip}v${tip}M${a + e} ${b + e - tip}v${tip}h${-tip}M${a + tip} ${b + e}h${-tip}v${-tip}`} fill="none" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />}
        <path d={`M${edge(seen, r, lean + open)}L${edge(GLASS, GLASS.r, lean + open)}L${edge(GLASS, GLASS.r, lean - open)}L${edge(seen, r, lean - open)}`} fill="#FFFFFF" fillOpacity="0.35" />
        <circle cx={short(seen.x)} cy={short(seen.y)} r={short(r)} fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
        <image href={grayUrl(seenBy(drawing, set.margin, each, MANY), MANY)} x={GLASS.x - GLASS.r} y={GLASS.y - GLASS.r} width={GLASS.r * 2} height={GLASS.r * 2} clipPath={`url(#${name}-glass)`} style={{ imageRendering: 'pixelated' }} />
        <circle cx={GLASS.x} cy={GLASS.y} r={GLASS.r} fill="none" stroke="#FFFFFF" strokeWidth="6" />
      </g>
    </svg>
  );
}
