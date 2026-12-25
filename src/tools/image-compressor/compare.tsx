'use client';

// A picture as it came and as it is now, one over the other, with an edge between them to pull from side to side.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { chip, focusRing } from '@/lib/ui';

const ZOOMS = [{ id: 0, label: 'Fit' }, { id: 1, label: '100%' }, { id: 2, label: '200%' }];
const NOTHING = 'repeating-conic-gradient(rgb(127 127 127 / 0.25) 0 25%, transparent 0 50%) 0 0 / 16px 16px var(--background)';

/** An address once its picture is ready to be shown: until then the one before, so that nothing flickers. */
function useReady(url?: string) {
  const [ready, setReady] = useState<string>();
  useEffect(() => {
    if (!url) return;
    let live = true;
    const image = new Image(), done = () => { if (live) setReady(url); };
    image.src = url;
    image.decode().then(done, done);
    return () => { live = false; };
  }, [url]);
  return url && ready;
}

/** `size`: of the picture as it is now, in pixels. `bytes`: how large each of the two files is, in words. `onOdd`: the browser cannot show it as it came. `children`: what there is to say about it, under it. */
export function Compare({ before, after, size, bytes, onOdd, children }: { before: string; after?: string; size?: { width: number; height: number }; bytes: [string, string]; onOdd: () => void; children: ReactNode }) {
  const [at, setAt] = useState(50);
  const [zoom, setZoom] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [own, setOwn] = useState<{ of: string; width: number; height: number }>();
  const viewRef = useRef<HTMLDivElement>(null);
  /** Where on the picture somebody pressed to see more of it: 0 to 1. */
  const spotRef = useRef([0.5, 0.5]);
  const dragRef = useRef<{ x: number; y: number; left: number; top: number; far: boolean } | null>(null);
  const now = useReady(after);
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(([{ contentRect: { width, height } }]) => setBox({ w: width, h: height }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const { width: w, height: h } = size ?? (own?.of === before ? own : { width: 0, height: 0 });
  // An icon is too small to be compared: it is shown a few times as large, its pixels as squares.
  const fit = Math.min(box.w / (w || 1), box.h / (h || 1)), k = zoom || (fit < 1 ? fit : Math.max(w, h) < 200 ? Math.min(4, Math.floor(fit)) : 1), pw = Math.round(w * k), ph = Math.round(h * k), vw = Math.min(box.w, pw), vh = Math.min(box.h, ph);
  /** The edge stays where it is on the screen while the picture moves under it. */
  const cut = useCallback(() => { const el = viewRef.current; el?.style.setProperty('--cut', `${el.scrollLeft + (at / 100) * vw}px`); }, [at, vw]);
  useLayoutEffect(cut, [cut]);
  useLayoutEffect(() => {
    const el = viewRef.current, [x, y] = spotRef.current;
    if (el && zoom) el.scrollTo(x * el.scrollWidth - el.clientWidth / 2, y * el.scrollHeight - el.clientHeight / 2);
  }, [zoom, before]);

  const spot = (e: { clientX: number; clientY: number }) => { const b = viewRef.current!.firstElementChild!.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
  /** A mouse cannot swipe: it takes hold of the picture. */
  const hold = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    dragRef.current = null;
    if (!zoom || e.pointerType !== 'mouse' || e.button) return;
    dragRef.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, far: false };
    el.setPointerCapture(e.pointerId);
  };
  const pull = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || !e.buttons) return;
    d.far ||= Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4;
    if (d.far) e.currentTarget.scrollTo(d.left + d.x - e.clientX, d.top + d.y - e.clientY);
  };
  const press = (e: { clientX: number; clientY: number }) => { if (dragRef.current?.far) return; spotRef.current = spot(e); setZoom(zoom ? 0 : 1); };

  // On a picture that is low or narrow there is no room for them.
  const tag = 'pointer-events-none absolute bottom-2 rounded-2xl bg-[#17141F] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white tabular-nums transition-opacity @max-[10rem]:hidden [@container(max-height:5rem)]:hidden';
  return (
    <>
    <div ref={measure} className="relative min-h-0 flex-1">
      <div className="absolute top-1/2 left-1/2 -translate-1/2 overflow-clip rounded-lg [container-type:size] forced-color-adjust-none shadow-[0_0_0_1px_var(--border)] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring" style={{ width: vw, height: vh, background: NOTHING }}>
        <div ref={viewRef} onScroll={cut} onPointerDown={hold} onPointerMove={pull} onClick={press}
          {...(zoom ? { tabIndex: 0, role: 'region', 'aria-label': 'The picture, larger. Scroll to see the rest of it' } : {})}
          className={`absolute inset-0 rounded-lg select-none ${zoom ? 'cursor-grab overflow-auto overscroll-contain active:cursor-grabbing' : 'cursor-zoom-in overflow-hidden'} ${focusRing} focus-visible:-outline-offset-2`}>
          <div className={`relative ${k > 1 ? '[image-rendering:pixelated]' : ''}`} style={{ width: pw, height: ph }}>
            <img src={before} alt="As it came" draggable={false} className="absolute inset-0 size-full max-w-none" onError={onOdd} onLoad={({ currentTarget: i }) => setOwn({ of: before, width: i.naturalWidth || 512, height: i.naturalHeight || 512 })} />
            {now && (
              // Its own ground, or what was see-through would show the other one.
              <div className="absolute inset-0" style={{ clipPath: 'inset(0 0 0 var(--cut))', background: NOTHING }}><img src={now} alt="As it is now" draggable={false} className="size-full max-w-none" /></div>
            )}
          </div>
        </div>
        {['Before', 'Now'].map((word, i) => <span key={word} aria-hidden="true" className={`${i ? 'right-2' : 'left-2'} ${tag} ${(i ? 100 - at : at) < 25 ? 'opacity-0' : ''}`}><span className="@max-[16rem]:hidden">{word}: </span>{bytes[i]}</span>)}
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#2F5BFF]" style={{ left: `${at}%` }}><span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center rounded-full bg-[#2F5BFF] text-white shadow-lg"><Icon name="swap" /></span></span>
        {/* Only its thumb can be taken hold of, which is as high as the picture; beside it the picture can be moved. Half of it is outside at either end, so that its middle is where the edge is. */}
        <input
          type="range" aria-label="The edge between the picture as it came and as it is now" aria-valuetext={`The one as it is now covers ${100 - at} of 100`} min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))}
          className="pointer-events-none absolute inset-y-0 -left-5.5 h-full w-[calc(100%+2.75rem)] cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-11 [&::-webkit-slider-runnable-track]:h-full [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-11 [&::-webkit-slider-thumb]:appearance-none"
        />
      </div>
    </div>
    <div data-low className="flex min-h-9 flex-wrap items-center gap-3 max-lg:min-h-8 max-lg:gap-2">
      <div className="flex min-w-32 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-muted-foreground max-lg:text-xs">{children}</div>
      <div role="group" aria-label="Zoom" className="flex flex-none gap-1">
        {ZOOMS.map((z) => <button key={z.id} aria-pressed={zoom === z.id} onClick={() => { spotRef.current = [0.5, 0.5]; setZoom(z.id); }} className={`${chip(zoom === z.id)} max-sm:px-2.5`}>{z.label}</button>)}
      </div>
    </div>
    </>
  );
}
