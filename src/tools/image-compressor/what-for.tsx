'use client';

// On the page about JPG and PNG: what the PNG is for says how it is made, and for one of the answers another tool is the right one. What is picked goes along.
import { createContext, use, useId, useState, type ReactNode } from 'react';
import { Bring } from '@/components/bring';
import { Sides } from '@/components/sides';
import { chip } from '@/lib/ui';

const Bell = ({ alt = '' }: { alt?: string }) => <img src="/compress/bell.jpg" width={1080} height={720} fetchPriority="high" decoding="async" alt={alt} className="size-full object-cover" />;
const Near = ({ of, alt = '' }: { of: string; alt?: string }) => <img src={`/compress/petal-${of}.webp`} width={240} height={160} decoding="async" alt={alt} className="size-full object-cover" />;
/** A logo on a page that is not white. */
const Page = ({ boxed, alt = '' }: { boxed?: boolean; alt?: string }) => <span className="grid size-full place-items-center bg-[#F2C894]"><span className={`grid aspect-[2/1] w-[84%] place-items-center ${boxed ? 'bg-white' : ''}`}><img src="/cut/logo.webp" width={1024} height={521} decoding="async" alt={alt} className="h-auto w-[94%]" /></span></span>;

const PNG = { to: '/tools/image-compressor', drop: 'Drop them to get PNG files' };
const FOR = [
  {
    id: 'send', name: 'To send or upload', way: { ...PNG, query: '?template=jpg-to-png' }, says: ['bell.jpg, 85 KB', 'bell.png, 273 KB'], left: <Bell alt="A blue bell on a bicycle, as a JPG" />, right: <Bell />,
    good: 'It looks the same, with as few colors as that takes. A photo is still about three times as large then. Elsewhere it is six to eight times.', by: 'Photo of 1,080 × 720 pixels: Joanna M, CC0.',
  },
  {
    id: 'edit', name: 'To go on editing', way: { ...PNG, query: '?template=jpg-to-png&how=exact' }, says: ['Saved as a JPG', 'Saved as a PNG'], left: <Near of="again" alt="The edge of a petal: squares and bars in the soft green behind it" />, right: <Near of="once" />,
    good: 'A small part of a photo, after 24 small changes that were saved each time. A JPG leaves something out anew with every one of them. The PNG has every pixel of your JPG, and from then on nothing gets lost.', by: 'The JPG at a quality of 75. Photo: Monika Murren, CC0.',
  },
  {
    id: 'clear', name: 'Without its background', way: { to: '/tools/transparent-background', query: '?template=remove-white-background', drop: 'Drop it to take out its background', one: true }, says: ['The PNG of a JPG', 'Its background taken out'], left: <Page boxed alt="A logo in a white box on an orange page" />, right: <Page />,
    good: 'No PNG gets see-through by itself: the white box of a JPG stays. A logo, a drawing or a signature that you choose now opens in Transparent background, which takes it out.', by: 'The name on the logo is made up.',
  },
];

const Picked = createContext<{ at: number; pick: (at: number) => void } | null>(null);
/** What is picked, for the whole page. */
export function Purposes({ children }: { children: ReactNode }) {
  const [at, pick] = useState(0);
  return <Picked value={{ at, pick }}>{children}</Picked>;
}
export const PurposeBring = ({ className }: { className: string }) => <Bring {...FOR[use(Picked)!.at].way} className={className} />;

export function WhatFor() {
  const { at, pick } = use(Picked)!, { says: [left, right], good, by, ...now } = FOR[at], id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Sides className="aspect-[3/2]" label="The edge between the JPG and the PNG" says={[left, right]} left={now.left} right={now.right} />
      <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
        <p id={id} className="text-sm font-semibold">What is the PNG for?</p>
        <div className="flex flex-wrap gap-1.5">{FOR.map((f, i) => <button key={f.id} type="button" className={chip(i === at)} aria-pressed={i === at} onClick={() => pick(i)}>{f.name}</button>)}</div>
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">{good}</p>
      <p className="text-xs text-muted-foreground">{by}</p>
    </div>
  );
}
