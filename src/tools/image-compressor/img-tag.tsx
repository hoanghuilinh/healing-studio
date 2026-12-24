'use client';

// On the page about pictures for the web: how many pixels a picture should have for its place on a page, and the HTML that goes with it.
import { useState } from 'react';
import { Check, Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { card, Range, Row } from '@/components/maker';
import { btn } from '@/lib/ui';
import { Choose } from './bring';

const SHAPES = [{ id: '3 / 2', label: '3:2' }, { id: '4 / 3', label: '4:3' }, { id: '16 / 9', label: '16:9' }, { id: '1 / 1', label: 'Square' }, { id: '2 / 3', label: 'Upright' }] as const;

export function ImgTag() {
  const [wide, setWide] = useState(700), [shape, setShape] = useState<(typeof SHAPES)[number]['id']>('3 / 2'), [first, setFirst] = useState(false);
  // Two pixels for each that is shown, as most screens have two or three.
  const [w, h] = shape.split(' / ').map(Number), width = wide * 2, height = Math.round((width * h) / w), side = Math.max(width, height);
  const html = (className = '') => `<img\n  src="photo.webp" alt="What there is to see"\n  width="${width}" height="${height}"\n  ${first ? 'fetchpriority="high"' : 'loading="lazy"'}${className && `\n  class="${className}"`}\n>`;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className={card}>
        <Range label="How wide it is shown" value={wide} within={[100, 1600]} step={20} unit=" px" onChange={setWide} />
        <Row label="Its shape"><Chips label="Its shape" value={shape} options={SHAPES} onChange={setShape} /></Row>
        <Check checked={first} onChange={setFirst} title="It is seen first">At the top of the page, without scrolling.</Check>
        <div className="mt-auto flex flex-col items-start gap-3 border-t border-border pt-4">
          <p className="text-sm"><strong className="font-semibold tabular-nums">{width.toLocaleString('en-US')} × {height.toLocaleString('en-US')} pixels</strong> are enough: two for each that is shown. More would be loaded and thrown away.</p>
          <Choose query={`?template=optimize-images-for-web&side=${side}`} className={`${btn} h-auto! min-h-9 max-w-full whitespace-normal! py-1.5`} words={`Choose pictures for ${side.toLocaleString('en-US')} px`} />
        </div>
      </div>
      <Output pieces={[
        { id: 'html', label: 'HTML and CSS', code: `${html()}\n\n<style>\n  img {\n    width: 100%;\n    max-width: ${wide}px;\n    height: auto;\n  }\n</style>`, note: 'The width and the height are those of the file. The browser uses them to keep the right room free, and the CSS says how wide the picture really gets.' },
        { id: 'tailwind', label: 'Tailwind', code: html(`h-auto w-full max-w-[${wide}px]`), note: 'The width and the height are those of the file. The browser uses them to keep the right room free, and the classes say how wide the picture really gets.' },
      ]} />
    </div>
  );
}
