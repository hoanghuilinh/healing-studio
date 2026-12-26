'use client';

import { useEffect, useRef, useState } from 'react';
import { Instrument_Serif } from 'next/font/google';
import { Renderer, renderToBlob } from '@/engine/renderer';
import { loadProPaint } from '@/engine/pro/load';
import { designFor, isStyleId } from '@/lib/design-for';
import { STYLE_PAGES } from '@/data/style-pages';
import { SCREENSHOT_TEMPLATES } from '@/data/screenshot-templates';
import { SHOWCASE_TEMPLATES, videoImage } from '@/data/showcase-templates';
import { WALLPAPER_PAGES, wallpaperImage } from '@/data/wallpaper-pages';
import { SIZES } from '@/tools/wallpaper/wallpaper';
import { EFFECT_PAGES } from '@/data/effect-pages';
import { PALETTE_PAGES } from '@/data/palette-pages';
import { LOGO_INTRO_PAGES } from '@/data/logo-intro-pages';
import { KIT_PAGES } from '@/data/kit-pages';
import { ICON_PAGES } from '@/data/icon-pages';
import { GRID_PAGES } from '@/data/grid-pages';
import { PATTERN_PAGES } from '@/data/pattern-pages';
import { MOCKUP_TEMPLATES } from '@/data/mockup-templates';

const serif = Instrument_Serif({ subsets: ['latin'], weight: '400' });

/** A picture to be drawn, and its size. */
interface Drawn { src: string; width: number; height: number }

declare global {
  interface Window {
    /** Renders a style and palette off-screen; resolves to a base64 WebP. */
    captureImage?: (style: string, palette: string, w: number, h: number, soften?: number) => Promise<string>;
    /** What to draw, from src/data/style-pages.ts. */
    /** Screenshot templates, from src/data/screenshot-templates.ts. */
    /** Mockup scene pages, by slug. */
    captureMockups?: string[];
    capturePatterns?: string[];
    captureIcons?: { icons: string[]; grids: string[]; palettes: string[]; kits: string[] };
    captureEffects?: { slug: string; looks: number }[];
    captureWallpapers?: { slug: string; kind: string; label: string; images: Drawn[] }[];
    /** Templates of the two video tools: slug, and the moment of the example picture. */
    captureVideos?: { showcases: { slug: string; still: number; image: Drawn }[]; intros: { slug: string; still: number; frames: number[]; images: Drawn[] }[] };
    captureTemplates?: { slug: string; sample: 'screenshot' | 'logo'; phone: boolean }[];
    capturePages?: { slug: string; style: string; title: string; heroPalette: string; variants: { key: string; palette: string; soften?: number }[] }[];
  }
}

/**
 * ?style=aurora&palette=electric&title=...&line=... draws a 1200x630 share card:
 * the gradient full-bleed with the title and line over it.
 */
export function Capture() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [card] = useState(() => {
    const q = new URLSearchParams(location.search);
    const style = q.get('style');
    return isStyleId(style) ? { style, palette: q.get('palette') ?? '', title: q.get('title') ?? '', line: q.get('line') ?? '' } : null;
  });

  useEffect(() => {
    window.captureWallpapers = WALLPAPER_PAGES.map((p) => ({ slug: p.slug, kind: p.kind, label: SIZES.find((s) => s.id === p.sizes[0])!.label, images: p.looks.map((_, i) => wallpaperImage(p, i)) }));
    window.captureEffects = EFFECT_PAGES.map((p) => ({ slug: p.slug, looks: p.looks.length }));
    window.captureIcons = { icons: ICON_PAGES.map((p) => p.slug), grids: GRID_PAGES.map((p) => p.slug), palettes: PALETTE_PAGES.map((p) => p.slug), kits: KIT_PAGES.map((p) => p.slug) };
    window.capturePatterns = PATTERN_PAGES.map((p) => p.slug);
    window.captureMockups = MOCKUP_TEMPLATES.map((t) => t.slug);
    window.captureVideos = {
      showcases: SHOWCASE_TEMPLATES.map((t) => ({ slug: t.slug, still: t.still, image: videoImage('showcase', t) })),
      intros: LOGO_INTRO_PAGES.map((t) => ({ slug: t.slug, still: t.still, frames: t.frames, images: [0, 1, 2, 3].map((i) => videoImage('logo-intro', t, i)) })),
    };
    window.captureTemplates = SCREENSHOT_TEMPLATES.map((t) => ({ slug: t.slug, sample: t.sample, phone: t.shot.frame === 'phone' }));
    window.capturePages = STYLE_PAGES.map((p) => ({ slug: p.slug, style: p.style.id, title: p.title, heroPalette: p.heroPalette, variants: p.variants }));
    window.captureImage = async (style, palette, w, h, soften) => {
      if (!isStyleId(style)) throw new Error(`unknown style ${style}`);
      const blob = await renderToBlob({ ...designFor(style, palette), ...(soften ? { finish: { soften } } : {}) }, w, h, 2.5, 'image/webp');
      const buf = new Uint8Array(await blob.arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(bin);
    };
    if (!card) { document.body.dataset.ready = '1'; return; }
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    hostRef.current!.appendChild(canvas);
    const r = new Renderer(canvas);
    // Rang, Melt and Kasane wait for the original drawing code before the picture counts as ready.
    loadProPaint().then(() => {
      r.render({ ...designFor(card.style, card.palette), grain: 0.1 }, 1200, 630, 2.5);
      return document.fonts.ready;
    }).then(() => { document.body.dataset.ready = '1'; });
    return () => { r.dispose(); canvas.remove(); };
  }, [card]);

  if (!card) return <p style={{ padding: 24 }}>Capture helper ready.</p>;
  return (
    <div ref={hostRef} style={{ position: 'fixed', top: 0, left: 0, width: 1200, height: 630, overflow: 'hidden', background: '#000' }}>
      {/* Hide the Next.js dev badge so it does not end up in the pictures. */}
      <style>{'nextjs-portal{display:none!important}'}</style>
      {/* A soft dark wash at the bottom keeps white text readable on any colour. */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.55), rgba(0,0,0,0) 55%)', zIndex: 1 }} />
      <div style={{ position: 'absolute', left: 72, right: 72, bottom: 64, color: '#fff', zIndex: 2, fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div className={serif.className} style={{ fontSize: 88, lineHeight: 1, letterSpacing: '-0.01em' }}>{card.title}</div>
        {card.line && <div style={{ fontSize: 30, marginTop: 20, opacity: 0.95 }}>{card.line}</div>}
      </div>
    </div>
  );
}
