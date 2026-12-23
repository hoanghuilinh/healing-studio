'use client';

// The gradient where it is used: a banner, words, a card, a photo with words on it.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { samplePair } from '@/lib/ui';
import { PAGE, imagesOf, type Frame } from './code';
import { CHECKER } from './colours';
import { standing, worst, type Gradient } from './gradient';
import type { Settings } from './settings';

/** White and near-black, for words. */
export const WORDS = { white: '#FFFFFF', dark: '#17141F' };
/** The one that reads better on it, with its lowest contrast. */
export function bestWords(g: Gradient): { white: number; dark: number; colour: string } {
  const [white, dark] = [worst(g, WORDS.white), worst(g, WORDS.dark)];
  return { white, dark, colour: white >= dark ? WORDS.white : WORDS.dark };
}

const RAD = Math.PI / 180;
/** Where a pull sets the direction: straight ways are easy to hit. */
const near = (angle: number) => { const a = Math.round((angle + 360) % 360), way = Math.round(a / 45) * 45; return (Math.abs(a - way) <= 3 ? way : a) % 360; };

/** The ring that sets where a gradient goes, or where its centre is. */
function Ring({ g, onChange }: { g: Gradient; onChange: (patch: Partial<Gradient>) => void }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [drag, setDrag] = useState(false);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(layerRef.current!);
    return () => ro.disconnect();
  }, []);
  const linear = g.shape === 'linear', far = Math.min(box.w, box.h) * 0.36;
  const at = linear ? { x: box.w / 2 + Math.sin(g.angle * RAD) * far, y: box.h / 2 - Math.cos(g.angle * RAD) * far } : { x: (g.x / 100) * box.w, y: (g.y / 100) * box.h };
  const follow = (e: PointerEvent) => {
    const r = layerRef.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, share = (v: number, of: number) => Math.round(Math.min(1, Math.max(0, v / of)) * 100);
    onChange(linear ? { angle: near(Math.atan2(x - r.width / 2, r.height / 2 - y) / RAD) } : { x: share(x, r.width), y: share(y, r.height) });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key], within = (v: number) => Math.min(100, Math.max(0, v));
    if (!d) return;
    e.preventDefault();
    onChange(linear ? { angle: (g.angle + (d[0] - d[1]) * (e.shiftKey ? 1.5 : 1) + 360) % 360 } : { x: within(g.x + d[0]), y: within(g.y + d[1]) });
  };
  return (
    <div ref={layerRef} className="absolute inset-0">
      {box.w > 0 && (
        <>
          {linear && <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 h-0.5 origin-left -translate-y-1/2 rounded-full bg-white/70 shadow-[0_0_0_0.5px_rgb(0_0_0/0.25)]" style={{ width: far, rotate: `${g.angle - 90}deg` }} />}
          <button
            type="button" className={`stage-ring is-center before:absolute before:-inset-3 before:content-[''] ${drag ? 'is-drag' : ''}`} style={{ left: at.x, top: at.y }}
            aria-label={linear ? `Direction, ${g.angle}°. Arrow keys turn it.` : `Centre, ${g.x}% across and ${g.y}% down. Arrow keys move it.`}
            onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); }}
            onPointerMove={(e) => { if (drag) follow(e); }}
            onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)} onKeyDown={onKeyDown}
          >
            <span className="stage-ring-label">{linear ? `${g.angle}°` : 'Centre'}</span>
          </button>
        </>
      )}
    </div>
  );
}

const PLACE = { x: ['justify-items-start text-left', 'justify-items-center text-center', 'justify-items-end text-right'], y: ['content-start', 'content-center', 'content-end'] };
function Banner({ words, colour, x = 0, y = 2 }: { words: string; colour: string; x?: number; y?: number }) {
  return (
    <div className={`pointer-events-none absolute inset-0 grid gap-1 p-5 lg:gap-2 lg:p-8 ${PLACE.x[x]} ${PLACE.y[y]}`} style={{ color: colour }}>
      <p className="max-w-full text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl lg:text-4xl">{words}</p>
      <p className="text-xs sm:text-sm">And a line of small words.</p>
    </div>
  );
}

const describe = (g: Gradient) => `${{ linear: 'Linear', radial: 'Radial', conic: 'Conic' }[g.shape]} gradient of ${g.stops.length} colours`;

