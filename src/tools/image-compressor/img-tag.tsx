'use client';

// On the pages about pictures for a website: how many pixels a picture should have for its place on a page, in one file or in several, and the HTML that goes with it.
import { useState } from 'react';
import { Check, Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { card, Range, Row } from '@/components/maker';
import { kbAt } from '@/data/compressor-measured';
import { btn } from '@/lib/ui';
import { Choose } from '@/components/bring';
import { htmlOf, needOf, pickOf, widthsFor } from './widths';

const SHAPES = [{ id: '3 / 2', label: '3:2' }, { id: '4 / 3', label: '4:3' }, { id: '16 / 9', label: '16:9' }, { id: '1 / 1', label: 'Square' }, { id: '2 / 3', label: 'Upright' }] as const;
type Shape = (typeof SHAPES)[number]['id'];
const n = (v: number) => v.toLocaleString('en-US'), ratioOf = (shape: Shape) => { const [w, h] = shape.split(' / ').map(Number); return h / w; };
const way = `${btn} h-auto! min-h-9 max-w-full whitespace-normal! py-1.5`;

/** What both ask: the shape of the picture, and where on the page it is. */
function Place({ shape, onShape, first, onFirst }: { shape: Shape; onShape: (s: Shape) => void; first: boolean; onFirst: (v: boolean) => void }) {
  return (
    <>
      <Row label="Its shape"><Chips label="Its shape" value={shape} options={SHAPES} onChange={onShape} /></Row>
      <Check checked={first} onChange={onFirst} title="It is seen first">At the top of the page, without scrolling.</Check>
    </>
  );
}

/** One file for everybody. */
export function ImgTag() {
  const [wide, setWide] = useState(700), [shape, setShape] = useState<Shape>('3 / 2'), [first, setFirst] = useState(false);
  // Two pixels for each that is shown, as most screens have two or three.
  const width = wide * 2, height = Math.round(width * ratioOf(shape)), side = Math.max(width, height);
  const html = (className = '') => `<img\n  src="photo.webp" alt="What there is to see"\n  width="${width}" height="${height}"\n  ${first ? 'fetchpriority="high"' : 'loading="lazy"'}${className && `\n  class="${className}"`}\n>`;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className={card}>
        <Range label="How wide it is shown" value={wide} within={[100, 1600]} step={20} unit=" px" onChange={setWide} />
        <Place shape={shape} onShape={setShape} first={first} onFirst={setFirst} />
        <div className="mt-auto flex flex-col items-start gap-3 border-t border-border pt-4">
          <p className="text-sm"><strong className="font-semibold tabular-nums">{n(width)} × {n(height)} pixels</strong> are enough: two for each that is shown. More would be loaded and thrown away.</p>
          <Choose to="/tools/image-compressor" query={`?template=optimize-images-for-web&side=${side}`} className={way} words={`Choose pictures for ${n(side)} px`} />
        </div>
      </div>
      <Output pieces={[
        { id: 'html', label: 'HTML and CSS', code: `${html()}\n\n<style>\n  img {\n    width: 100%;\n    max-width: ${wide}px;\n    height: auto;\n  }\n</style>`, note: 'The width and the height are those of the file. The browser uses them to keep the right room free, and the CSS says how wide the picture really gets.' },
        { id: 'tailwind', label: 'Tailwind', code: html(`h-auto w-full max-w-[${wide}px]`), note: 'The width and the height are those of the file. The browser uses them to keep the right room free, and the classes say how wide the picture really gets.' },
      ]} />
    </div>
  );
}

/** Screens that many people have, from the narrowest on. */
const SCREENS = [{ name: 'Phone', wide: 414, sharp: 2 }, { name: 'Sharper phone', wide: 390, sharp: 3 }, { name: 'Tablet', wide: 820, sharp: 2 }, { name: 'Laptop', wide: 1536, sharp: 1.25 }, { name: 'Sharp laptop', wide: 1470, sharp: 2 }, { name: 'Large screen', wide: 1920, sharp: 1 }];

/** Several files, of which each screen loads one. */
export function SrcSet() {
  const [wide, setWide] = useState(800), [full, setFull] = useState(false), [shape, setShape] = useState<Shape>('3 / 2'), [first, setFirst] = useState(false);
  const shown = full ? 0 : wide, widths = widthsFor(shown), ratio = ratioOf(shape), last = widths[widths.length - 1];
  const html = htmlOf(widths.map((w) => ({ name: `photo-${w}.webp`, width: w, height: Math.round(w * ratio) })), shown, first), css = '<style>\n  img { max-width: 100%; height: auto; }\n</style>';
  /** As many KB as five of ten photos stay under, by their pixels. */
  const kb = (w: number) => Math.round(kbAt(w * Math.sqrt(ratio * 1.5)));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className={card}>
          <Range label="How wide it gets" value={wide} within={[100, 1600]} step={20} words={full ? 'as the window' : `${wide} px`} onChange={(w) => { setWide(w); setFull(false); }} />
          <Check checked={full} onChange={setFull} title="As wide as the window">From edge to edge, on every screen.</Check>
          <Place shape={shape} onShape={setShape} first={first} onFirst={setFirst} />
          <div className="mt-auto flex flex-col items-start gap-3 border-t border-border pt-4">
            <p className="text-sm"><strong className="font-semibold tabular-nums">{widths.length} files</strong>: {widths.slice(0, -1).map(n).join(', ')} and {n(last)} pixels wide.</p>
            <Choose to="/tools/image-compressor" query={`?template=responsive-images&shown=${shown}`} className={way} words="Choose pictures for these widths" />
          </div>
        </div>
        <Output pieces={[
          { id: 'html', label: 'HTML and CSS', code: `${html}\n\n${css}`, note: 'The browser reads how wide the picture gets, counts the pixels of its screen, and loads the narrowest file that has enough. Most sites have the line of CSS already.' },
          { id: 'react', label: 'React', code: html.replace('srcset=', 'srcSet=').replace('fetchpriority=', 'fetchPriority='), note: 'React writes srcSet and fetchPriority with a capital in the middle. The rest is the same.' },
        ]} />
      </div>
      <div className={card}>
        <h3 className="font-semibold tracking-tight">What each screen loads</h3>
        <ul className="flex flex-col gap-3">
          {SCREENS.map((s) => {
            const need = needOf(shown, s.wide, s.sharp), at = pickOf(widths, need);
            return (
              <li key={s.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)_4.5rem]">
                <span><strong className="font-semibold">{s.name}</strong> <span className="text-muted-foreground tabular-nums max-sm:block">needs {n(need)} pixels, takes {n(at)}</span></span>
                <span aria-hidden="true" className="relative h-3 rounded-r-sm bg-foreground/10 max-sm:order-last max-sm:col-span-2"><span className="absolute inset-y-0 left-0 rounded-r-sm bg-foreground/70" style={{ width: `${(kb(at) / kb(last)) * 100}%` }} /></span>
                <span className="text-right font-semibold whitespace-nowrap tabular-nums">{kb(at)} KB</span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">With one file for all of them, each would load {kb(last)} KB. Half of 137 photos take less than what stands here, at “Looks the same”.</p>
      </div>
    </div>
  );
}
