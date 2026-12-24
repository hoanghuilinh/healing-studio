// The frame of the pages under /tools/qr-code: the words, the links between them and their pictures. What makes a code on them comes from
// each route, so that a page loads no maker but its own.
import type { ReactNode } from 'react';
import { Flyer } from '@/components/qr-check';
import { Rescued } from '@/components/qr-damaged';
import { CONTACT, KINDS, labelOf } from '@/components/qr-kinds';
import { Lasting } from '@/components/qr-lasting';
import { Print, Qr, flat, plain } from '@/components/qr-parts';
import { Spoiled } from '@/components/qr-repair';
import { Scene } from '@/components/qr-scan';
import { Measured } from '@/components/qr-size';
import { Drawn, STYLE_PARTS } from '@/components/qr-styles';
import { Redrawn } from '@/components/qr-vector';
import { TemplatePage } from '@/components/template-page';
import type { PageCopy } from '@/data/page-copy';
import { CHECKER, DAMAGED, QR_PAGES, REPAIR, SCANNER, SIZE, VECTOR, qrPageBySlug } from '@/data/qr-pages';
import { SAMPLE_PASSWORD, STARTS } from '@/data/qr-starts';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { listOf } from '@/tools/qr-code/list';
import { LOOKS } from '@/tools/qr-code/looks';
import type { Card, Settings } from '@/tools/qr-code/settings';

const TOOL = '/tools/qr-code';
const ogOf = (p: PageCopy) => `/og/qr-code-${p.slug}.jpg`;
export const qrMetadata = (p: PageCopy) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

/* ---------- pictures ---------- */

const On = ({ ground, children }: { ground: string; children: ReactNode }) => <span className="relative block size-full overflow-clip" style={{ background: ground }}><span className="absolute inset-0 flex items-center justify-center gap-[3%]">{children}</span></span>;
const Lone = ({ slug, ground, password, card }: { slug: string; ground: string; password?: string; card?: Partial<Card> }) => <On ground={ground}><Print set={{ ...flat(STARTS[slug]), card: { ...STARTS[slug].card!, ...card } }} password={password} name={`thumb-${slug}`} className="h-[86%] shadow-lg" /></On>;
const SHORT = { words: { link: 'https://example.com' } };
/** For the links between the pages. */
const THUMBS: Record<string, () => ReactNode> = {
  'wifi-qr-code': () => <Lone slug="wifi-qr-code" ground="#E4E0FF" password={SAMPLE_PASSWORD} />,
  'qr-code-with-logo': () => <On ground="#FFE3EE"><Qr set={flat({ ...STARTS['qr-code-with-logo'], ink: '#7A0C3C' })} name="thumb-logo" className="aspect-square h-[82%] overflow-clip rounded-[3%] shadow-lg" /></On>,
  'vcard-qr-code': () => (
    <On ground="#DCE7F5">
      <span className="@container block aspect-[85/55] h-[74%] overflow-clip rounded-[1.5%] bg-white text-[#17141F] shadow-lg">
        <span className="flex size-full items-center justify-between pr-[4cqw] pl-[7cqw]">
          <span className="flex flex-col whitespace-nowrap"><span className="text-[8cqw] font-semibold tracking-tight">Mai Tran</span><span className="text-[4cqw] opacity-60">Architect</span></span>
          <Qr set={flat({ ...CONTACT, margin: 2 })} name="thumb-contact" className="aspect-square h-[78%] flex-none" />
        </span>
      </span>
    </On>
  ),
  'whatsapp-qr-code': () => <Lone slug="whatsapp-qr-code" ground="#DDEFDD" />,
  'menu-qr-code': () => <Lone slug="menu-qr-code" ground="#F6E6CF" />,
  'google-review-qr-code': () => <Lone slug="google-review-qr-code" ground="#DDE4FF" card={{ size: 'square', text: '' }} />,
  'event-qr-code': () => <Lone slug="event-qr-code" ground="#FFE2D3" />,
  'bulk-qr-code-generator': () => <On ground="#ECE8FF">{listOf(KINDS[0].list).entries.slice(0, 3).map((e, i) => <Print key={e.name} set={labelOf(e)} name={`thumb-many-${i}`} className="h-[62%] shadow-md" />)}</On>,
  'custom-qr-code': () => (
    <On ground="#F0E7FF">
      {([['Liquid', { ink: '#1D3FD8' }], ['Tiles', { ink: '#3B0F70', second: '#B5179E' }], ['Diamonds', { ink: '#14532D' }]] as [string, Partial<Settings>][]).map(([name, set]) => <Qr key={name} set={{ ...plain({ ...SHORT, ...set }), ...LOOKS.find((l) => l.name === name)!.set }} name={`thumb-look-${name}`} className="aspect-square w-[29%] overflow-clip rounded-[4%] shadow-md" />)}
    </On>
  ),
  'colored-qr-code': () => (
    <span className="grid size-full grid-cols-3 grid-rows-[100%]">
      {[{ ink: '#17141F', ground: '#FACC15' }, { ink: '#6D0B3A', ground: '#FBCFE8' }, { ink: '#0B2A5B', ground: '#8ED3FF' }].map((set) => <span key={set.ink} className="grid min-w-0 place-items-center" style={{ background: set.ground }}><Qr set={plain({ ...SHORT, ...set, margin: 2 })} name={`thumb-colour-${set.ink.slice(1)}`} className="aspect-square w-[88%]" /></span>)}
    </span>
  ),
  'transparent-qr-code': () => <On ground="url(/tools/sample-landscape.svg) center / cover"><Qr set={plain({ ...SHORT, veil: 0.6, margin: 2 })} name="thumb-clear" className="aspect-square h-[80%]" /></On>,
  'qr-code-no-expiration': () => <Lasting />,
  'qr-code-scanner': () => <Scene />,
  'qr-code-size': () => <On ground="#FFF0C2"><Measured className="h-[88%]" /></On>,
  'qr-code-checker': () => <Flyer />,
  'qr-code-to-vector': () => <On ground="#DCE3FF"><Redrawn /></On>,
  'damaged-qr-code': () => <On ground="#E5D9C8"><Rescued /></On>,
  'qr-code-error-correction': () => <On ground="#FFE0CC"><Spoiled className="h-[84%]" /></On>,
  'svg-qr-code': () => <On ground="linear-gradient(#C9D8F2 1px, transparent 0) 0 0 / 100% 8%, linear-gradient(90deg, #C9D8F2 1px, transparent 0) 0 0 / 4.5% 100% #EEF3FC"><Drawn className="h-[84%]" /></On>,
};