function Picture({ set, g, photo, onChange }: { set: Settings; g: Gradient; photo: string; onChange: (patch: Partial<Gradient>) => void }) {
  const over = set.use === 'overlay', at = over ? standing(g) : null;
  return (
    <div className="relative min-h-0 flex-1">
      <div className="absolute inset-0 overflow-hidden rounded-2xl shadow-[0_0_0_1px_var(--border)]" style={{ background: over ? undefined : CHECKER }}>
        {over && <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />}
        <div role="img" aria-label={`${describe(g)}${over ? ' over a photo' : ''}`} data-gradient className="absolute inset-0" style={{ backgroundImage: imagesOf(g).now }} />
        {set.words && <Banner words={set.words} colour={at ? WORDS.white : bestWords(g).colour} x={at?.x} y={at?.y} />}
      </div>
      <Ring key={g.shape} g={g} onChange={onChange} />
    </div>
  );
}

function borderStyle(image: string, frame: Frame, inside: string): { box: CSSProperties; ring?: CSSProperties } {
  const round = { borderRadius: frame.radius };
  if (!frame.hollow) return { box: { ...round, border: `${frame.line}px solid transparent`, background: `linear-gradient(${inside}, ${inside}) padding-box, ${image} border-box` } };
  const all = 'linear-gradient(#000 0 0)';
  return { box: round, ring: { padding: frame.line, backgroundImage: image, WebkitMask: `${all} content-box, ${all}`, WebkitMaskComposite: 'xor', mask: `${all} content-box exclude, ${all}` } };
}

/** On a light page and on a dark one: colours that shine on one may be lost on the other. */
function Pages({ children }: { children: (page: { title: string; page: string; words: string; dark: boolean }) => ReactNode }) {
  return (
    <div tabIndex={0} role="region" aria-label="Preview" className={`${samplePair} lg:grid-cols-1`}>
      {[{ title: 'Light page', page: PAGE.light, words: '#17141F', dark: false }, { title: 'Dark page', page: PAGE.dark, words: '#F4F4F5', dark: true }].map((p) => (
        <section key={p.title} aria-label={p.title} className="flex min-w-0 flex-col rounded-xl p-4 shadow-[inset_0_0_0_1px_var(--border)] lg:p-6" style={{ background: p.page, color: p.words }}>
          <p className="text-xs">{p.title}</p>
          <div className="relative isolate grid min-w-0 flex-1 place-items-center">{children(p)}</div>
        </section>
      ))}
    </div>
  );
}

/** `photo` is what an overlay lies on. */
export function Stage({ set, g, photo, onChange }: { set: Settings; g: Gradient; photo: string; onChange: (patch: Partial<Gradient>) => void }) {
  const image = imagesOf(g).now, words = set.words || 'Your words';
  if (set.use === 'text') {
    return (
      <Pages>
        {() => (
          <p className="max-w-full text-center text-4xl leading-tight font-bold tracking-tight wrap-anywhere sm:text-5xl lg:text-6xl">
            <span data-gradient style={{ backgroundImage: image, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{words}</span>
          </p>
        )}
      </Pages>
    );
  }
  if (set.use === 'border') {
    return (
      <Pages>
        {({ page, dark }) => {
          const { box, ring } = borderStyle(image, set, page);
          return (
            <>
              {/* Something behind it, or nobody sees that it lets things through. */}
              {ring && <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-lg" style={{ background: `radial-gradient(${dark ? '#52525B' : '#D4D4D8'} 1.5px, transparent 2px) 0 0 / 14px 14px` }} />}
              <div data-gradient className="relative flex w-full max-w-80 flex-col gap-1.5 p-5 lg:p-6" style={box}>
                {ring && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit]" style={ring} />}
                <p className="text-lg font-semibold tracking-tight wrap-anywhere">{words}</p>
                <p className="text-sm" style={{ color: dark ? '#D4D4D8' : '#52525B' }}>A card, a button or a field.</p>
              </div>
            </>
          );
        }}
      </Pages>
    );
  }
  return <Picture set={set} g={g} photo={photo} onChange={onChange} />;
}

/** Contrast with the page that words of this gradient stand on. */
export const onPages = (g: Gradient) => ({ light: worst(g, PAGE.light, PAGE.light), dark: worst(g, PAGE.dark, PAGE.dark) });
