'use client';

// On the page about PNG and JPG: a JPG has no see-through pixels, so a color goes behind the picture. Here it is tried on one, and what is picked goes along into the tool.
import { createContext, use, useState, type ReactNode } from 'react';
import { Hex } from '@/components/hex-field';
import { chip } from '@/lib/ui';
import { Bring } from '@/components/bring';
import { Sides } from '@/components/sides';

/** With what each does for a picture, and how many KB the cup takes on it as a JPG. */
const GROUNDS = [
  { hex: '#FFFFFF', name: 'White', kb: 58, good: 'What shops ask for. Anything pale loses its edge on it.' },
  { hex: '#F4F4F5', name: 'Light gray', kb: 53, good: 'Shows a white cup better than white does.' },
  { hex: '#000000', name: 'Black', kb: 53, good: 'Look at the edges: what was cut out of a bright photo often keeps a pale line, and on black it shows.' },
  { hex: '#FFC83C', name: 'Yellow', kb: 60, good: 'The color of your page or your brand: there the picture has no box around it.' },
];

const Picked = createContext<{ hex: string; pick: (hex: string) => void } | null>(null);
/** What is picked, for the whole page. */
export function Grounds({ children }: { children: ReactNode }) {
  const [hex, pick] = useState(GROUNDS[0].hex);
  return <Picked value={{ hex, pick }}>{children}</Picked>;
}
export const GroundBring = ({ className }: { className: string }) => <Bring to="/tools/image-compressor" query={`?template=png-to-jpg&ground=${use(Picked)!.hex.slice(1)}`} drop="Drop them to get JPG files" className={className} />;

const Cup = ({ alt = '' }: { alt?: string }) => <img src="/compress/cup.webp" width={1080} height={720} fetchPriority="high" alt={alt} className="size-full" />;
export function Behind() {
  const { hex, pick } = use(Picked)!, one = GROUNDS.find((g) => g.hex === hex);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Sides
        className="aspect-[3/2]" label="The edge between the PNG and the JPG" says={['PNG, 767 KB', `JPG, ${one ? one.kb : 'about 55'} KB`]}
        left={<span className="block size-full bg-white bg-[conic-gradient(#D9D6E0_25%,transparent_0_50%,#D9D6E0_0_75%,transparent_0)] bg-[length:1.5rem_1.5rem]"><Cup alt="A cup of coffee with a spoon, cut out, with a soft shadow" /></span>}
        right={<span className="block size-full transition-colors duration-200 motion-reduce:transition-none" style={{ background: hex }}><Cup /></span>}
      />
      <div role="group" aria-label="What goes behind it" className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_8.5rem] sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {GROUNDS.map((g) => <button key={g.hex} type="button" className={`inline-flex items-center gap-2 ${chip(hex === g.hex)}`} aria-pressed={hex === g.hex} onClick={() => pick(g.hex)}><i aria-hidden="true" className="size-3.5 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.5)] forced-color-adjust-none" style={{ background: g.hex }} />{g.name}</button>)}
        </div>
        <Hex label="color behind it" hex={hex} onHex={pick} />
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">{one?.good ?? 'A color of your own. The JPG has it to within one step of 255, so it melts into a page that has the same.'}</p>
      <p className="text-xs text-muted-foreground">One picture of 1,320 × 880 pixels, as this tool makes it a JPG. Photo: Matt Hoffman, CC0, cut out.</p>
    </div>
  );
}
