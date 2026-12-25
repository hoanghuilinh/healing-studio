'use client';

// On the page about one file size: how many pixels of a photo fit into so many KB, drawn beside all of them. What is picked goes along into the tool.
import { createContext, use, useState, type ReactNode } from 'react';
import { chip } from '@/lib/ui';
import { Bring } from '@/components/bring';

const FULL = { width: 3840, height: 2160 };
/** One photo of 2.5 MB, as this tool makes it fit. */
const FITS = [
  { kb: 20, width: 493, height: 277, good: 'Enough for a small picture in a list.' },
  { kb: 50, width: 799, height: 449, good: 'Enough for a form, or for a picture in a newsletter.' },
  { kb: 100, width: 1167, height: 656, good: 'About as many pixels as a phone is wide.' },
  { kb: 200, width: 1729, height: 972, good: 'Nearly as many pixels as a laptop is wide.' },
  { kb: 500, width: 3149, height: 1771, good: 'Enough to print it across a whole sheet of paper.' },
  { kb: 1000, width: FULL.width, height: FULL.height, good: 'All of its pixels. Fewer bytes are enough, too.' },
];
const kbText = (kb: number) => (kb < 1000 ? `${kb} KB` : `${kb / 1000} MB`), n = (v: number) => v.toLocaleString('en-US');

const Picked = createContext<{ kb: number; pick: (kb: number) => void } | null>(null);
/** What is picked, for the whole page. */
export function Fitting({ children }: { children: ReactNode }) {
  const [kb, pick] = useState(100);
  return <Picked value={{ kb, pick }}>{children}</Picked>;
}
export const FitBring = ({ className }: { className: string }) => <Bring to="/tools/image-compressor" query={`?template=compress-image-to-100kb&most=${use(Picked)!.kb}`} drop="Drop them to make them fit" className={className} />;

export function Fit() {
  const { kb: picked, pick } = use(Picked)!, fit = FITS.find(({ kb }) => kb === picked)!;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div role="group" aria-label="File size" className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap">
        {FITS.map(({ kb }) => <button key={kb} type="button" className={chip(fit.kb === kb)} aria-pressed={fit.kb === kb} onClick={() => pick(kb)}>{kbText(kb)}</button>)}
      </div>
      {/* The large frame is the photo as it came. Each smaller one is what fits into so many KB, all from the same corner. */}
      <div className="relative aspect-video w-full overflow-clip rounded-2xl bg-muted forced-color-adjust-none">
        {FITS.map(({ kb, width, height }) => <span key={kb} aria-hidden="true" className="absolute bottom-0 left-0 border-t border-r border-dashed border-foreground/35" style={{ width: `${(width / FULL.width) * 100}%`, height: `${(height / FULL.height) * 100}%` }} />)}
        <img
          src="/compress/beach-100kb.jpg" width={1167} height={656} fetchPriority="high" alt={`A beach with a large rock, as large as it can be in ${kbText(fit.kb)}: ${n(fit.width)} by ${n(fit.height)} pixels of ${n(FULL.width)} by ${n(FULL.height)}`}
          className="absolute bottom-0 left-0 h-auto transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${(fit.width / FULL.width) * 100}%` }}
        />
        <span className="absolute top-3 right-3 rounded-full bg-[#17141F] px-3 py-1 text-xs font-medium text-white tabular-nums">As it came: 2.5 MB</span>
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]" />
      </div>
      <div aria-live="polite" className="text-sm">
        <p className="text-lg font-semibold tracking-tight tabular-nums">{kbText(fit.kb)}: {n(fit.width)} × {n(fit.height)} pixels</p>
        <p className="text-muted-foreground">{fit.good}</p>
      </div>
      <p className="text-xs text-muted-foreground">One photo of 3,840 × 2,160 pixels, as this tool makes it fit. A calm one keeps more, a busy one less. Photo: Jacob Vlijm, CC0.</p>
    </div>
  );
}
