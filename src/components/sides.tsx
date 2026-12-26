'use client';

// Two things that should look the same, one over the other, with an edge between them to pull from side to side. The tool has a larger one, with a closer look (compare.tsx).
import { useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { useEarlyText } from '@/lib/fields';

/** `label`: what the edge is between. `says`: how large each of them is, or something else in a few words. */
export function Sides({ left, right, label, says, className = 'aspect-[4/3]' }: { left: ReactNode; right: ReactNode; label: string; says: [ReactNode, ReactNode]; className?: string }) {
  const [at, setAt] = useState(50), ref = useRef<HTMLInputElement>(null);
  useEarlyText(ref, (v) => setAt(Number(v)));
  return (
    <div className={`relative isolate w-full overflow-clip rounded-2xl bg-muted forced-color-adjust-none select-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${className}`}>
      <div className="absolute inset-0">{right}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}>{left}</div>
      {says.map((words, i) => <span key={i} aria-hidden="true" className={`pointer-events-none absolute bottom-3 rounded-full bg-[#17141F] px-3 py-1 text-xs font-medium whitespace-nowrap text-white tabular-nums transition-opacity ${i ? 'right-3' : 'left-3'} ${(i ? 100 - at : at) < 30 ? 'opacity-0' : ''}`}>{words}</span>)}
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#2F5BFF]" style={{ left: `${at}%` }}><span className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-[#2F5BFF] text-white shadow-lg"><Icon name="swap" /></span></span>
      {/* Its thumb is as high as the picture. Half of it is outside at either end, so that its middle is where the edge is. */}
      <input
        ref={ref} type="range" autoComplete="off" aria-label={label} aria-valuetext={`${at} of 100 from the left`} min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))}
        className="absolute inset-y-0 -left-5.5 h-full w-[calc(100%+2.75rem)] cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-11 [&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-11 [&::-webkit-slider-thumb]:appearance-none"
      />
    </div>
  );
}
