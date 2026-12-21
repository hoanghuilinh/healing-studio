// Gallery and Palettes pages, the Saved drawer and the What's new list.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CHANGELOG } from '@/data/changelog';
import { GALLERY, type GalleryItem } from '@/data/gallery';
import { PALETTES, type Palette } from '@/data/palettes';
import { FAMILIES, styleById, type Family } from '@/data/styles';
import { wantsLightText } from '@/engine/color';
import { Renderer, renderThumb } from '@/engine/renderer';
import type { Design, SavedItem } from '@/state/design';
import { Icon } from './icon';
import { btn, chip, focusRing, iconBtn } from '@/lib/ui';

function Page({ title, lead, side, children }: { title: string; lead: string; side?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{lead}</p>
        </div>
        {side}
      </div>
      {children}
    </div>
  );
}

/* ---------- Gallery ---------- */

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The card's design, moving, drawn only while the card is pointed at or focused.
 * One at a time, so phones never hold more than one extra WebGL context.
 */
function LivePreview({ design }: { design: Design }) {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = hostRef.current!;
    // A fresh canvas per mount: dispose() loses the context for good.
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 block size-full';
    host.appendChild(canvas);
    let r: Renderer | null = null;
    try { r = new Renderer(canvas); } catch { canvas.remove(); return; }
    const w = host.clientWidth, h = host.clientHeight;
    let raf = 0, t = 0, last = performance.now();
    const rate = 0.2 + design.speed * 2.3;
    const tick = (now: number) => {
      t += ((now - last) / 1000) * rate;
      last = now;
      r!.render({ ...design, motion: true }, w, h, t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      r?.dispose();
      canvas.remove();
    };
  }, [design]);
  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />;
}

