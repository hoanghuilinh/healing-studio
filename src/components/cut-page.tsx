// The pages under /tools/transparent-background/<slug>. The pictures in public/cut were made by the tool itself, and by the two usual ways it is
// compared with; the numbers were measured (docs/nhat-ky.md says how).
import type { ReactNode } from 'react';
import { Bring } from '@/components/bring';
import { Case, Cases, Code, Sample } from '@/components/page-code';
import { Out, Part, ring } from '@/components/page-parts';
import { Sides } from '@/components/sides';
import { TemplatePage } from '@/components/template-page';
import { CUT_PAGES } from '@/data/cut-pages';
import type { PageCopy } from '@/data/page-copy';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { WhiteOrBlack } from '@/tools/transparent-background/white-or-black';

const TOOL = '/tools/transparent-background', file = (name: string) => `/cut/${name}`;
const ogOf = (p: PageCopy) => `/og/transparent-background-${p.slug}.jpg`;
export const cutMetadata = (p: PageCopy) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

/* ---------- pieces ---------- */

/** The logo on the white it came with, and what the tool makes of it: all the same size, with the logo in the same place. */
const CAME = '/tools/sample-on-white.svg', OWN = file('logo.webp'), WHITE = file('logo-white.webp');
const Logo = ({ src, alt = '', now, className = 'w-[84%]' }: { src: string; alt?: string; now?: boolean; className?: string }) => <img src={src} alt={alt} width={1024} height={521} loading={now ? undefined : 'lazy'} decoding="async" className={`absolute inset-0 m-auto h-auto ${className}`} />;
/** The same without the empty room above and below: for a place that is no higher than the logo. */
const Strip = ({ src, className }: { src: string; className: string }) => <img src={src} alt="" width={1024} height={521} loading="lazy" decoding="async" className={`aspect-[3.4] object-cover object-[50%_60%] ${className}`} />;
const Small = ({ children }: { children: ReactNode }) => <p className="mt-3 text-xs text-muted-foreground">{children}</p>;
const Media = ({ children }: { children: ReactNode }) => <div className="w-full max-w-[640px] min-w-0 lg:max-w-none">{children}</div>;
/** What went in or came out, on a color. `near`: only the first letter of a signature, twice as large. `full`: up to the edges. */
const Pic = ({ of, behind, near, full }: { of: string; behind?: string; near?: boolean; full?: boolean }) => <span className="absolute inset-0" style={{ background: behind }}><img src={file(of)} alt="" width={360} height={240} loading="lazy" decoding="async" className={`absolute inset-0 size-full ${full ? 'object-cover' : 'object-contain'} ${near ? 'origin-[22%_52%] scale-225' : ''}`} /></span>;
/** The fine line around a picture, over it. */
const Rim = () => <span className={`pointer-events-none absolute inset-0 rounded-[inherit] ${ring}`} />;

interface Own { drop: string; media: ReactNode; parts: ReactNode; thumb: ReactNode }

/* ---------- white background ---------- */

/** One edge, sixteen times as large. */
const EDGES = [
  { of: 'edge-came.png', on: 'bg-white', title: 'The JPG', text: 'The purple of the logo, the white of the paper, and a row where both are mixed.' },
  { of: 'edge-wand.png', on: 'bg-[#17141F]', title: 'White erased', text: 'What is nearly white is gone. The mixed row stays, and shines on a dark color.' },
  { of: 'edge-here.png', on: 'bg-[#17141F]', title: 'From here', text: 'The white is taken out of the mixed row too. What is left of it is purple, only thinner.' },
];
/** How far a pixel is from the right one, from 0 to 255. */
const OFF = [{ name: 'A magic wand', more: 'takes what is like the corner', value: 34 }, { name: 'White to clear', more: 'every pixel near white', value: 20 }, { name: 'This tool', more: '', value: 7 }];

