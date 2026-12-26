'use client';

// One code out of a picture as a drawing: the very same squares with sharp edges, as the files that a printer asks for.
import { useMemo, useState } from 'react';
import { Chips } from '@/components/choices';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Range, Row } from '@/components/maker';
import { passText } from '@/lib/pass-text';
import { toCode } from '@/lib/share';
import { btn } from '@/lib/ui';
import { Both } from './both';
import { findingsOf, printed } from './check';
import { DrawnFiles } from './drawn-files';
import type { Drawn } from './drawing';
import type { Scanned } from './scan';
import { DEFAULTS, type Settings } from './settings';
import { WIDE, reachOf, sayFar, sayWide, stepOf } from './sizes';
import { svgOf } from './svg';
import { ROOM } from './traced';

export function TracedCode({ code: { size, level, traced, inverted, least, meaning: { says, again } }, number }: { code: Scanned; number?: number }) {
  const [look, setLook] = useState({ ink: '#000000', clear: false, margin: ROOM }), [own, setOwn] = useState<number | null>(null);
  const set = useMemo<Settings>(() => ({ ...DEFAULTS, ...look, ground: '#FFFFFF' }), [look]);
  const drawing = useMemo<Drawn>(() => ({ code: { size }, body: traced?.body ?? '', marks: traced?.marks ?? '', space: null }), [size, traced]);
  // The picture has the room around it that the standard asks for, and so has the drawing beside it.
  const svg = useMemo(() => svgOf(drawing, { ...set, margin: ROOM }, { sign: undefined, name: 'traced' }), [drawing, set]);
  if (!traced) return null;
  const cm = own ?? printed(drawing, set, 0.3), { mended, mirrored, flat } = traced, [worst] = findingsOf({ ...drawing, cost: 0 }, set);
  const told = [mended > 0 && (mended > 1 ? `${mended} of them were blurred or hidden in the picture, and are put right.` : 'One of them was blurred or hidden in the picture, and is put right.'), inverted && 'It was light on dark. Here it is dark on light, as every scanner reads it.', mirrored && 'It was mirrored in the picture, and is turned back.'].filter(Boolean).join(' ');
  return (
    <li className={`@container flex min-w-0 flex-col gap-4 ${number ? 'rounded-xl border border-border p-3 sm:p-4' : ''}`}>
      <Both flat={flat} svg={svg} clear={look.clear} cut={((ROOM - look.margin) / (size + ROOM * 2)) * 100} />
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-xl leading-tight font-semibold tracking-tight text-balance">{number && <span className="sr-only">{`Code ${number}: `}</span>}The same {size} × {size} squares, with sharp edges</h3>
        <p className="text-sm wrap-anywhere">{number && <span aria-hidden="true" className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-[#2F5BFF] align-text-bottom text-xs font-semibold text-white forced-color-adjust-none">{number}</span>}{says}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">Also with the same pattern and the same repair, level {level}. {told}</p>
      </div>
      <DrawnFiles drawing={drawing} set={set} cm={cm} says={says} />
      <div className="flex min-w-0 flex-col gap-4 border-t border-border pt-4">
        <div className="flex min-w-0 flex-col gap-1">
          <Range label="Width on paper" value={stepOf(WIDE, cm)} within={[0, WIDE.length - 1]} words={sayWide(cm)} onChange={(i) => setOwn(WIDE[i])} />
          <p className="text-xs text-muted-foreground">Read from up to {sayFar(reachOf(drawing, set, cm).well)} away. Every program can still make it larger or smaller.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 @md:grid-cols-3">
          <div className="col-span-2 @md:col-span-1"><Row label="Squares"><Hex label="color of the squares" hex={look.ink} onHex={(ink) => setLook((now) => ({ ...now, ink }))} /></Row></div>
          <Row label="Background"><Chips label="Background" value={look.clear ? 'none' : 'white'} options={[{ id: 'white', label: 'White' }, { id: 'none', label: 'None' }]} onChange={(id) => setLook((now) => ({ ...now, clear: id === 'none' }))} /></Row>
          <Row label="Room around it"><Chips label="Room around it" value={String(look.margin)} options={[{ id: '4', label: '4 squares' }, { id: '0', label: 'None' }]} onChange={(id) => setLook((now) => ({ ...now, margin: Number(id) }))} /></Row>
        </div>
        <p role="status" className="text-sm empty:hidden">{worst && <span className="block"><strong className="font-medium">{worst.grade === 2 ? 'Hard to scan.' : 'Some may miss it.'}</strong> <span className="text-muted-foreground">{worst.says}</span></span>}</p>
      </div>
      {least && again && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed">
          <span className="min-w-0 flex-1 basis-56">If it need not be this very one: made here, the same text fits into {least} × {least} squares. They are larger, and read from further away.</span>
          <a className={btn} href={`/tools/qr-code#s=${toCode({ ...DEFAULTS, ...again.words })}`} onClick={() => { if (again.password) passText(`wifi:${again.password}`); }}><Icon name="magic-wand" />Make a new one</a>
        </p>
      )}
    </li>
  );
}