function GalleryCard({ item, design, thumb, live, onLive, onOpen, onCopyCss }: {
  item: GalleryItem;
  design: Design;
  thumb?: string;
  live: boolean;
  onLive: (on: boolean) => void;
  onOpen: () => void;
  onCopyCss: () => void;
}) {
  const st = styleById(item.style);
  return (
    <article
      className="g-card group flex flex-col gap-2"
      onPointerEnter={(e) => e.pointerType === 'mouse' && onLive(true)}
      onPointerLeave={() => onLive(false)}
      onFocus={() => onLive(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && onLive(false)}
    >
      <div className="relative aspect-[56/38] overflow-hidden rounded-2xl bg-muted shadow-[0_0_0_1px_var(--border)]">
        {thumb && <img src={thumb} alt={`${item.name}, ${st.name} style`} className="block size-full object-cover" />}
        {live && !reducedMotion() && <LivePreview design={design} />}
        {/* Always shown on touch screens, where there is no pointing. */}
        <div className="absolute inset-x-3 bottom-3 flex justify-end gap-2 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:opacity-100">
          <button className={`inline-flex h-8 items-center rounded-full bg-white/95 px-3 text-xs font-semibold text-neutral-950 shadow ${focusRing}`} onClick={onCopyCss} aria-label={`Copy CSS of ${item.name}`}>
            <Icon name="code" size={14} /><span className="ml-1.5">Copy CSS</span>
          </button>
          <button className={`inline-flex h-8 items-center rounded-full bg-neutral-950/85 px-3 text-xs font-semibold text-white shadow ${focusRing}`} onClick={onOpen} aria-label={`Open ${item.name} in Studio`}>
            Open in Studio
          </button>
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-2 px-1">
        <h3 className="truncate text-sm font-semibold">{item.name}</h3>
        <span className="flex-none text-xs text-muted-foreground">{st.name}</span>
      </div>
    </article>
  );
}

export function GalleryView({ toDesign, onOpen, onCopyCss }: {
  toDesign: (item: GalleryItem) => Design;
  onOpen: (item: GalleryItem) => void;
  onCopyCss: (item: GalleryItem) => void;
}) {
  const [family, setFamily] = useState<Family | 'all'>('all');
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [live, setLive] = useState<string | null>(null);
  // Stable objects, so a moving preview is not restarted on every render.
  const designs = useMemo(() => Object.fromEntries(GALLERY.map((g) => [g.id, toDesign(g)])), [toDesign]);

  // Draw thumbnails a few at a time so the page stays responsive.
  useEffect(() => {
    let cancelled = false;
    let i = 0;
    const next: Record<string, string> = {};
    const step = () => {
      if (cancelled) return;
      for (let k = 0; k < 4 && i < GALLERY.length; k++, i++) {
        const it = GALLERY[i];
        try { next[it.id] = renderThumb(toDesign(it), 560, 380); } catch { /* no WebGL */ }
      }
      setThumbs({ ...next });
      if (i < GALLERY.length) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    return () => { cancelled = true; };
  }, [toDesign]);

  const items = GALLERY.filter((g) => family === 'all' || styleById(g.style).family === family);

  return (
    <Page
      title="Gallery"
      lead={`${GALLERY.length} starting points. Open one and every colour, ring and slider stays editable.`}
      side={
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter gallery">
          {[{ id: 'all' as const, label: 'All' }, ...FAMILIES].map((f) => (
            <button key={f.id} aria-pressed={family === f.id} className={chip(family === f.id)} onClick={() => setFamily(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
        {items.map((it) => (
          <GalleryCard
            key={it.id}
            item={it}
            design={designs[it.id]}
            thumb={thumbs[it.id]}
            live={live === it.id}
            onLive={(on) => setLive((cur) => (on ? it.id : cur === it.id ? null : cur))}
            onOpen={() => onOpen(it)}
            onCopyCss={() => onCopyCss(it)}
          />
        ))}
      </div>
    </Page>
  );
}

/* ---------- Palettes ---------- */

export function PaletteView({ current, onUse, onCopy }: { current: string; onUse: (p: Palette) => void; onCopy: (text: string, msg: string) => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (hex: string) => {
    onCopy(hex, `${hex} copied`);
    setCopied(hex);
    setTimeout(() => setCopied((c) => (c === hex ? null : c)), 1200);
  };

  return (
    <Page title="Palettes" lead="Click a colour to copy its hex code. Use a palette to send it to the Studio.">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-5">
        {PALETTES.map((p) => {
          const on = current === p.name;
          return (
            <div className={`flex flex-col gap-3 rounded-2xl border bg-card p-4 ${on ? 'border-foreground' : 'border-border'}`} key={p.id}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{p.name}</h3>
                <div className="flex items-center gap-1">
                  <button
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground ${focusRing}`}
                    onClick={() => onCopy(p.colours.map((c) => c.hex).join(', '), 'All hex codes copied')}
                  >
                    <Icon name="copy" size={14} /> Copy all
                  </button>
                  <button className={`${btn} h-8 text-xs`} onClick={() => onUse(p)}>
                    {on ? <><Icon name="check" size={14} /> In use</> : 'Use in Studio'}
                  </button>
                </div>
              </div>
              <div className="flex h-28 overflow-hidden rounded-xl">
                {p.colours.map((c) => {
                  const light = wantsLightText(c.hex);
                  return (
                    <button
                      key={c.hex}
                      className={`flex flex-1 items-end p-1.5 ${focusRing} focus-visible:-outline-offset-4`}
                      style={{ background: c.hex }}
                      onClick={() => copy(c.hex)}
                      aria-label={`Copy ${c.name} ${c.hex}`}
                    >
                      {/* Words sit on a frosted chip so they read on any colour. */}
                      <span className={`flex min-w-0 flex-col rounded-md px-1.5 py-1 text-left text-[11px] leading-tight backdrop-blur ${light ? 'bg-black/45 text-white' : 'bg-white/70 text-neutral-950'}`}>
                        <span className="truncate font-medium">{c.name}</span>
                        <span className="font-mono">{copied === c.hex ? 'Copied' : c.hex}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Page>
  );
}

/* ---------- Saved (shown in a drawer) ---------- */

export function SavedList({ items, onOpen, onDelete }: { items: SavedItem[]; onOpen: (item: SavedItem) => void; onDelete: (id: string) => void }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
        <span className="text-muted-foreground"><Icon name="bookmark" size={40} /></span>
        <p className="font-semibold">Nothing saved yet</p>
        <p className="text-sm text-muted-foreground">Press Save in the Studio and your gradients will wait for you here.</p>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-4">
      {items.map((it) => (
        <li className="flex flex-col gap-2" key={it.id}>
          <button className={`block aspect-[8/5] overflow-hidden rounded-xl bg-muted shadow-[0_0_0_1px_var(--border)] ${focusRing}`} onClick={() => onOpen(it)} aria-label={`Open ${it.name}`}>
            {it.thumb && <img src={it.thumb} alt="" className="block size-full object-cover" />}
          </button>
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold">{it.name}</span>
              <span className="text-xs text-muted-foreground">{styleById(it.design.style).name} · {new Date(it.savedAt).toLocaleDateString()}</span>
            </div>
            <button className={iconBtn} onClick={() => onDelete(it.id)} aria-label={`Delete ${it.name}`}>
              <Icon name="trash" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- What's new (shown in a popover) ---------- */

export const LATEST_VERSION = CHANGELOG[0].version;

const TAG = {
  new: { label: 'New', cls: 'bg-primary text-neutral-950' },
  improved: { label: 'Improved', cls: 'bg-muted text-foreground' },
  removed: { label: 'Removed', cls: 'border border-border text-foreground' },
} as const;

export function NewsList() {
  return (
    <div className="flex flex-col gap-5">
      {CHANGELOG.map((r) => (
        <article key={r.version} className="flex flex-col gap-2">
          <header className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground">{r.version}</span>
            <time dateTime={r.date}>{new Date(`${r.date}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</time>
          </header>
          <h3 className="text-sm font-semibold">{r.title}</h3>
          <ul className="flex flex-col gap-1.5">
            {r.items.map((it, i) => (
              <li key={i} className="flex items-start gap-2 text-[13px] leading-snug">
                <span className={`mt-px flex-none rounded-full px-1.5 py-px text-[11px] font-semibold ${TAG[it.tag].cls}`}>{TAG[it.tag].label}</span>
                <span>{it.text}</span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
