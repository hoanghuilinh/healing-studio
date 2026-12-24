'use client';

// One code that something has happened to: what is left of it, the whole one in its place, and what it says.
import { useMemo } from 'react';
import { Icon } from '@/components/icon';
import { Both } from './both';
import { printed } from './check';
import { DrawnFiles } from './drawn-files';
import type { Drawn } from './drawing';
import { FoundCode } from './found-code';
import type { Scanned } from './scan';
import { DEFAULTS, type Settings } from './settings';
import { svgOf } from './svg';
import type { Traced } from './traced';

const PLAIN: Settings = { ...DEFAULTS, ink: '#000000', ground: '#FFFFFF' };
function wholeOf(size: number, { body, marks }: Pick<Traced, 'body' | 'marks'>) {
  const drawing: Drawn = { code: { size }, body, marks, space: null };
  return { drawing, svg: svgOf(drawing, PLAIN, { sign: undefined, name: 'whole' }) };
}

export function RescuedCode({ code, number }: { code: Scanned; number?: number }) {
  const { size, traced, gone, wrong, repairs, meaning: { says } } = code;
  const whole = useMemo(() => traced && wholeOf(size, traced), [size, traced]);
  if (!traced || !whole) return null;
  const { mended, flat } = traced, { drawing, svg } = whole;
  // How bad it is for everybody else.
  const others = gone !== undefined ? 'One of its corner squares cannot be made out, and most scanners do not find a code then. Put a whole one in its place.'
    : wrong > repairs ? 'That is more than most scanners can repair. Put a whole one in its place.'
    : wrong > repairs / 2 ? 'Most scanners can still repair that in a good picture. Not much more may happen to it.'
    : mended ? 'Other scanners can repair that as well.' : 'If something else does not read it, it is not for what is missing.';
  return (
    <FoundCode
      code={code} number={number}
      top={(
        <>
          <Both flat={flat} svg={svg} names={['What is left', 'Whole again']} />
          <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><span className="mt-1"><Icon name="circle-info" size={14} /></span>{`${mended ? `${mended} of its ${size * size} squares were gone or looked wrong, and are put right.` : `All of its ${size * size} squares are as they should be.`} ${others}`}</p>
        </>
      )}
      instead={<DrawnFiles label="The same code, whole" drawing={drawing} set={PLAIN} cm={printed(drawing, PLAIN, 0.3)} says={says} />}
    />
  );
}
