'use client';

// The maker on the page about codes in color: any two, a gradient, and what is left of them for a scanner.
import { useMemo } from 'react';
import { Check } from '@/components/choices';
import { Hex } from '@/components/hex-field';
import { Range, Row, card } from '@/components/maker';
import { inksOf, lightness } from './drawing';
import { LinkField, Preview, ReadyColours, columns } from './look-parts';
import { Take, useMaking } from './maker-parts';
import { useCode } from './use-code';

const two = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0'), gray = (v: number) => `#${two(v).repeat(3)}`;
/** The code as something sees it that tells light from dark but no colors: how light each color is to a camera, and how much red light comes back from it. */
const EYES = [
  { id: 'phone', label: 'For a phone', see: lightness, close: 'too close, about 40 are needed.' },
  { id: 'red', label: 'In red light', see: (hex: string) => parseInt(hex.slice(1, 3), 16) / 255, close: 'too close for many tills. Phones do not mind.' },
];

export function ColourMaker() {
  const { set, update } = useMaking(), code = useCode(set, '', null, undefined), { svg, wrong } = code;
  const seen = useMemo(() => EYES.map(({ id, label, see, close }) => {
    const apart = Math.round((see(set.ground) - Math.max(...[...inksOf(set), ...(set.marks ? [set.marks] : [])].map(see))) * 100);
    return { id, label, apart, says: apart < 0 ? 'light on dark, which many scanners miss.' : apart < 40 ? close : 'that is enough.', svg: svg.replace(/page-/g, `${id}-`).replace(/#[\da-f]{6}/gi, (hex) => gray(see(hex))) };
  }), [svg, set]);
  return (
    <div className={`@container ${card}`}>
      <div className={columns}>
        <Preview code={code} />
        <div className="flex min-w-0 flex-col gap-3">
          <LinkField />
          <ul aria-label="Without its colors" className="grid grid-cols-2 gap-3">
            {seen.map((s) => (
              <li key={s.id} className="flex min-w-0 flex-col gap-1.5 text-xs">
                <span aria-hidden="true" className={`block overflow-clip rounded-md forced-color-adjust-none shadow-[0_0_0_1px_var(--border)] [&>svg]:block [&>svg]:w-full ${wrong ? '[&>svg]:opacity-10' : ''}`} dangerouslySetInnerHTML={{ __html: s.svg }} />
                <span className="font-medium">{s.label}</span>
                <span className="text-muted-foreground"><strong className="font-semibold text-foreground tabular-nums">{Math.abs(s.apart)} of 100 apart</strong>: {s.says}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ReadyColours />
      <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 @md:grid-cols-4">
        <Row label={set.second ? 'From' : 'Squares'}><Hex label={set.second ? 'color it begins with' : 'color of the squares'} hex={set.ink} onHex={(ink) => update({ ink })} /></Row>
        {set.second && <Row label="To"><Hex label="color it ends with" hex={set.second} onHex={(second) => update({ second })} /></Row>}
        {set.marks && <Row label="Corner marks"><Hex label="corner marks" hex={set.marks} onHex={(marks) => update({ marks })} /></Row>}
        <Row label="Background"><Hex label="background" hex={set.ground} onHex={(ground) => update({ ground })} /></Row>
      </div>
      <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
        <Check checked={!!set.second} onChange={(on) => update({ second: on ? '#7C3AED' : undefined })} title="Gradient">From one color into another, over the whole code.</Check>
        <Check checked={!!set.marks} onChange={(on) => update({ marks: on ? set.second ?? set.ink : undefined })} title="Another color for the corner marks">For one bright brand color among dark squares.</Check>
      </div>
      {set.second && <Range label="Angle" value={set.angle} within={[0, 360]} step={5} unit="°" onChange={(angle) => update({ angle })} />}
      <Take code={code} password="" />
    </div>
  );
}
