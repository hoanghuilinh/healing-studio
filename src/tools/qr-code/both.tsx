'use client';

// A code as it is in a picture, and the same one drawn anew, one over the other.
import { useCallback, useRef, useState } from 'react';
import { Icon } from '@/components/icon';
import { useEarlyText } from '@/lib/fields';
import type { Traced } from './traced';

const NOTHING = 'repeating-conic-gradient(rgb(127 127 127 / 0.2) 0 25%, transparent 0 50%) 0 0 / 18px 18px #FFFFFF';

/** The picture and the drawing in one place, with an edge between them to be pulled from side to side. `names`: of the two. `cut`: how far in from its edges the file ends, in 100. */
export function Both({ flat, svg, names = ['Your picture', 'Drawn anew'], clear, cut = 0 }: { flat: Traced['flat']; svg: string; names?: [string, string]; clear?: boolean; cut?: number }) {
  const [at, setAt] = useState(50), ref = useRef<HTMLInputElement>(null);
  useEarlyText(ref, (v) => setAt(Number(v)));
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
      <span aria-hidden="true" className={`left-2 ${tag} ${at < 30 ? 'opacity-0' : ''}`}>{names[0]}</span>
      <span aria-hidden="true" className={`right-2 ${tag} ${at > 70 ? 'opacity-0' : ''}`}>{names[1]}</span>
      <span aria-hidden="true" className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#2F5BFF]" style={{ left: `${at}%` }}><span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center rounded-full bg-[#2F5BFF] text-white shadow-lg"><Icon name="swap" /></span></span>
      {/* Its thumb is as high as the picture, as Safari on a phone only takes hold of that; and half of it is outside at either end, so that its middle is where the edge is. */}
      <input
        ref={ref} type="range" autoComplete="off" aria-label="The edge between your picture and the drawing" aria-valuetext={`The drawing covers ${100 - at} of 100`} min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))}
        className="absolute inset-y-0 -left-5.5 h-full w-[calc(100%+2.75rem)] cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-11 [&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-11 [&::-webkit-slider-thumb]:appearance-none"
      />
    </div>
  );
}
