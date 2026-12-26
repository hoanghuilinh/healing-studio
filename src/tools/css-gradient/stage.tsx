'use client';

// The gradient where it is used: a banner, words, a card, a photo with words on it.
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { across, letGo, movable } from '@/lib/movable';
import { samplePair } from '@/lib/ui-tool';
import { PAGE, imagesOf } from './code';
import { CHECKER } from './colours';
import { standing, type Gradient } from './gradient';
import { WORDS, bestWords, borderStyle, textStyle } from './look';
import type { Settings } from './settings';

const RAD = Math.PI / 180;
/** Where a pull sets the direction: straight ways are easy to hit. */
const near = (angle: number) => { const a = Math.round((angle + 360) % 360), way = Math.round(a / 45) * 45; return (Math.abs(a - way) <= 3 ? way : a) % 360; };

/** How far the ring that sets a direction is from the middle: 36 in 100 of the shorter side. */
const FAR = 36;

/** The ring that sets where a gradient goes, or where its centre is. CSS puts it in its place, so it is never a step behind a window that changes. */
function Ring({ g, onChange }: { g: Gradient; onChange: (patch: Partial<Gradient>) => void }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(false);
  const linear = g.shape === 'linear', off = (v: number) => `calc(50% + ${(v * FAR).toFixed(3)}cqmin)`;
  const at = linear ? { left: off(Math.sin(g.angle * RAD)), top: off(-Math.cos(g.angle * RAD)) } : { left: `${g.x}%`, top: `${g.y}%` };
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
    <div ref={layerRef} className="absolute inset-0 [container-type:size]">
      {linear && <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 h-0.5 origin-left -translate-y-1/2 rounded-full bg-white/70 shadow-[0_0_0_0.5px_rgb(0_0_0/0.25)]" style={{ width: `${FAR}cqmin`, rotate: `${g.angle - 90}deg` }} />}
      <button
        type="button" className={`stage-ring is-center before:absolute before:-inset-3 before:content-[''] ${drag ? 'is-drag' : ''}`} style={at}
        {...(linear ? movable('Direction', `${g.angle}°`, g.angle / 3.6) : movable('Center', across(g.x / 100, g.y / 100), g.x, true))}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); }}
        onPointerMove={(e) => { if (!drag) return; if (letGo(e)) setDrag(false); else follow(e); }}
        onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)} onKeyDown={onKeyDown}
      >
        <span className="stage-ring-label">{linear ? `${g.angle}°` : 'Center'}</span>
      </button>
    </div>
  );
}

const PLACE = { x: ['justify-items-start text-left', 'justify-items-center text-center', 'justify-items-end text-right'], y: ['content-start', 'content-center', 'content-end'] };
function Banner({ words, colour, x = 0, y = 2 }: { words: string; colour: string; x?: number; y?: number }) {
  return (
    <div className={`pointer-events-none absolute inset-0 grid gap-1 p-5 lg:gap-2 lg:p-8 [@container_(max-height:5.5rem)]:py-3 [@container_(max-height:3.5rem)]:content-center [@container_(max-height:3.5rem)]:py-0 ${PLACE.x[x]} ${PLACE.y[y]}`} style={{ color: colour }}>
      <p dir="auto" className="max-w-full text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl lg:text-4xl">{words}</p>
      <p className="text-xs sm:text-sm [@container_(max-height:5.5rem)]:hidden">And a line of small words.</p>
    </div>
  );
}

const describe = (g: Gradient) => `${{ linear: 'Linear', radial: 'Radial', conic: 'Conic' }[g.shape]} gradient of ${g.stops.length} colors`;

function Picture({ set, g, photo, onChange }: { set: Settings; g: Gradient; photo: string; onChange: (patch: Partial<Gradient>) => void }) {
  const over = set.use === 'overlay', at = over ? standing(g) : null;
  return (
    <div className="relative min-h-0 flex-1">
      <div className="absolute inset-0 overflow-hidden rounded-2xl [container-type:size] shadow-[0_0_0_1px_var(--border)]" style={{ background: over ? undefined : CHECKER }}>
        {over && <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />}
        <div role="img" aria-label={`${describe(g)}${over ? ' over a photo' : ''}`} data-gradient className="absolute inset-0" style={{ backgroundImage: imagesOf(g).now }} />
        {set.words && <Banner words={set.words} colour={at ? WORDS.white : bestWords(g).colour} x={at?.x} y={at?.y} />}
      </div>
      <Ring key={g.shape} g={g} onChange={onChange} />
    </div>
  );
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
            <span data-gradient dir="auto" style={textStyle(image)}>{words}</span>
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
                <p dir="auto" className="text-lg font-semibold tracking-tight wrap-anywhere">{words}</p>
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