function WhiteAway() {
  return (
    <>
      <Part title="Why a light rim stays when you erase the white" note="Look closely at the edge of a logo: between the logo and the white is a row of pixels that are a bit of both. That is what makes an edge look smooth.">
        <ul className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-3">
          {EDGES.map((e) => (
            <li key={e.of}>
              <div className={`relative aspect-[3/2] overflow-clip rounded-2xl ${e.on}`}><img src={file(e.of)} alt="" width={24} height={16} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover [image-rendering:pixelated]" /><Rim /></div>
              <h3 className="mt-3 font-semibold tracking-tight">{e.title}</h3>
              <p className="text-sm text-muted-foreground">{e.text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-10">
          <div className="flex flex-col gap-3 text-[0.9375rem] leading-relaxed">
            <h3 className="text-lg font-semibold tracking-tight">Measured on 173 pictures</h3>
            <p>We drew 17 things, from words and badges to a mascot, on white, gray, blue and black, and saved them as sharp and as poor files. As we drew them ourselves, we know what each should look like without its background.</p>
            <p>Then we put the results on black, on white and on pink. The bars say how far a pixel is from the right one, on average, where 255 is the way from black to white.</p>
          </div>
          <figure className="min-w-0 rounded-2xl border border-border bg-card p-4">
            <ul className="flex flex-col gap-4">
              {OFF.map((b) => (
                <li key={b.name} className="text-sm">
                  <p className="flex justify-between gap-x-3"><span><strong className="font-semibold">{b.name}</strong>{b.more && <span className="text-muted-foreground">, {b.more}</span>}</span><span className="font-semibold tabular-nums">{b.value}</span></p>
                  <span aria-hidden="true" className="mt-1.5 block h-3 rounded-r-sm bg-foreground/70" style={{ width: `${(b.value / OFF[0].value) * 100}%` }} />
                </li>
              ))}
            </ul>
            <figcaption className="mt-4 text-xs text-muted-foreground">How far a pixel is from the right one. Less is better.</figcaption>
          </figure>
        </div>
      </Part>
      <Part title="What goes with the white, and what stays" note="All of it is found without a setting. If it guessed wrong, press the part.">
        <Cases>
          <Case bare title="The inside of letters goes" labels={['Before', 'After']} text="In a “b” or an “o” you see what is behind the word, not a white filling." wrong={<Pic of="book.jpg" />} right={<Pic of="book.webp" behind="#F2C894" />} />
          <Case bare title="A white shape on a badge stays" labels={['Before', 'After']} text="A star, a letter or an arrow on a full badge is a part of the logo, even when it is as white as the background." wrong={<Pic of="star.jpg" />} right={<Pic of="star.webp" behind="#BFE0D2" />} />
          <Case bare title="A soft shadow stays soft" labels={['Before', 'After']} text="It becomes a real shadow that you can see through, and darkens whatever is below. One press takes it away." wrong={<Pic of="button.jpg" />} right={<Pic of="button.webp" behind="#E9B7C0" />} />
          <Case bare title="Uneven paper goes too" labels={['Before', 'After']} text="A scan or a photo gets darker toward a corner. The tool follows the paper there, and does not take the pale lines of the drawing with it." wrong={<Pic full of="scan.jpg" />} right={<Pic full of="scan.webp" behind="#C9D8EE" />} />
        </Cases>
      </Part>
      <Part title="Before you start: is there a better file?" note="Somebody drew the logo once, and that file has no background and is sharp at any size. Often it only takes a message.">
        <Code label="A message that asks for the original" of="Message" wrap="words">{'Hi! Could you send me the logo as an SVG file? A PDF, AI or EPS from the person who designed it is fine too. If there is a version in one color, or in white for dark backgrounds, I would love to have that as well. Thank you!'}</Code>
        <Small>With an SVG you can go straight on: every tool here takes it. This page is for when the answer is “sorry, that is all we have”.</Small>
      </Part>
    </>
  );
}

/* ---------- white logo ---------- */

function Places() {
  const place = 'relative aspect-[4/3] overflow-clip rounded-2xl';
  return (
    <ul className="grid grid-cols-1 gap-x-4 gap-y-6 min-[28rem]:grid-cols-2 lg:grid-cols-4">
      <li>
        <div aria-hidden="true" className={`${place} @container bg-[#F4F1EC]`}>
          <div className="flex h-[19cqw] items-center bg-[#16213E]"><Strip src={WHITE} className="w-[44cqw] flex-none" /></div>
          <div className="grid grid-cols-3 gap-[3cqw] p-[5cqw]">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="aspect-[4/3] rounded-[2cqw] bg-[#D9D2C7]" />)}</div>
          <svg viewBox="0 0 400 300" className="absolute inset-0 size-full"><text x="380" y="43.6" textAnchor="end" fontSize="16" fill="#fff">Paper<tspan dx="14">Cards</tspan><tspan dx="14">Journal</tspan></text></svg>
          <Rim />
        </div>
        <h3 className="mt-3 font-semibold tracking-tight">A dark header or footer</h3>
        <p className="text-sm text-muted-foreground">There, dark blue letters are gone.</p>
      </li>
      <li>
        <div aria-hidden="true" className={place}><img src="/tools/sample-landscape.svg" alt="" width={1600} height={1000} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" /><span className="absolute inset-0 bg-[#17141F]/35" /><Logo src={WHITE} className="w-[74%]" /><Rim /></div>
        <h3 className="mt-3 font-semibold tracking-tight">A photo</h3>
        <p className="text-sm text-muted-foreground">One color stays calm where the picture has many.</p>
      </li>
      <li>
        <div aria-hidden="true" className={`${place} @container bg-[#17141F]`}>
          <img src="/tools/sample-landscape.svg" alt="" width={1600} height={1000} loading="lazy" decoding="async" className="absolute inset-x-0 top-0 h-[84%] w-full object-cover object-[80%_50%]" />
          <Strip src={WHITE} className="absolute top-[4cqw] right-[4cqw] w-[30cqw] opacity-80" />
          <span className="absolute inset-x-[5cqw] bottom-[5.5cqw] h-[1.2cqw] rounded-full bg-white/35"><span className="block h-full w-2/5 rounded-full bg-white" /></span>
          <Rim />
        </div>
        <h3 className="mt-3 font-semibold tracking-tight">The corner of a video</h3>
        <p className="text-sm text-muted-foreground">At 80% it is seen, and does not get in the way.</p>
      </li>
      <li>
        <div aria-hidden="true" className={`${place} bg-[#EFE7DA]`}>
          <svg viewBox="0 0 200 150" className="absolute inset-0 size-full"><path d="M78 46C78 12 122 12 122 46" fill="none" stroke="#1F6F5C" strokeWidth="5" /><path d="M58 44H142L148 138H52Z" fill="#1F6F5C" /></svg>
          <Logo src={WHITE} className="top-[18%] w-[40%]" />
          <Rim />
        </div>
        <h3 className="mt-3 font-semibold tracking-tight">A shirt or a bag</h3>
        <p className="text-sm text-muted-foreground">Printing one color costs less than printing four.</p>
      </li>
    </ul>
  );
}

function AllWhite() {
  return (
    <>
      <Part title="Where a white logo belongs"><Places /></Part>
      <Part title="All white, and still a logo" note="Paint everything white, and a logo with something inside becomes a white blob. Not here.">
        <Cases>
          <Case bare title="What was white becomes a hole" labels={['Painted white', 'From here']} text="The moon was white on a colored badge. In one color the badge is white, so the moon has to let the background through." wrong={<Pic of="moon-blob.webp" behind="#16213E" />} right={<Pic of="moon.webp" behind="#16213E" />} />
          <Case bare title="Two colors that touch stay two" labels={['Painted white', 'From here']} text="A light and a dark half would grow together. The lighter one lets some of the background through, as much as it was lighter." wrong={<Pic of="leaf-solid.webp" behind="#16213E" />} right={<Pic of="leaf.webp" behind="#16213E" />} />
        </Cases>
      </Part>
      <Part title="White or black?" note="White is not always the answer. Try the color that the logo is going to stand on."><WhiteOrBlack /></Part>
      <Part title="On a website" note="Get rid of the background first. Then CSS can do the rest, even without a second file.">
        <Cases>
          <Sample
            title="White with a filter" className="h-40 bg-[#16213E]" text="Black first, then turned around. White shapes inside a badge get lost this way: for such a logo take the file from here."
            code={'.logo-white {\n  filter: brightness(0) invert(1);\n}'}
          ><Logo src={OWN} className="w-64 [filter:brightness(0)_invert(1)]" /></Sample>
          <Sample
            title="Any color with a mask" className="h-40 bg-[#F4F1EC]" text="The file only gives the shape. The color is that of the text around it, so it also follows a dark theme."
            code={'<span class="logo" role="img" aria-label="Moonfold"></span>\n\n<style>\n  .logo {\n    display: inline-block;\n    width: 240px;\n    aspect-ratio: 1445 / 388; /* of your file */\n    background: currentColor;\n    -webkit-mask: url("/logo-black.png") center / contain no-repeat;\n    mask: url("/logo-black.png") center / contain no-repeat;\n  }\n</style>'}
          ><span className="absolute inset-0 m-auto aspect-[1024/521] h-auto w-64 bg-[#A3324A]" style={{ mask: `url("${file('logo-black.webp')}") center / contain no-repeat`, WebkitMask: `url("${file('logo-black.webp')}") center / contain no-repeat` }} /></Sample>
        </Cases>
        <div className="mt-4">
          <Code label="Two files: one for light, one for dark" of="Two files">{'<picture>\n  <source srcset="/logo-white.png" media="(prefers-color-scheme: dark)">\n  <img src="/logo-color.png" alt="Moonfold" width="240" height="64">\n</picture>'}</Code>
          <Small>Two files: visitors with a dark theme get the white one, all others the one in color. The ZIP has both.</Small>
        </div>
      </Part>
    </>
  );
}

/* ---------- signature ---------- */

const LETTER = ['Dear Ms. Laurent,', 'thank you for the samples. We would like to order', 'two hundred cards on the cream paper.'];
/** A letter with a signature on its line. Its frame is 4 to 3, and one unit of the drawing is a quarter of a `cqw`. `end`: only its last part is in sight. */
const Letter = ({ end, children }: { end?: boolean; children: ReactNode }) => (
  <span className="@container absolute inset-0 block bg-[#E8E3DA]">
    <span className="absolute inset-x-[6cqw] top-[4cqw] bottom-0 rounded-t-[1cqw] bg-white shadow-[0_1cqw_4cqw_rgb(23_20_31/0.18)]" />
    <svg aria-hidden="true" viewBox="0 0 400 300" className="absolute inset-0 size-full" fontSize="12" fill="#17141F">
      {!end && LETTER.map((line, i) => <text key={line} x="56" y={50 + i * 19.2}>{line}</text>)}
      <text x="56" y="115.6">Kind regards,</text>
      <path d="M56 216.5H344" stroke="#17141F" strokeOpacity="0.5" />
      <text x="200" y="244.6" textAnchor="middle">Amalia Winter, Moonfold Paper Goods</text>
    </svg>
    {children}
  </span>
);
const INK = 'absolute top-[32cqw] left-[27cqw] h-auto w-[46cqw]';
const DOCS: { name: string; steps: ReactNode[]; href: string; from: string }[] = [
  { name: 'Word', from: 'Microsoft', href: 'https://support.microsoft.com/en-us/word/insert-a-signature-in-a-word-document', steps: ['Insert, Pictures, and choose the PNG.', 'Under Layout Options choose “In front of text”, and drag it onto the line.', 'To have it ready next time: select it, then Insert, Quick Parts, Save Selection to Quick Part Gallery.'] },
  { name: 'Google Docs', from: 'Google', href: 'https://support.google.com/docs/answer/97447', steps: ['Insert, Image, Upload from computer.', 'Click it, and choose “In front of text” from the row below it.', 'If that row is missing, the document has no pages: switch them on under File, Page setup.'] },
  { name: 'A PDF on a Mac', from: 'Apple', href: 'https://support.apple.com/guide/preview/fill-out-and-sign-pdf-forms-prvw35725/mac', steps: ['Preview can do it alone: open the PDF, and press Sign in the Markup toolbar.', 'Sign on the trackpad, on an iPhone, or hold the paper up to the camera.'] },
  { name: 'A PDF in Acrobat Reader', from: 'Adobe', href: 'https://helpx.adobe.com/reader/desktop/sign-pdfs.html', steps: ['Open the PDF, and choose Fill & Sign.', 'Press Sign, Add signature, then Image, and choose the PNG.', 'Click where it belongs, and pull it to its size.'] },
];

function Signature() {
  return (
    <>
      <Part title="A photo that works" note="A shadow does no harm, and neither does gray paper. Two things do.">
        <Cases>
          <Case bare title="Go close" labels={['From far away', 'From close up']} text="A signature that is 5 cm (2 inches) wide on paper needs 600 pixels to look as sharp as print. From far away it has a tenth of the photo, from close up most of it." wrong={<Pic near of="far.webp" />} right={<Pic near of="close.webp" />} />
          <Case bare title="Take a pen that covers" labels={['A hard pencil', 'A gel pen']} text="Where a line is as pale as the paper around it, there is little to find. A gel pen or a felt-tip gives an even, dark line." wrong={<Pic of="pencil.webp" />} right={<Pic of="gel.webp" />} />
        </Cases>
      </Part>
      <Part title="Put it into your document">
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {DOCS.map((d) => (
            <li key={d.name} className="rounded-2xl border border-border bg-card p-4">
              <h3 className="font-semibold tracking-tight">{d.name}</h3>
              <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-sm leading-relaxed">{d.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              <p className="mt-2 text-xs text-muted-foreground"><Out href={d.href}>What {d.from} says about it</Out></p>
            </li>
          ))}
        </ul>
      </Part>
      <Part title="What the law makes of it" note="This is what the rules say, and not advice for your case. Whoever gets the paper decides what they accept.">
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <li className="rounded-2xl border border-border bg-card p-4 text-sm leading-relaxed"><h3 className="text-base font-semibold tracking-tight">European Union</h3><p className="mt-1">An electronic signature may not be turned down only because it is electronic, and a simple one can be as little as a name under an email. But only a “qualified” one, made with a certificate, counts as much as ink on paper everywhere in the Union.</p><p className="mt-2 text-xs text-muted-foreground"><Out href="https://ec.europa.eu/digital-building-blocks/sites/spaces/DIGITAL/pages/880312429/eSignature+FAQ">European Commission, eSignature FAQ</Out></p></li>
          <li className="rounded-2xl border border-border bg-card p-4 text-sm leading-relaxed"><h3 className="text-base font-semibold tracking-tight">United States</h3><p className="mt-1">In trade between states and with other countries a signature may not be denied effect only because it is electronic. Wills, adoption, divorce and court papers are among the exceptions.</p><p className="mt-2 text-xs text-muted-foreground"><Out href="https://www.law.cornell.edu/uscode/text/15/7001">15 U.S. Code § 7001</Out> and <Out href="https://www.law.cornell.edu/uscode/text/15/7003">§ 7003</Out></p></li>
          <li className="rounded-2xl border border-border bg-card p-4 text-sm leading-relaxed"><h3 className="text-base font-semibold tracking-tight">When a lot depends on it</h3><p className="mt-1">A picture does not show who put it there, or whether the text was changed later. For a contract that matters, sign with a service that uses certificates: it can prove both.</p></li>
        </ul>
      </Part>
      <Part title="Look after it" note="Whoever has the file can put it under any text.">
        <ul className="flex max-w-3xl list-disc flex-col gap-2 pl-5 text-[0.9375rem] leading-relaxed">
          <li>Keep the PNG where you keep other private things, not in a shared folder and never on a website.</li>
          <li>Send a PDF rather than the Word file. A picture can be taken out of a PDF too, but not by accident.</li>
          <li>Under a public letter or an open page, a typed name does as well.</li>
        </ul>
      </Part>
    </>
  );
}

/* ---------- all of them ---------- */

const PAGES: Record<string, Own> = {
  'remove-white-background': {
    drop: 'Drop it to take out its background',
    media: (
      <Media>
        <Sides
          label="Edge between the logo as it came and without its white" says={['As it came', 'From here']} className="aspect-[4/3]"
          left={<span className="absolute inset-0 bg-[#F2C894]"><Logo now src={CAME} /></span>}
          right={<span className="absolute inset-0 bg-[#F2C894]"><Logo now src={OWN} alt="A logo with a round badge and the name Moonfold, straight on a warm yellow, without a white box around it" /></span>}
        />
      </Media>
    ),
    parts: <WhiteAway />,
    thumb: <span className="absolute inset-0 bg-[#F2C894]"><Logo src={CAME} className="w-[86%] [clip-path:inset(0_50%_0_0)]" /><Logo src={OWN} className="w-[86%] [clip-path:inset(0_0_0_50%)]" /></span>,
  },
  'white-logo': {
    drop: 'Drop it to make it white',
    media: (
      <Media>
        <Sides
          label="Edge between the logo in its colors and in white" says={['In its colors', 'In white']} className="aspect-[4/3]"
          left={<span className="absolute inset-0 bg-[#16213E]"><Logo now src={OWN} /></span>}
          right={<span className="absolute inset-0 bg-[#16213E]"><Logo now src={WHITE} alt="The logo of Moonfold in white on dark blue. The moon in its badge is a hole" /></span>}
        />
      </Media>
    ),
    parts: <AllWhite />,
    thumb: <span className="absolute inset-0 bg-[#16213E]"><Logo src={WHITE} className="w-[86%]" /></span>,
  },
  'transparent-signature': {
    drop: 'Drop the photo of your signature',
    media: (
      <Media>
        <Sides
          label="Edge between the photo and the signature alone" says={['The photo', 'From here']} className="aspect-[4/3]"
          left={<Letter><img src="/tools/sample-signature.webp" alt="" width={1440} height={792} decoding="async" className={INK} /></Letter>}
          right={<Letter><img src={file('signature.webp')} alt="A letter with a signature in blue ink on its line, without the paper it was written on" width={1024} height={563} decoding="async" className={INK} /></Letter>}
        />
      </Media>
    ),
    parts: <Signature />,
    thumb: <span className="absolute inset-x-0 bottom-0 block aspect-[4/3]"><Letter end><img src={file('signature.webp')} alt="" width={1024} height={563} loading="lazy" decoding="async" className={INK} /></Letter></span>,
  },
};

export function CutPageView({ page: p }: { page: PageCopy }) {
  const own = PAGES[p.slug];
  return (
    <TemplatePage
      tool={{ name: 'Transparent background', href: TOOL }} words={{ use: 'Choose picture', more: 'More for logos and signatures', how: 'How it works' }}
      open={(className) => <Bring to={TOOL} one query={`?template=${p.slug}`} drop={own.drop} className={className} />}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq} media={own.media}
      others={CUT_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <span aria-hidden="true" data-thumb={o.slug} className="relative block size-full overflow-clip">{PAGES[o.slug].thumb}</span> }))}
    >
      {own.parts}
    </TemplatePage>
  );
}
