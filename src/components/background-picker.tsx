'use client';

import { useEffect, useMemo, useState } from 'react';
import { renderThumb } from '@/engine/renderer';
import type { Background } from '@/lib/backgrounds';
import type { PatternBackground } from '@/lib/pattern-backgrounds';
import { useHidden } from '@/state/hidden';
import { useStyleReady } from '@/state/style-ready';
import { lastRead } from '@/lib/reads';
import { patternById, tileUrl, type PatternSettings } from '@/tools/pattern/pattern';
import { chip, focusRing } from '@/lib/ui';
import { Picture } from './picture';

/**
 * The backgrounds a tool can sit its work on: the 34 gradient styles, the person's own gradient if any,
 * and, for tools that make still pictures, patterns.
 * The first pictures load at once: on phones they are the largest thing on screen (LCP).
 */
export function BackgroundPicker({ backgrounds, value, onPick, hasDraft, patterns, hasPattern }: {
  backgrounds: Background[]; value: string; onPick: (id: string) => void; hasDraft: boolean; patterns?: PatternBackground[]; hasPattern?: boolean;
}) {
  const hidden = useHidden(), [tab, setTab] = useState<'gradients' | 'patterns'>(() => (patterns?.some((p) => p.id === value) ? 'patterns' : 'gradients'));
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">Background</h2>
      {patterns && (
        <div className="flex gap-1.5" role="group" aria-label="Kind of background">
          {([['gradients', 'Gradients'], ['patterns', 'Patterns']] as const).map(([id, label]) => (
            <button key={id} className={chip(tab === id)} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
      )}
      {patterns && tab === 'patterns' ? (
        <>
          <ul key={String(hidden)} className="grid grid-cols-2 gap-2.5 sm:max-lg:grid-cols-4 side:grid-cols-3">
            {patterns.map((b) => (
              <li key={b.id}>
                <button className={`flex w-full flex-col gap-1.5 rounded-xl text-left ${focusRing}`} aria-pressed={value === b.id} onClick={() => onPick(b.id)}>
                  <PatternThumb bg={b} on={value === b.id} />
                  <span className="truncate text-xs">{b.name}</span>
                </button>
              </li>
            ))}
          </ul>
          {/* A plain link, as to every tool: they start on a full load. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          {!hasPattern && <p className="text-xs text-muted-foreground">A pattern you make in the <a className="underline underline-offset-2" href="/tools/pattern">Patterns tool</a> shows here too.</p>}
        </>
      ) : (
        <>
      <ul className="grid grid-cols-2 gap-2.5 sm:max-lg:grid-cols-4 side:grid-cols-3">
        {backgrounds.map((b, i) => (
          <li key={b.id}>
            <button className={`flex w-full flex-col gap-1.5 rounded-xl text-left ${focusRing}`} aria-pressed={value === b.id} onClick={() => onPick(b.id)}>
              {b.thumb
                ? <Picture src={b.thumb} width={640} height={360} sizes="(min-width: 1024px) 140px, (min-width: 640px) 25vw, 45vw" loading={i < 4 ? 'eager' : 'lazy'} fetchPriority={i < 2 ? 'high' : 'auto'} className={`aspect-video w-full rounded-lg object-cover ${value === b.id ? 'outline-2 outline-offset-2 outline-foreground' : ''}`} />
                : <DraftThumb key={String(hidden)} bg={b} on={value === b.id} />}
              <span className="truncate text-xs">{b.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {!hasDraft && <p className="text-xs text-muted-foreground">Gradients you make in the <a className="underline underline-offset-2" href="/tools/gradient">gradient tool</a> show here too.</p>}
        </>
      )}
    </div>
  );
}

/** The tiles drawn so far: the list is opened again and again. */
const tiles = new WeakMap<PatternSettings, { backgroundImage: string; backgroundSize: string }>();
function tileOf(pattern: PatternSettings) {
  const known = tiles.get(pattern);
  if (known) return known;
  const { url, w, h } = tileUrl(pattern), style = { backgroundImage: `url("${url}")`, backgroundSize: `${w / 2}px ${h / 2}px` };
  if (lastRead() !== 'noise') tiles.set(pattern, style);
  return style;
}

/** Textures are made dot by dot: each is drawn on its own once the list is there, so that a slow phone opens it at once. */
function PatternThumb({ bg: { pattern }, on }: { bg: PatternBackground; on: boolean }) {
  const [style, setStyle] = useState(() => (tiles.has(pattern) || patternById(pattern.id).kind !== 'texture' ? tileOf(pattern) : null));
  useEffect(() => {
    if (style) return;
    const turn = setTimeout(() => setStyle(tileOf(pattern)));
    return () => clearTimeout(turn);
  }, [pattern, style]);
  return <span aria-hidden="true" style={style ?? { background: pattern.ground }} className={`block aspect-video w-full rounded-lg ${on ? 'outline-2 outline-offset-2 outline-foreground' : ''}`} />;
}

/** The gradient-tool draft has no picture on disk: draw a small one, once its style can be drawn. */
function DraftThumb({ bg, on }: { bg: Background; on: boolean }) {
  const [design] = useState(bg.design);
  const ready = useStyleReady(design.style);
  const src = useMemo(() => { try { return ready ? renderThumb(design, 192, 108) : undefined; } catch { return undefined; } }, [design, ready]);
  return <img src={src} alt="" width={192} height={108} className={`aspect-video w-full rounded-lg object-cover ${on ? 'outline-2 outline-offset-2 outline-foreground' : ''}`} />;
}