/** One row of them: those about the look of a code, those about what a finished code has to stand, and those for what is in it. Each leads to the next ones of its own row, and to one of the others. */
const LOOK = QR_PAGES.filter((p) => p.slug in STYLE_PARTS || p.slug === 'qr-code-with-logo'), DONE = [qrPageBySlug('qr-code-no-expiration')!, SCANNER, DAMAGED, SIZE, CHECKER, VECTOR, REPAIR], KIND = QR_PAGES.filter((p) => !LOOK.includes(p) && !DONE.includes(p));
const after = (list: PageCopy[], p: PageCopy, many: number) => Array.from({ length: many }, (_, i) => list[(list.indexOf(p) + 1 + i) % list.length]);
function others(p: PageCopy) {
  const own = [LOOK, DONE, KIND].find((list) => list.includes(p))!, at = own.indexOf(p), look = LOOK[at % LOOK.length], done = DONE[DONE.length - 1 - (at % DONE.length)];
  return own === LOOK ? [...after(LOOK, p, 3), done] : own === DONE ? [...after(DONE, p, 3), look] : [...after(KIND, p, 2), look, done];
}

/** `open`: the way into the tool, or what the page is there for. `media`: what does it right there. */
export function QrFrame({ page: p, open, use = 'Go on in the full tool', how = 'How to make it', media, children }: { page: PageCopy; open: (className: string, words: string) => ReactNode; use?: string; how?: string; media: ReactNode; children: ReactNode }) {
  return (
    <TemplatePage
      tool={{ name: 'QR codes', href: TOOL }} words={{ use, more: 'More QR codes', how }} open={open}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq}
      media={media} tall
      others={others(p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <span aria-hidden="true" data-thumb={o.slug} className="block size-full">{THUMBS[o.slug]()}</span> }))}
    >
      {children}
    </TemplatePage>
  );
}
