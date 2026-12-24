'use client';

// On the page about several widths: five files of one photo, and which screen takes which. The screens are drawn as wide as they say they are, all at one scale.
import { useState } from 'react';
import { focusRing } from '@/lib/ui';
import { needOf, pickOf } from './widths';

/** One photo of 2.0 MB, as this tool makes it. */
const FILES = [{ width: 830, kb: 92 }, { width: 1180, kb: 192 }, { width: 1370, kb: 233 }, { width: 1920, kb: 423 }, { width: 2560, kb: 593 }], WIDTHS = FILES.map((f) => f.width), MOST = FILES[FILES.length - 1].kb;
const SCREENS = [
  { name: 'Phone', wide: 414, high: 896, sharp: 2 },
  { name: 'Sharper phone', wide: 390, high: 844, sharp: 3 },
  { name: 'Small laptop', wide: 1366, high: 768, sharp: 1 },
  { name: 'Large screen', wide: 1920, high: 1080, sharp: 1 },
  { name: 'Sharp laptop', wide: 1470, high: 956, sharp: 2 },
].map((s) => { const need = needOf(0, s.wide, s.sharp), width = pickOf(WIDTHS, need); return { ...s, need, width, kb: FILES.find((f) => f.width === width)!.kb }; });
const n = (v: number) => v.toLocaleString('en-US');

/** How many CSS pixels of a screen are one hundredth of the frame that it is drawn in. */
const SCALE = 21;

export function Screens() {
  const [at, setAt] = useState(0), now = SCREENS[at], part = now.wide / SCALE;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="@container relative grid aspect-[16/10] w-full place-items-center overflow-clip rounded-2xl bg-muted forced-color-adjust-none">
        <div className="overflow-clip rounded-[1.8cqw] border-[0.8cqw] border-[#17141F] bg-white transition-[width,height] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${part}cqw`, height: `${now.high / SCALE}cqw` }}>
          {/* It has two files itself: the large one comes when a large screen is picked. */}
          <img
            srcSet="/compress/photo-ladder.jpg 480w, /compress/ladder.jpg 960w" sizes={`(min-width: 64rem) ${Math.round(part * 5.2)}px, ${Math.round(part)}vw`} src="/compress/ladder.jpg" width={960} height={640}
            alt={`A ladder up a hill into the clouds, on a ${now.name.toLowerCase()}`} className="block h-auto w-full"
          />
          <span aria-hidden="true" className="flex flex-col gap-[1.4cqw] p-[1.6cqw]">{[100, 92, 97, 60].map((w) => <i key={w} className="h-[1.1cqw] rounded-full bg-[#17141F]/20" style={{ width: `${w}%` }} />)}</span>
        </div>
      </div>
      <div aria-live="polite" className="text-sm">
        <p className="text-lg font-semibold tracking-tight tabular-nums">{now.name}: {now.kb < MOST ? `${now.kb} KB in place of ${MOST}` : `all ${MOST} KB`}</p>
        <p className="text-muted-foreground tabular-nums">{n(now.wide)} px wide{now.sharp > 1 && ` with ${now.sharp} pixels for each`}: needs {n(now.need)}, takes the file with {n(now.width)}.</p>
      </div>
      <ul aria-label="Screens, and the file that each one takes" className="flex flex-col gap-1">
        {SCREENS.map((s, i) => (
          <li key={s.name}>
            <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`grid min-h-11 w-full grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] items-center gap-3 rounded-lg px-2 py-1 text-left text-sm ${i === at ? 'bg-muted' : 'hover:bg-muted/60'} ${focusRing}`}>
              <span className="flex min-w-0 flex-col leading-tight"><span className="font-medium">{s.name}</span><span className="text-xs text-muted-foreground tabular-nums">{n(s.width)} px</span></span>
              <span aria-hidden="true" className={`h-3 rounded-r-sm ${i === at ? 'bg-foreground' : 'bg-foreground/45'}`} style={{ width: `${(s.kb / MOST) * 100}%` }} />
              <span className="w-14 text-right font-semibold whitespace-nowrap tabular-nums">{s.kb} KB</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">One photo across the whole window, as this tool makes it. It came with 2.0 MB. Photo: Brodie Vissers, CC0.</p>
    </div>
  );
}
