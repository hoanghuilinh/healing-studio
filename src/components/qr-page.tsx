import type { ReactNode } from 'react';
import { CONTACT, KIND_PARTS, KINDS, labelOf } from '@/components/qr-kinds';
import { Print, Qr, flat, plain } from '@/components/qr-parts';
import { Drawn, STYLE_PARTS } from '@/components/qr-styles';
import { TemplatePage } from '@/components/template-page';
import type { PageCopy } from '@/data/page-copy';
import { QR_PAGES } from '@/data/qr-pages';
import { SAMPLE_PASSWORD, STARTS } from '@/data/qr-starts';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { listOf } from '@/tools/qr-code/list';
import { Maker, ToolLink } from '@/tools/qr-code/maker-parts';
import { ClearMaker, CodeMaker, ColourMaker, ListMaker, LogoMaker, ShapeMaker, SvgMaker } from '@/tools/qr-code/makers';
import { LOOKS } from '@/tools/qr-code/looks';
import type { Card, Settings } from '@/tools/qr-code/settings';
import { signOf } from '@/tools/qr-code/signs';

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
  'svg-qr-code': () => <On ground="linear-gradient(#C9D8F2 1px, transparent 0) 0 0 / 100% 8%, linear-gradient(90deg, #C9D8F2 1px, transparent 0) 0 0 / 4.5% 100% #EEF3FC"><Drawn className="h-[84%]" /></On>,
};

/** For each kind of code the sizes that suit it best. The rest come after them. */
const LEADS: Record<string, (Card['size'] | 'none')[]> = {
  'wifi-qr-code': ['a6', 'label', 'a5', 'a4', 'letter', 'none'],
  'vcard-qr-code': ['none', 'a6'],
  'whatsapp-qr-code': ['a6', 'label', 'square', 'a5', 'a4', 'letter', 'none'],
  'menu-qr-code': ['a6', 'label', 'square', 'a5', 'a4', 'letter', 'none'],
  'google-review-qr-code': ['a6', 'square', 'label', 'a5', 'a4', 'letter', 'none'],
  'event-qr-code': ['a6', 'square', 'a5', 'a4', 'letter', 'none'],
};
/** Messages to begin with. The first is the one on the page. */
const HELLOS = [
  { id: 'Hello, I would like to book a table for ', label: 'Book a table' }, { id: 'Hello, I would like to order ', label: 'Order' }, { id: 'Hello, is this still available?', label: 'Still available?' }, { id: 'Hello, I have a question about ', label: 'Ask something' },
];
/** Which link of Google it is, as far as it can be told: only one kind opens the review itself. */
const REVIEWS: [string, string][] = [
  ['g\\.page/r/[\\w-]+/review|local/writereview\\?', ''],
  ['maps\\.app\\.goo\\.gl|goo\\.gl/maps|google\\.[a-z.]+/maps|maps\\.google|g\\.page|share\\.google', 'This link opens your place, and people have to look for the button there. The one from Ask for reviews in your Business Profile opens the review itself.'],
  ['.', 'This does not look like the review link of a Business Profile. The code opens it all the same.'],
];
/** Those with a maker of their own. */
const MAKERS: Record<string, () => ReactNode> = {
  'qr-code-with-logo': () => <LogoMaker />, 'bulk-qr-code-generator': () => <ListMaker />, 'custom-qr-code': () => <ShapeMaker />, 'colored-qr-code': () => <ColourMaker />, 'transparent-qr-code': () => <ClearMaker />, 'svg-qr-code': () => <SvgMaker />,
};
/** The sign in the middle comes along with the page: the other maker has no more than that one. */
const makerOf = (slug: string) => (MAKERS[slug] ? MAKERS[slug]() : <CodeMaker lead={LEADS[slug]} sign={signOf(STARTS[slug].sign)} hellos={slug === 'whatsapp-qr-code' ? HELLOS : undefined} hints={slug === 'google-review-qr-code' ? REVIEWS : undefined} />);

/** One row of them. The pages about the look of a code lead to each other, the others to three of their own and one of these. */
const LOOK = QR_PAGES.filter((p) => p.slug in STYLE_PARTS || p.slug === 'qr-code-with-logo'), KIND = QR_PAGES.filter((p) => !LOOK.includes(p));
const after = (list: PageCopy[], p: PageCopy, many: number) => Array.from({ length: many }, (_, i) => list[(list.indexOf(p) + 1 + i) % list.length]);
const others = (p: PageCopy) => (LOOK.includes(p) ? after(LOOK, p, 4) : [...after(KIND, p, 3), LOOK[KIND.indexOf(p) % LOOK.length]]);

export function QrPageView({ page: p }: { page: PageCopy }) {
  const Parts = KIND_PARTS[p.slug] ?? STYLE_PARTS[p.slug];
  return (
    <Maker start={STARTS[p.slug]} password={p.slug === 'wifi-qr-code' ? SAMPLE_PASSWORD : undefined}>
      <TemplatePage
        tool={{ name: 'QR codes', href: TOOL }} words={{ use: 'Go on in the full tool', more: 'More QR codes', how: 'How to make it' }}
        open={(className, words) => <ToolLink className={className}>{words}</ToolLink>}
        slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq}
        media={makerOf(p.slug)} tall
        others={others(p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <span aria-hidden="true" data-thumb={o.slug} className="block size-full">{THUMBS[o.slug]()}</span> }))}
      >
        <Parts />
      </TemplatePage>
    </Maker>
  );
}
