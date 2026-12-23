'use client';

// The maker on the page about codes as SVG: the file itself, to copy or to download, with a size written into it.
import { useMemo, useState } from 'react';
import { Check, Chips } from '@/components/choices';
import { Output, type Piece } from '@/components/code-output';
import { Hex } from '@/components/hex-field';
import { Row, card } from '@/components/maker';
import { svgUrl } from '@/lib/svg-url';
import { LinkField, Preview, ReadyColours, ReadyLooks, columns } from './look-parts';
import { useMaking } from './maker-parts';
import { escaped, svgOf } from './svg';
import { fileOf, useCode } from './use-code';

const SIZES = [{ id: '1024', label: '1,024 px' }, { id: '20mm', label: '20 mm' }, { id: '30mm', label: '30 mm' }, { id: '50mm', label: '50 mm' }, { id: '100mm', label: '100 mm' }, { id: '', label: 'None' }];

/** One tag on each line, those inside another one further in. */
function lines(svg: string, start = ''): string {
  let depth = 0;
  return svg.replace(/></g, '>\n<').split('\n').map((line) => {
    if (line.startsWith('</')) depth--;
    const at = start + '  '.repeat(depth) + line;
    if (/^<[^/][^>]*[^/]>$/.test(line)) depth++;
    return at;
  }).join('\n');
}
/** The same as a component for React: its names for the attributes, and the words as a label. */
function reactOf(svg: string, title: string): string {
  const inside = svg.replace(/^<svg[^>]*>(<title>.*?<\/title>)?/, '').replace(/<\/svg>$/, '').replace(/ (fill|stop|clip)-(\w)(\w*)=/g, (_, a: string, b: string, c: string) => ` ${a}${b.toUpperCase()}${c}=`);
  return `import type { SVGProps } from 'react';\n\nexport const QrCode = (props: SVGProps<SVGSVGElement>) => (\n  <svg viewBox="${/viewBox="([^"]*)"/.exec(svg)![1]}" role="img" aria-label={${JSON.stringify(title)}} {...props}>\n${lines(inside, '    ').replace(/\/>/g, ' />')}\n  </svg>\n);`;
}

export function SvgMaker() {
  const { set, update } = useMaking(), code = useCode(set, '', null, undefined), { said, look, shown, wrong } = code, [size, setSize] = useState('1024');
  const title = `QR code. ${said.says}`, name = `${fileOf(said, false)}.svg`, svg = useMemo(() => svgOf(shown, look, { sign: undefined, title, width: size || undefined }), [shown, look, title, size]);
  const pieces = useMemo<Piece[]>(() => [
    { id: 'svg', label: 'SVG', code: lines(svg), wrap: true, file: name, note: size.endsWith('mm') ? `Opens ${size.replace('mm', ' mm')} wide in programs that go by the size in the file. Measure it once before you print many.` : size ? undefined : 'Without a size it is as large as the place it is in.' },
    { id: 'html', label: 'HTML', code: `<a href="${escaped(said.text)}">\n  <img src="${name}" alt="${escaped(title)}" width="200" height="200">\n</a>`, note: 'A link as well, because nobody can scan the phone in their own hand.' },
    { id: 'react', label: 'React', code: reactOf(svg, title), wrap: true, file: 'qr-code.tsx' },
    { id: 'url', label: 'Data URL', code: svgUrl(svg), wrap: true, note: 'The whole picture in one line, for the src of an img or for url("…") in CSS. There is no file to load.' },
  ], [svg, name, title, size, said.text]);
  const shapes = set.clear ? '2 shapes: the squares and the corner marks' : '3 shapes: the background, the squares and the corner marks';
  return (
    <div className={`@container ${card}`}>
      <div className={columns}>
        <Preview code={code} />
        <div className="flex min-w-0 flex-col gap-3">
          <LinkField />
          <Row label="Size in the file"><Chips label="Size in the file" value={size} options={SIZES} onChange={setSize} /></Row>
          <div className="grid grid-cols-1 gap-2 min-[22rem]:grid-cols-2 @md:grid-cols-1">
            <Row label={set.second ? 'Squares, where they begin' : 'Squares'}><Hex label="color of the squares" hex={set.ink} onHex={(ink) => update({ ink })} /></Row>
            <Row label="Background"><Hex label="background" hex={set.ground} onHex={(ground) => update({ ground, clear: false })} /></Row>
          </div>
          <Check checked={set.clear} onChange={(clear) => update({ clear })} title="No background">For cutting machines, and for paper that has a color.</Check>
        </div>
      </div>
      <ReadyLooks />
      <ReadyColours />
      {wrong ? <p className="rounded-xl bg-muted p-3 text-sm">{wrong}</p> : (
        <>
          <Output pieces={pieces} />
          <p className="text-xs text-muted-foreground">This file has {(new TextEncoder().encode(svg).length / 1000).toFixed(1)} KB, in {shapes}.</p>
        </>
      )}
    </div>
  );
}
