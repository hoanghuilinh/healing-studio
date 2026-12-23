'use client';

// One code out of a picture as a drawing: the very same squares with sharp edges, as the files that a printer asks for.
import { useCallback, useMemo, useState } from 'react';
import { Chips } from '@/components/choices';
import { Hex } from '@/components/hex-field';
import { Icon } from '@/components/icon';
import { Range, Row } from '@/components/maker';
import { passText } from '@/lib/pass-text';
import { toCode } from '@/lib/share';
import { btn } from '@/lib/ui';
import { useRun } from '@/state/run';
import { findingsOf, printed } from './check';
import type { Drawn } from './drawing';
import type { Format } from './make-file';
import type { Scanned } from './scan';
import { DEFAULTS, type Settings } from './settings';
import { WIDE, dotsFor, reachOf, sayFar, sayWide, stepOf } from './sizes';
import { svgOf } from './svg';
import { ROOM, type Traced } from './traced';

const FILES: Format[] = ['svg', 'pdf', 'eps', 'png'];
const NOTHING = 'repeating-conic-gradient(rgb(127 127 127 / 0.2) 0 25%, transparent 0 50%) 0 0 / 18px 18px #FFFFFF';

/** The picture and the drawing in one place, with an edge between them to be pulled from side to side. `cut`: how far in from its edges the file ends, in 100. */
function Both({ flat, svg, clear, cut }: { flat: Traced['flat']; svg: string; clear: boolean; cut: number }) {
  const [at, setAt] = useState(50);
  const draw = useCallback((c: HTMLCanvasElement | null) => {
    if (!c || typeof flat === 'string') return;
    c.width = c.height = flat.side;
    c.getContext('2d')!.putImageData(new ImageData(flat.data, flat.side), 0, 0);
  }, [flat]);
  const tag = 'absolute bottom-2 rounded-full bg-[#17141F] px-2.5 py-1 text-xs font-medium text-white transition-opacity';
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(28rem,80svh)] overflow-clip rounded-xl bg-white forced-color-adjust-none shadow-[0_0_0_1px_var(--border)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
      {typeof flat === 'string' ? <img src={flat} alt="" className="absolute inset-0 size-full" /> : <canvas ref={draw} aria-hidden="true" className="absolute inset-0 size-full" />}
      <div aria-hidden="true" className="absolute inset-0 [&>svg]:block [&>svg]:size-full" style={{ clipPath: `inset(0 0 0 ${at}%)`, background: clear ? NOTHING : '#FFFFFF' }} dangerouslySetInnerHTML={{ __html: svg }} />
      {cut > 0 && <span aria-hidden="true" className="absolute border border-dashed border-[#2F5BFF]" style={{ inset: `${cut}%` }} />}
      <span aria-hidden="true" className={`left-2 ${tag} ${at < 30 ? 'opacity-0' : ''}`}>Your picture</span>
      <span aria-hidden="true" className={`right-2 ${tag} ${at > 70 ? 'opacity-0' : ''}`}>Drawn anew</span>
      <span aria-hidden="true" className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#2F5BFF]" style={{ left: `${at}%` }}><span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center rounded-full bg-[#2F5BFF] text-white shadow-lg"><Icon name="swap" /></span></span>
      {/* Its thumb is as high as the picture, as Safari on a phone only takes hold of that; and half of it is outside at either end, so that its middle is where the edge is. */}
      <input
        type="range" aria-label="The edge between your picture and the drawing" aria-valuetext={`The drawing covers ${100 - at} of 100`} min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))}
        className="absolute inset-y-0 -left-5.5 h-full w-[calc(100%+2.75rem)] cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-11 [&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-11 [&::-webkit-slider-thumb]:appearance-none"
      />
    </div>
  );
}

export function TracedCode({ code: { size, level, traced, inverted, least, meaning: { says, again } }, number }: { code: Scanned; number?: number }) {
  const [look, setLook] = useState({ ink: '#000000', clear: false, margin: ROOM }), [own, setOwn] = useState<number | null>(null), { busy, says: failed, run } = useRun();
  const set = useMemo<Settings>(() => ({ ...DEFAULTS, ...look, ground: '#FFFFFF' }), [look]);
  const drawing = useMemo<Drawn>(() => ({ code: { size }, body: traced?.body ?? '', marks: traced?.marks ?? '', space: null }), [size, traced]);
  // The picture has the room around it that the standard asks for, and so has the drawing beside it.
  const svg = useMemo(() => svgOf(drawing, { ...set, margin: ROOM }, { sign: undefined, name: 'traced' }), [drawing, set]);
  if (!traced) return null;
  const cm = own ?? printed(drawing, set, 0.3), { mended, mirrored, flat } = traced, [worst] = findingsOf({ ...drawing, cost: 0 }, set), side = size + look.margin * 2;
  const save = (format: Format) => run(async () => (await import('./make-file')).saveFile({ set, password: '', drawing, own: null, says }, format, dotsFor(side, cm), cm), 'The file could not be made. Try again.');
  const told = [mended > 0 && (mended > 1 ? `${mended} of them were blurred or hidden in the picture, and are put right.` : 'One of them was blurred or hidden in the picture, and is put right.'), inverted && 'It was light on dark. Here it is dark on light, as every scanner reads it.', mirrored && 'It was mirrored in the picture, and is turned back.'].filter(Boolean).join(' ');
  return (
    <li className={`@container flex min-w-0 flex-col gap-4 ${number ? 'rounded-xl border border-border p-3 sm:p-4' : ''}`}>
      <Both flat={flat} svg={svg} clear={look.clear} cut={((ROOM - look.margin) / (size + ROOM * 2)) * 100} />
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-xl leading-tight font-semibold tracking-tight text-balance">{number && <span className="sr-only">{`Code ${number}: `}</span>}The same {size} × {size} squares, with sharp edges</h3>
        <p className="text-sm wrap-anywhere">{number && <span aria-hidden="true" className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-[#2F5BFF] align-text-bottom text-xs font-semibold text-white forced-color-adjust-none">{number}</span>}{says}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">Also with the same pattern and the same repair, level {level}. {told}</p>
      </div>
      <Row label="Download">
        <div className="grid grid-cols-2 gap-2 @sm:grid-cols-4">
          {FILES.map((format) => <button key={format} type="button" aria-label={`Download ${format.toUpperCase()}`} className={`${btn} justify-center`} disabled={busy} onClick={() => save(format)}><Icon name="download" />{format.toUpperCase()}</button>)}
        </div>
        <span role="status" className="text-xs text-muted-foreground empty:hidden">{failed}</span>
      </Row>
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
        <p role="status" className="text-sm empty:hidden">{worst && <><strong className="font-medium">{worst.grade === 2 ? 'Hard to scan.' : 'Some may miss it.'}</strong> <span className="text-muted-foreground">{worst.says}</span></>}</p>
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
