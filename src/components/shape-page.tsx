import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { Case, Cases, Code, Sample } from '@/components/page-code';
import { Part, Table, V, ring } from '@/components/page-parts';
import { PlaySample } from '@/components/play-sample';
import { TemplatePage } from '@/components/template-page';
import type { PageCopy } from '@/data/page-copy';
import { BLOB_LOOKS, DIVIDER_LOOKS, DRIP_LOOKS, MOTION_LOOKS, RADIUS_LOOKS, SLANT, STARTS, TORN_LOOKS, WAVE_LOOKS } from '@/data/shape-looks';
import { SHAPE_PAGES } from '@/data/shape-pages';
import { hexToRgb, rgbToHex } from '@/engine/color';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { toCode } from '@/lib/share';
import { svgUrl } from '@/lib/svg-url';
import { focusRing } from '@/lib/ui';
import { SIDE, blobsOf, closed } from '@/tools/shape/blob';
import { BlobShape, blobBox } from '@/tools/shape/blob-shape';
import { shapeCss } from '@/tools/shape/code-blob';
import { dividerSvg } from '@/tools/shape/code-divider';
import { Paths } from '@/tools/shape/drawn';
import { MORE as REACH, WIDTH, dividerLayers, pictureLayers } from '@/tools/shape/layers';
import { Maker, ToolLink } from '@/tools/shape/maker-parts';
import { BlobMaker, DividerMaker, LayersMaker, RadiusMaker, SlantMaker } from '@/tools/shape/makers';
import { moved, pathOf } from '@/tools/shape/path';
import { radiusOf } from '@/tools/shape/radius';
import { COLOURINGS, DEFAULTS, PICTURES, sizeOf, type BlobLook, type Divider, type Picture } from '@/tools/shape/settings';
import { corners, cutAt } from '@/tools/shape/slant';
import { DividerThumb, PictureThumb } from '@/tools/shape/thumbs';

const TOOL = '/tools/shape', PHOTO = '/tools/sample-landscape.svg', LANDSCAPE = { url: PHOTO, w: 1600, h: 1000 };
const ogOf = (p: PageCopy) => `/og/shape-${p.slug}.jpg`;
export const shapeMetadata = (p: PageCopy) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

/* ---------- pieces ---------- */

const BLUE = '#3B5BFF', INK = '#17141F', PAPER = '#F1E6D3';
/** The wave that is explained on the first page. Short enough to be read, and complete. */
const SIMPLE = 'M0 60 Q360 0 720 60 T1440 60 V120 H0 Z';
const waveFile = (fill: string) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 120" width="1440" height="120" preserveAspectRatio="none"><path fill="${fill}" d="${SIMPLE}"/></svg>`);
const divider = (set: Partial<Divider>): Divider => ({ ...DEFAULTS.divider, ...set });
const blob = (set: Partial<BlobLook>): BlobLook => ({ ...DEFAULTS.blob, ...set });
const masked = (mask: string): CSSProperties => ({ WebkitMask: mask, mask });

/** Bars in the place of words. */
const Bars = ({ dark, className = '' }: { dark?: boolean; className?: string }) => (
  <span className={`flex flex-col gap-1.5 ${className}`}><span className={`h-2.5 w-3/5 rounded-full ${dark ? 'bg-[#17141F]' : 'bg-white'}`} /><span className={`h-1.5 w-2/5 rounded-full ${dark ? 'bg-[#17141F]/40' : 'bg-white/60'}`} /></span>
);
/** A divider in a page `w` px wide, `high` px high there, as it would be on a phone. */
function Narrow({ d, high, w = 390, h = 288 }: { d: Divider; high: number; w?: number; h?: number }) {
  const y = d.hangs ? h * 0.3 : h - 60 - high;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
      <rect width={w} height={h} fill={d.hangs ? d.below : d.above} />{d.hangs ? <rect width={w} height={y + 1} fill={d.above} /> : <rect y={y + high - 1} width={w} height={h} fill={d.below} />}
      <svg y={y} width={w} height={high} viewBox={`0 0 ${WIDTH} ${d.height}`} preserveAspectRatio="none" overflow="visible"><Paths layers={dividerLayers(d, false, REACH)} /></svg>
    </svg>
  );
}

/* ---------- waves ---------- */

const WaveUses = () => (
  <Part title="Four ways to put it on a page" note="The same file each time. What differs is who decides on its color, and what is added to your page.">
    <Cases>
      <Sample title="An img tag" text="The shortest one. The file is kept by the browser and used again on the next page. Its color is the one it was saved with." code={`<img src="wave.svg" alt="" class="wave">

.wave {
  display: block; /* or a gap stays below it */
  width: 100%;
  height: clamp(48px, 8.33vw, 120px);
}
`}>
        <span className="absolute inset-0 flex flex-col"><Bars dark className="flex-1 p-4" /><img src={waveFile(BLUE)} alt="" style={{ display: 'block', width: '100%', height: 44 }} /><Bars className="h-14 bg-[#3B5BFF] p-4" /></span>
      </Sample>
      <Sample className="h-40 bg-background" title="An svg in the page" text="Its color comes from your CSS, so it can follow dark mode. This one has the color of the text on this page, in light and in dark." code={`<svg class="wave" viewBox="0 0 1440 120"
  preserveAspectRatio="none" aria-hidden="true">
  <path d="${SIMPLE}"/>
</svg>

.wave {
  display: block;
  width: 100%;
  height: clamp(48px, 8.33vw, 120px);
  fill: var(--footer);
}
`}>
        <span className="absolute inset-0 flex flex-col"><span className="flex-1" /><svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="block h-11 w-full fill-foreground"><path d={SIMPLE} /></svg><span className="h-14 bg-foreground" /></span>
      </Sample>
      <Sample title="A background" text="Nothing is added to the page: the section above carries the wave at its lower edge. Give it that much more room there." code={`.hero {
  --wave: clamp(48px, 8.33vw, 120px);
  padding-bottom: calc(4rem + var(--wave));
  background: white url(wave.svg)
    bottom / 100% var(--wave) no-repeat;
}
`}>
        <span className="absolute inset-0 flex flex-col"><span className="flex-1 p-4" style={{ background: `url("${waveFile(BLUE)}") bottom / 100% 44px no-repeat` }}><Bars dark /></span><span className="h-14 bg-[#3B5BFF]" /></span>
      </Sample>
      <Sample title="A mask" text="The section below is cut into the shape, whatever its background is. This is the way for a gradient or a photo, and the CSS that this page gives out." code={`.footer {
  --wave: clamp(48px, 8.33vw, 120px);
  margin-top: calc(-1 * var(--wave));
  padding-top: calc(4rem + var(--wave));
  background: linear-gradient(90deg, #7c5cff, #ff8a5c);
  mask:
    url(wave.svg) top / 100% var(--wave) no-repeat,
    linear-gradient(#000 0 0) bottom / 100%
      calc(100% - var(--wave) + 1px) no-repeat;
}
`}>
        <Bars dark className="p-4" /><span className="absolute inset-x-0 top-15 bottom-0" style={{ background: 'linear-gradient(90deg, #7C5CFF, #FF8A5C)', ...masked(`url("${waveFile('#000')}") top / 100% 44px no-repeat, linear-gradient(#000 0 0) bottom / 100% calc(100% - 43px) no-repeat`) }} />
      </Sample>
    </Cases>
  </Part>
);

const LETTERS: [string, string][] = [
  ['M0 60', 'Begin at the left edge, 60 from the top.'],
  ['Q360 0 720 60', 'Curve to the middle. The first two numbers are the point the line leans toward, the last two are where it ends.'],
  ['T1440 60', 'The same bend again, upside down, to the right edge. The browser finds the point to lean toward by itself.'],
  ['V120', 'Straight down to the lower edge.'],
  ['H0 Z', 'Back to the left, and close the line. What lies inside gets the color.'],
];
/** Where each letter takes the line, in percent of the drawing. */
const STOPS: [number, number][] = [[4, 44], [50, 44], [96, 44], [96, 84], [4, 84]];
const WaveByHand = () => (
  <Part title="Or write one yourself" note="A simple wave is one line of letters and numbers. Knowing them helps when you want to change a wave that you have.">
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <div aria-hidden="true" className="relative aspect-2/1 rounded-2xl bg-muted">
        <svg viewBox="0 0 100 50" className="absolute inset-0 size-full" fill="none" strokeWidth="0.4">
          <path d="M4 22Q27 6 50 22T96 22V42H4Z" fill={BLUE} />
          <path d="M4 22 27 6 50 22 73 38 96 22" stroke="currentColor" strokeDasharray="1.2 1.2" opacity="0.6" />
          <circle cx="27" cy="6" r="1" fill="currentColor" /><circle cx="73" cy="38" r="1" fill="currentColor" />
        </svg>
        {STOPS.map(([x, y], i) => <span key={i} style={{ left: `${x}%`, top: `${y}%` }} className="absolute grid size-6 -translate-1/2 place-items-center rounded-full bg-foreground text-xs font-semibold text-background">{i + 1}</span>)}
      </div>
      <ol className="flex flex-col gap-3 text-[0.9375rem]">
        {LETTERS.map(([d, text], i) => <li key={d} className="flex gap-3"><span aria-hidden="true" className="grid size-6 flex-none place-items-center rounded-full bg-muted text-xs font-semibold">{i + 1}</span><span><V>{d}</V><span className="block text-sm text-muted-foreground">{text}</span></span></li>)}
      </ol>
    </div>
    <Code label="A wave written by hand" className="mt-5">{`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 120" preserveAspectRatio="none">
  <path fill="${BLUE.toLowerCase()}" d="${SIMPLE}"/>
</svg>
`}</Code>
  </Part>
);

/** What a row of pixels shows that a shape and the section below it share, each covering a part of it. */
const between = (part: number) => rgbToHex(hexToRgb(BLUE).map((v) => v * part + 1 - part) as [number, number, number]);
/** The edge of a wave and the start of its section, as pixels. */
function Pixels({ seam }: { seam: boolean }) {
  const tops = [3, 2, 2, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 3], n = 6;
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="none" shapeRendering="crispEdges" className="absolute inset-0 size-full">
      {tops.map((t, x) => <rect key={x} x={x * 10} y={t * 10} width="10" height={90 - t * 10} fill={BLUE} />)}
      {seam && <rect y={n * 10} width="160" height="10" fill={between(0.76)} />}
      <path d={`${Array.from({ length: 15 }, (_, i) => `M${i * 10 + 10} 0V90`).join('')}${Array.from({ length: 8 }, (_, i) => `M0 ${i * 10 + 10}H160`).join('')}`} stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="0.5" />
    </svg>
  );
}
const MENU = 'absolute left-4 z-10 flex h-20 w-28 flex-col gap-2 rounded-lg bg-[#17141F] p-3 shadow-lg';
const Menu = ({ className }: { className: string }) => <span className={`${MENU} ${className}`}>{[70, 90, 60, 80].map((w) => <span key={w} className="h-1.5 rounded-full bg-white/70" style={{ width: `${w}%` }} />)}</span>;

const DividerFaults = () => {
  const mask = masked(`url("${waveFile('#000')}") top / 100% 34px no-repeat, linear-gradient(#000 0 0) bottom / 100% calc(100% - 33px) no-repeat`), swell = divider({});
  return (
    <Part title="Four ways it goes wrong" note="The code from this page has the first three put right already. The last one depends on what is in your section.">
      <Cases>
        <Case
          bare title="A thin line below it" text="Shown enlarged. The height comes out at 71.6px, so the edge lies inside a row of pixels, and what is behind shines through there. Let the shape reach a pixel over its neighbors."
          wrong={<Pixels seam />} right={<Pixels seam={false} />} code={'.wave-divider {\n  margin: -1px 0;\n}\n'}
        />
        <Case
          bare title="Steep on a phone" text="200px are a gentle wave on a page 1440px wide. On a phone it is squeezed to a quarter of the width, and looks like a row of teeth. Lower the height with the page."
          wrong={<Narrow d={swell} high={200} />} right={<Narrow d={swell} high={80} />} code={'.wave-divider svg {\n  height: clamp(80px, 13.9vw, 200px);\n}\n'}
        />
        <Case
          bare title="A gap under the picture" text="An img stands on the line like a letter, and the line keeps room below for the tail of a g. As a block it does not."
          wrong={<Gap block={false} />} right={<Gap block />} code={'img.wave {\n  display: block;\n  width: 100%;\n}\n'}
        />
        <Case
          bare title="A menu that is cut off" text="A mask cuts whatever sticks out of the section, menus and shadows too. Where something does, give the lines of the class to ::before, which then carries the background."
          wrong={<span className="absolute inset-x-0 top-14 bottom-0" style={{ background: BLUE, ...mask }}><Menu className="-top-10" /></span>}
          right={<span className="absolute inset-x-0 top-14 bottom-0"><span className="absolute inset-0" style={{ background: BLUE, ...mask }} /><Menu className="-top-10" /></span>}
          code={`.section {
  position: relative;
  isolation: isolate;
}
.section::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: ${BLUE.toLowerCase()};
  /* and here the lines of the class */
}
`}
        />
      </Cases>
    </Part>
  );
};
const Gap = ({ block }: { block: boolean }) => (
  <span className="absolute inset-0 flex flex-col justify-end text-base leading-normal">
    <span className="block w-full"><img src={waveFile(BLUE)} alt="" style={{ display: block ? 'block' : 'inline', verticalAlign: 'baseline', width: '100%', height: 40 }} /></span>
    <span className="h-14 bg-[#3B5BFF]" />
  </span>
);

/* ---------- a picture of many layers ---------- */

const LAKE = COLOURINGS.find((c) => c.name === 'Lagoon')!.colours, SOFT: Picture = { ...DEFAULTS.picture, ...PICTURES[0].set, size: 'screen' };
/** A picture in a frame of any shape, as `cover` with its lower edge kept shows it. */
function Layered({ p }: { p: Picture }) {
  const { w, h } = sizeOf(p);
  return <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="block size-full"><rect width={w} height={h} fill={p.colours[0]} /><Paths layers={pictureLayers(p, REACH)} /></svg>;
}
const OnPhone = ({ p }: { p: Picture }) => <span className="relative block size-full bg-muted"><span className="absolute inset-y-5 left-1/2 block aspect-[9/19.5] -translate-x-1/2 overflow-clip rounded-2xl border-3 border-[#17141F]"><Layered p={p} /></span></span>;
const Pair = ({ frame = 'aspect-video', children }: { frame?: string; children: [string, ReactNode][] }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    {children.map(([text, picture]) => <figure key={text} className="flex flex-col gap-2"><div className={`keep-colours overflow-clip rounded-2xl ${frame} ${ring}`}>{picture}</div><figcaption className="text-sm text-muted-foreground">{text}</figcaption></figure>)}
  </div>
);
const LayerParts = () => {
  const lake = { ...SOFT, colours: LAKE }, dusk = { ...SOFT, colours: COLOURINGS[0].colours };
  return (
    <>
      <Part title="Pale behind, or pale in front" note="Haze makes things paler the further away they are, and our eyes count on it. The same shape with its colors the other way round turns day into night.">
        <Pair>{[['Pale behind: far hills in daylight. The usual choice.', <Layered key="a" p={lake} />], ['Pale in front: night, or under water.', <Layered key="b" p={{ ...lake, colours: [...LAKE].reverse() }} />]]}</Pair>
      </Part>
      <Part title="A second one for tall screens" note="A phone shows only a quarter of a wide picture, and hardly a whole wave is left in it. Save the same shape in the size for a phone as well, and let a media query choose.">
        <Pair frame="aspect-4/3">{[['The picture for a screen, 1920×1080, on a phone', <OnPhone key="a" p={dusk} />], ['The one for a phone, 1080×1920', <OnPhone key="b" p={{ ...dusk, size: 'phone' }} />]]}</Pair>
        <Code label="One picture for wide screens and one for tall ones" className="mt-4">{`.hero {
  background: url(waves-wide.svg) bottom / cover no-repeat;
}
@media (orientation: portrait) {
  .hero { background-image: url(waves-tall.svg); }
}
`}</Code>
      </Part>
      <Part title="Behind the start of a page" note="The class from this page brings the picture. Set How far they reach to 55%, and give the section as much room below its words: 55% of a 16:9 picture as wide as the page is 31vw. The words then stand where the background is one plain color.">
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <div aria-hidden="true" className="relative aspect-video overflow-clip rounded-2xl"><Layered p={{ ...SOFT, share: 0.55, colours: COLOURINGS[3].colours }} /><span className="absolute inset-x-0 top-[12%] flex flex-col items-center gap-[0.4em] text-center text-[#12203F]"><span className="text-xl font-semibold tracking-tight sm:text-3xl">Good morning</span><span className="text-xs sm:text-sm">Everything you need for today</span></span></div>
          <Code label="Layered waves behind a heading" className="max-h-none">{`<header class="hero layered-waves">
  <h1>Good morning</h1>
  <p>Everything you need for today</p>
</header>

.hero.layered-waves {
  background-size: 100% auto;
  padding: 10svh 24px 31vw; /* room for the waves */
  text-align: center;
  color: #12203f;
}
`}</Code>
        </div>
      </Part>
    </>
  );
};

/* ---------- waves that move ---------- */

const PAUSE = `<button type="button" aria-pressed="false" onclick="
  const still = this.ariaPressed !== 'true';
  this.ariaPressed = still;
  document.querySelectorAll('.wave-divider svg').forEach((svg) => {
    svg.style.animationPlayState = still ? 'paused' : 'running';
  });
">Stop the waves</button>
`;
const cells = (row: ReactNode[]) => row.map((cell, i) => (i && typeof cell === 'string' ? <span key={i} className="block min-w-28">{cell}</span> : cell));
const MotionParts = () => {
  const d = divider({ ...WAVE_LOOKS[0].set, height: 120 }), one = dividerLayers(d)[0].d;
  return (
    <>
      <Part title="What each way costs" note="Counted in Chrome, for two seconds of a wave 1280px wide and 200px high. All of them look the same.">
        <Table label="Ways to move a wave" heads={['Way', 'Drawn anew', 'Work in two seconds', 'Without a seam']} rows={[
          ['Moving a strip with transform', 'Never', 'Less than 1 ms', 'Yes, when the strip is two pages wide'],
          ['Changing the path, with animate or d', '120 times', 'About 60 ms', 'Yes, it goes back and forth'],
          ['Moving background-position', '120 times', 'About 800 ms', 'Yes, a background repeats by itself'],
          ['Moving mask-position', '120 times', 'About 850 ms', 'Yes, a mask repeats too'],
        ].map(cells)} />
      </Part>
      <Part title="Why nobody sees the seam" note="The strip is two pages wide, with the same wave twice. It moves to the left by one page and starts over. At that moment the second half lies where the first one was, so the picture is the same.">
        <div aria-hidden="true" className="rounded-2xl bg-muted p-3 sm:p-5">
          <svg viewBox="0 0 2920 420" className="block w-full">
            <g transform="translate(20 180)"><path d={one} fill={BLUE} /><path d={one} transform="translate(1440)" fill={BLUE} opacity="0.4" /></g>
            <rect x="20" y="20" width="1440" height="380" rx="28" fill="none" stroke="currentColor" strokeWidth="10" />
            <path d="M1560 90H1980M1560 90l50 -40M1560 90l50 40" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="mt-2 grid grid-cols-2 gap-3 text-xs text-muted-foreground sm:text-sm"><span>Your page</span><span>The same again, out of sight</span></span>
        </div>
      </Part>
      <Part title="Let people stop it" note="WCAG 2.2 asks for this when something moves by itself for more than five seconds beside other content (2.2.2). A button and a few lines are enough.">
        <Code label="A button that stops the waves">{PAUSE}</Code>
      </Part>
    </>
  );
};

/* ---------- slanted sections ---------- */

/** On a phone: the start of a section cut by that many px. */
function Cut({ cut }: { cut: number }) {
  return <svg viewBox="0 0 390 288" preserveAspectRatio="xMinYMin slice" className="absolute inset-0 size-full"><polygon points={`0,${50 + cut} 390,50 390,288 0,288`} fill={BLUE} /><g fill="#FFFFFF" transform={`translate(24 ${50 + cut + 48})`}><rect width="210" height="18" rx="9" /><rect y="32" width="150" height="10" rx="5" opacity="0.6" /></g></svg>;
}
const lean = 'polygon(0 24px, 100% 0, 100% calc(100% - 24px), 0 100%)';
const SlantParts = () => (
  <>
    <Part title="How high the cut gets" note="In px, on four common widths. In your CSS the number in vw is right for all of them.">
      <Table label="The height of a slant by angle and width" heads={['Angle', 'In CSS', 'Phone, 390', 'Tablet, 768', 'Laptop, 1440', 'Desktop, 1920']} rows={[1, 2, 3, 4, 5, 6, 8, 10, 12].map((a) => [`${a}°`, <V key="v">{Math.round(cutAt(a, 1) * 1e4) / 100}vw</V>, ...[390, 768, 1440, 1920].map((w) => String(Math.round(cutAt(a, w))))])} />
    </Part>
    <Part title="Four ways it goes wrong" note="Drawn by your own browser, as your visitors would see it.">
      <Cases>
        <Case
          bare title="The words are slanted too" text="skewY() tilts the whole element, with all that is in it. Cut the outline instead, and the words stay as they are."
          wrong={<span className="absolute inset-x-0 inset-y-9 grid place-items-center text-lg font-semibold text-white" style={{ background: BLUE, transform: 'skewY(-6deg)' }}>Good morning</span>}
          right={<span className="absolute inset-x-0 inset-y-6 grid place-items-center text-lg font-semibold text-white" style={{ background: BLUE, clipPath: lean }}>Good morning</span>}
          code={'.section {\n  clip-path: polygon(0 7vw, 100% 0,\n    100% calc(100% - 7vw), 0 100%);\n}\n'}
        />
        <Case
          bare title="Much steeper on a phone" text="Both are 4 degrees on a page 1440px wide. With 100px the cut stays as high on a phone and gets to 14 degrees. In vw it shrinks with the page."
          wrong={<Cut cut={100} />} right={<Cut cut={cutAt(4, 390)} />} labels={['With 100px', 'With 7vw']}
          code={'/* tan(4deg) * 100vw */\n--cut: 6.99vw;\n\n/* the same, in browsers since 2023 */\n--cut: calc(tan(4deg) * 100vw);\n'}
        />
        <Case
          bare title="White corners" text="Behind the cut corners lies the page. Where the sections around it have backgrounds of their own, let those go on under the section."
          wrong={<span className="absolute inset-0 flex flex-col"><span className="h-11 bg-[#F7B955]" /><span className="flex-1" style={{ background: BLUE, clipPath: lean }} /><span className="h-9 bg-[#17141F]" /></span>}
          right={<span className="absolute inset-0 flex flex-col"><span className="h-11 bg-[#F7B955]" /><span className="relative flex-1"><span className="absolute inset-x-0 top-0 h-6 bg-[#F7B955]" /><span className="absolute inset-x-0 bottom-0 h-6 bg-[#17141F]" /><span className="absolute inset-0" style={{ background: BLUE, clipPath: lean }} /></span><span className="h-9 bg-[#17141F]" /></span>}
          code={'.section {\n  margin-block: calc(-1 * var(--cut));\n  position: relative;\n  z-index: 1;\n}\n'}
        />
        <Case
          bare title="A menu that is cut off" text="clip-path cuts whatever sticks out of the section, menus, shadows and focus rings too. Where something does, let ::before carry the background and the cut."
          wrong={<span className="absolute inset-x-0 top-14 bottom-0" style={{ background: BLUE, clipPath: 'polygon(0 24px, 100% 0, 100% 100%, 0 100%)' }}><Menu className="-top-10" /></span>}
          right={<span className="absolute inset-x-0 top-14 bottom-0"><span className="absolute inset-0" style={{ background: BLUE, clipPath: 'polygon(0 24px, 100% 0, 100% 100%, 0 100%)' }} /><Menu className="-top-10" /></span>}
          code={`.section {
  position: relative;
  isolation: isolate;
}
.section::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: ${BLUE.toLowerCase()};
  clip-path: polygon(0 7vw, 100% 0, 100% 100%, 0 100%);
}
`}
        />
      </Cases>
    </Part>
  </>
);

/* ---------- torn paper ---------- */

const RIP = divider({ ...TORN_LOOKS[0].set, hangs: true, above: PAPER, below: '#5B6B8C', behind: '#FFFFFF', clear: false }), TEAR = divider({ ...RIP, layers: 1, clear: true, height: 60 });
const torn = (edge: number): CSSProperties => masked(`url("${svgUrl(dividerSvg({ ...TEAR, above: '#000000' }))}") bottom / 720px ${edge}px repeat-x, linear-gradient(#000 0 0) top / 100% calc(100% - ${edge - 1}px) no-repeat`);
const TornParts = () => (
  <>
    <Part title="What makes it look like paper">
      <Cases>
        <Case
          bare plain title="The white inside" text="Paper is printed on one side and white in the middle. Where it tears, a strip of that shows, now wide and now narrow. Without it the edge is only a rough line."
          wrong={<Narrow d={{ ...RIP, layers: 1 }} high={56} />} right={<Narrow d={RIP} high={56} />} labels={['One line', 'Two lines']}
          code={`<div class="torn-divider" aria-hidden="true">
  <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
    <path d="…"/> <!-- the white inside -->
    <path d="…"/> <!-- the paper -->
  </svg>
</div>
`}
        />
        <Case
          bare title="A shadow that follows the tear" text="box-shadow belongs to the box, and the mask cuts it off. Put drop-shadow() on an element around the paper: it is drawn after the cut and follows every bit of the edge."
          wrong={<span className="absolute inset-0 bg-[#C9D3E6]"><span className="absolute inset-x-6 top-0 h-24" style={{ background: PAPER, boxShadow: '0 8px 12px rgb(0 0 0 / 0.4)', ...torn(22) }} /></span>}
          right={<span className="absolute inset-0 bg-[#C9D3E6]"><span className="absolute inset-x-6 top-0 h-24" style={{ filter: 'drop-shadow(0 8px 8px rgb(0 0 0 / 0.4))' }}><span className="absolute inset-0" style={{ background: PAPER, ...torn(22) }} /></span></span>}
          labels={['box-shadow', 'drop-shadow()']}
          code={'.paper-shadow {\n  filter: drop-shadow(0 8px 8px rgb(0 0 0 / 40%));\n}\n'}
        />
      </Cases>
    </Part>
    <Part title="A note torn off at the bottom" note="For a quote, a price or a message. Save the SVG with one layer and with Nothing behind it turned on, and use it as a mask.">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div aria-hidden="true" className="grid place-items-center rounded-2xl bg-[#5B6B8C] px-6 py-10">
          <span className="block w-full max-w-72 -rotate-2" style={{ filter: 'drop-shadow(0 10px 12px rgb(0 0 0 / 0.35))' }}><span className="block px-6 pt-6 pb-16 text-[#3A2F1E]" style={{ background: PAPER, ...torn(34) }}><span className="block text-xl font-semibold tracking-tight">Back at four</span><span className="mt-1 block text-sm">The kettle is still warm.</span></span></span>
        </div>
        <Code label="A note with a torn edge" className="max-h-none">{`<div class="note-shadow">
  <p class="note">Back at four</p>
</div>

.note-shadow {
  filter: drop-shadow(0 10px 12px rgb(0 0 0 / 35%));
  rotate: -2deg;
}
.note {
  padding: 24px 24px 64px;
  background: ${PAPER.toLowerCase()};
  mask:
    url(torn-divider.svg) bottom / 720px 34px repeat-x,
    linear-gradient(#000 0 0) top / 100%
      calc(100% - 33px) no-repeat;
}
`}</Code>
      </div>
    </Part>
  </>
);

/* ---------- drips ---------- */

const Drips = ({ look, className, style }: { look: Partial<Divider>; className?: string; style?: CSSProperties }) => { const d = divider({ ...look, clear: true }); return <svg viewBox={`0 0 ${WIDTH} ${d.height}`} preserveAspectRatio="none" className={className} style={style} fill={d.above}><path d={dividerLayers(d, false, REACH)[0].d} /></svg>; };
const DripParts = () => (
  <>
    <Part title="Let it run down once" note="The svg grows from its upper edge. Long drips have further to go in the same time, so they run faster, as real ones do.">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <PlaySample once className="h-64 overflow-clip rounded-2xl bg-white shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]">
          <style>{'[data-playing] .runs-down{animation:run-down 2.6s cubic-bezier(.3,.1,.3,1) both}@keyframes run-down{from{transform:scaleY(0)}}'}</style>
          <span className="absolute inset-x-0 top-0 h-10" style={{ background: DRIP_LOOKS[0].set.above }} /><Drips look={DRIP_LOOKS[0].set} className="runs-down absolute inset-x-0 top-10 block h-36 w-full origin-top overflow-visible" />
        </PlaySample>
        <Code label="Drips that run down" className="max-h-none">{`@media (prefers-reduced-motion: no-preference) {
  .drip-divider svg {
    transform-origin: top;
    animation: run-down 2.6s cubic-bezier(.3, .1, .3, 1) both;
  }
}
@keyframes run-down {
  from { transform: scaleY(0); }
}
`}</Code>
      </div>
    </Part>
    <Part title="On something of your own" note="The drips take the width of what they lie on. Save them as an SVG, or put the svg from the HTML there.">
      <Cases>
        <Sample
          title="Icing on a card" text="It lies over the top of the picture and is cut at the corners with it. A press goes through to the card." className="h-52 bg-white text-[#17141F]"
          code={`.card {
  position: relative;
  overflow: clip;
  border-radius: 20px;
}
.card .drips {
  position: absolute;
  inset: 0 0 auto;
  width: 100%;
  height: 56px;
  pointer-events: none;
}
`}
        ><span className="absolute inset-5 overflow-clip rounded-2xl bg-cover bg-center" style={{ backgroundImage: `url(${PHOTO})` }}><Drips look={{ ...DRIP_LOOKS[4].set }} className="absolute inset-x-0 top-0 block h-14 w-full" /></span></Sample>
        <Sample
          title="A section with a gradient" text="With the CSS from this page the section above drips in its own colors. The class cuts it, and it lies over the start of the next one." className="h-52 bg-white text-[#17141F]"
          code={`<section class="top drip-bottom">…</section>

.top {
  background: linear-gradient(90deg, #ff3d6e, #ff9a3d);
}
`}
        ><span className="absolute inset-x-0 top-0 h-40" style={{ background: 'linear-gradient(90deg, #FF3D6E, #FF9A3D)', ...masked(`url("${svgUrl(dividerSvg(divider({ ...DRIP_LOOKS[3].set, above: '#000000', clear: true })))}") bottom / 100% 92px no-repeat, linear-gradient(#000 0 0) top / 100% calc(100% - 91px) no-repeat`) }} /></Sample>
      </Cases>
    </Part>
  </>
);

/* ---------- blobs ---------- */

const GRID = [3, 5, 8, 12], ROUGH = [0.2, 0.5, 0.8];
const Blob = ({ b, name, className = 'size-full' }: { b: BlobLook; name: string; className?: string }) => <svg viewBox={blobBox(b)} className={`block ${className}`}><BlobShape b={b} name={name} photo={LANDSCAPE} /></svg>;
const BlobParts = () => {
  const warm = blob(BLOB_LOOKS[1].set), ring2 = { ...warm, fill: 'outline' as const, line: 10, colour: INK };
  return (
    <>
      <Part title="How many points, and how uneven" note="More points make more bumps, more unevenness makes them deeper. Press one to open it in the tool.">
        <ul className="grid grid-cols-4 gap-2 sm:gap-4">
          {ROUGH.flatMap((uneven) => GRID.map((points) => { const b = blob({ points, uneven, seed: 6 }); return (
            <li key={`${points}-${uneven}`} className="min-w-0">
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}#s=${toCode({ ...DEFAULTS, kind: 'blob', blob: b })}`} className={`flex h-full flex-col gap-2 rounded-2xl border border-border p-2 hover:bg-muted sm:p-4 ${focusRing}`}>
                <span aria-hidden="true" className="block aspect-square"><Blob b={b} name={`points-${points}-${uneven * 10}`} /></span>
                <span className="text-center text-xs text-muted-foreground">{points} points, {uneven * 100}%</span>
              </a>
            </li>
          ); }))}
        </ul>
      </Part>
      <Part title="Four things to do with one">
        <Cases>
          <Sample title="Behind a picture" text="It looks out on two sides, never evenly all around. That is what makes the photo stand in front." className="h-52 bg-white text-[#17141F]" code={`.with-blob {
  position: relative;
  isolation: isolate;
}
.with-blob::before {
  content: "";
  position: absolute;
  inset: -14% 12% 8% -14%;
  z-index: -1;
  background: url(blob.svg) center / 100% 100%;
}
`}><span className="absolute top-1/2 left-1/2 h-32 w-48 -translate-1/2"><span className="absolute inset-[-24%_14%_6%_-16%]"><Blob b={warm} name="behind" /></span><span className="absolute inset-0 rounded-2xl bg-cover bg-center shadow-lg" style={{ backgroundImage: `url(${PHOTO})` }} /></span></Sample>
          <Sample title="Around an icon" text="A row of icons on blobs, each with a seed of its own, looks made by hand. Keep the same colors, so that they stay a family." className="h-52 bg-white text-[#17141F]" code={`.icon {
  display: grid;
  place-items: center;
  width: 72px;
  aspect-ratio: 1;
  color: white;
  background: url(blob.svg) center / contain no-repeat;
}
`}><span className="grid h-full grid-cols-3 place-items-center px-4">{([['image', 4], ['video', 8], ['magic-wand', 11]] as const).map(([icon, seed]) => <span key={icon} className="relative grid size-20 place-items-center text-white"><span className="absolute inset-0"><Blob b={blob({ points: 6, uneven: 0.4, seed })} name={`icon-${icon}`} /></span><span className="relative"><Icon name={icon} size={24} /></span></span>)}</span></Sample>
          <Sample title="As a soft light" text="Blurred until no edge is left, it colors the page behind a card. One or two of them are enough." className="h-52 bg-white text-[#17141F]" code={`.light {
  position: absolute;
  width: min(60vw, 480px);
  filter: blur(40px);
  opacity: 0.7;
  pointer-events: none;
}
`}><span className="absolute top-2 left-6 size-40 opacity-70 blur-2xl"><Blob b={warm} name="light-a" /></span><span className="absolute right-6 bottom-0 size-40 opacity-70 blur-2xl"><Blob b={blob({ ...BLOB_LOOKS[5].set, colour: '#5B7CFF', second: '#22C7B8' })} name="light-b" /></span><span className="absolute top-1/2 left-1/2 flex w-40 -translate-1/2 flex-col rounded-2xl bg-white/80 p-5 shadow-lg"><Bars dark /></span></Sample>
          <Sample title="Line and color apart" text="The same blob twice, filled and as an outline, a little off each other, like a print that slipped." className="h-52 bg-white text-[#17141F]" code={`.pair {
  display: grid;
}
.pair > img {
  grid-area: 1 / 1;
}
.pair > img + img { /* the outline */
  translate: 5% -4%;
}
`}><span className="absolute top-1/2 left-1/2 grid size-40 -translate-1/2"><span className="[grid-area:1/1]"><Blob b={warm} name="pair-a" /></span><span className="[grid-area:1/1] translate-x-2 -translate-y-2"><Blob b={ring2} name="pair-b" /></span></span></Sample>
        </Cases>
      </Part>
    </>
  );
};

/** The shape in a box of `side` px, for clip-path: path(). */
const CUT = blobsOf(blob(STARTS['blob-image-mask'].blob))[0], inPx = (side: number) => `${pathOf(moved(CUT, ([x, y]) => [(x * side) / SIDE, (y * side) / SIDE]))}Z`;
const cutMask = `url("${svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}" preserveAspectRatio="none"><path d="${closed(CUT)}"/></svg>`)}") center / 100% 100% no-repeat`;
const CUTS: [string, CSSProperties, string, string, string][] = [
  ['mask with an SVG', masked(cutMask), 'Yes', 'Nearly everything. It is what this page gives out', 'All since December 2023, older ones with -webkit-'],
  ['clip-path: shape()', { clipPath: shapeCss(CUT) }, 'Yes', 'A shape that moves', 'Chrome and Edge 135, Safari 18.4, Firefox 148'],
  ['clip-path: url(#blob)', { clipPath: 'url(#blob-box)' }, 'Yes', 'A page that has the svg in it anyway', 'All of them'],
  ['clip-path: path()', { clipPath: `path("${inPx(96)}")` }, 'No, it counts in px', 'A picture that always has the same size', 'Chrome and Edge 88, Safari 13.1, Firefox 71'],
  ['border-radius', { borderRadius: radiusOf(RADIUS_LOOKS[0].set) }, 'Yes', 'A round shape without dents', 'All of them'],
];
const PhotoParts = () => (
  <>
    <Part title="Five ways to cut a photo" note="Each at two sizes, drawn by your own browser. Where one shows a square, your browser does not know that way yet.">
      <svg width="0" height="0" aria-hidden="true" className="absolute"><clipPath id="blob-box" clipPathUnits="objectBoundingBox"><path transform={`scale(${1 / SIDE})`} d={closed(CUT)} /></clipPath></svg>
      <Table label="Ways to cut a photo into a shape" heads={['Way', 'Looks like', 'Grows with it', 'Good for', 'Browsers']} rows={CUTS.map(([name, style, grows, good, browsers]) => [
        <span key="n" className="block min-w-24">{name}</span>,
        <span key="l" aria-hidden="true" className="flex items-end gap-2">{['size-24', 'size-12'].map((size) => <span key={size} className={`flex-none bg-cover bg-center ${size}`} style={{ backgroundImage: `url(${PHOTO})`, ...style }} />)}</span>,
        ...[grows, good, browsers].map((t, i) => <span key={i} className="block min-w-32">{t}</span>),
      ])} />
    </Part>
    <Part title="With a line around it" note="border goes around the box, and the mask cuts it away. Two elements with the same mask do it: the outer one is the line.">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div aria-hidden="true" className="grid place-items-center rounded-2xl bg-muted py-8"><span className="block size-52 p-2" style={{ background: '#FF8A5C', ...masked(cutMask) }}><span className="block size-full bg-cover bg-center" style={{ backgroundImage: `url(${PHOTO})`, ...masked(cutMask) }} /></span></div>
        <Code label="A photo in a blob with a line around it" className="max-h-none">{`<div class="blob outer">
  <img class="blob" src="me.jpg" alt="Me, by the lake">
</div>

/* .blob is the class from this page */
.outer {
  width: 260px;
  padding: 8px;
  background: #ff8a5c;
}
.outer img {
  display: block;
  width: 100%;
}
`}</Code>
      </div>
    </Part>
  </>
);

const TURN = { radius: radiusOf(RADIUS_LOOKS[0].set), fill: 'linear-gradient(135deg, #7C5CFF, #19C3B2)' };
const AnimatedParts = () => (
  <>
    <Part title="What each way costs" note="Counted in Chrome, for two seconds of a blob 400px wide and high.">
      <Table label="Ways to move a blob" heads={['Way', 'Drawn anew', 'Work in two seconds', 'What stands in it', 'Browsers']} rows={[
        ['An SVG with animate', '120 times', 'About 40 ms', 'Nothing. It is a picture by itself', 'All of them'],
        ['clip-path: shape()', '120 times', 'About 500 ms', 'Stays still, and is cut by the outline', 'Chrome and Edge 135, Safari 18.4, Firefox 148'],
        ['Changing border-radius', '120 times', 'About 40 ms', 'Stays still', 'All of them'],
        ['Turning an uneven round shape', 'Never', 'Nothing', 'Turns with it, unless it is turned back', 'All of them'],
      ].map(cells)} />
    </Part>
    <Part title="The way that costs nothing" note="An uneven round shape that turns looks as if it changed. The browser draws it once and lets the graphics chip turn it. What stands in it turns the other way, so it stays upright.">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <PlaySample className="grid h-72 place-items-center rounded-2xl bg-muted">
          <style>{'.turning-blob,.turning-blob>span{animation:blob-turns 12s linear infinite paused}.turning-blob>span{animation-direction:reverse}[data-playing] :is(.turning-blob,.turning-blob>span){animation-play-state:running}@keyframes blob-turns{to{transform:rotate(1turn)}}'}</style>
          <span className="turning-blob grid size-48 place-items-center text-xl font-semibold text-white" style={{ borderRadius: TURN.radius, background: TURN.fill }}><span>Listening</span></span>
        </PlaySample>
        <Code label="A blob that turns" className="max-h-none">{`<div class="blob"><span>Listening</span></div>

.blob {
  display: grid;
  place-items: center;
  width: 192px;
  aspect-ratio: 1;
  border-radius: ${TURN.radius};
  color: white;
  background: linear-gradient(135deg, #7c5cff, #19c3b2);
}
@media (prefers-reduced-motion: no-preference) {
  .blob, .blob > span { animation: turn 12s linear infinite; }
  .blob > span { animation-direction: reverse; }
}
@keyframes turn {
  to { transform: rotate(1turn); }
}
`}</Code>
      </div>
    </Part>
  </>
);

const READ = { top: 60, right: 30, bottom: 45, left: 55 };
const RadiusParts = () => {
  const { top: t, right: r, bottom: b, left: l } = READ, tag = 'absolute text-xs whitespace-nowrap';
  return (
    <>
      <Part title="How to read the eight numbers" note="Before the slash are the widths of the corners, after it their heights. Both groups go clockwise from the top left.">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
          <div aria-hidden="true" className="grid place-items-center rounded-2xl bg-muted px-14 py-12">
            <span className="relative block aspect-square w-full max-w-56 outline-1 outline-foreground/50 outline-dashed">
              <span className="block size-full" style={{ borderRadius: radiusOf(READ), background: BLUE }} />
              {([[t, 0], [100, r], [b, 100], [0, l]] as const).map(([x, y]) => <span key={`${x}-${y}`} style={{ left: `${x}%`, top: `${y}%` }} className="absolute size-3 -translate-1/2 rounded-full bg-foreground" />)}
              <span className={`${tag} bottom-full -translate-x-1/2 pb-2`} style={{ left: `${t / 2}%` }}>{t}%</span><span className={`${tag} bottom-full -translate-x-1/2 pb-2`} style={{ left: `${50 + t / 2}%` }}>{100 - t}%</span>
              <span className={`${tag} top-full -translate-x-1/2 pt-2`} style={{ left: `${b / 2}%` }}>{b}%</span><span className={`${tag} top-full -translate-x-1/2 pt-2`} style={{ left: `${50 + b / 2}%` }}>{100 - b}%</span>
              <span className={`${tag} right-full -translate-y-1/2 pr-2`} style={{ top: `${l / 2}%` }}>{l}%</span><span className={`${tag} right-full -translate-y-1/2 pr-2`} style={{ top: `${50 + l / 2}%` }}>{100 - l}%</span>
              <span className={`${tag} left-full -translate-y-1/2 pl-2`} style={{ top: `${r / 2}%` }}>{r}%</span><span className={`${tag} left-full -translate-y-1/2 pl-2`} style={{ top: `${50 + r / 2}%` }}>{100 - r}%</span>
            </span>
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <Code label="border-radius with eight numbers">{`border-radius: ${radiusOf(READ).replace(' / ', ' /\n               ')};\n`}</Code>
            <Table label="Which number belongs to which corner" heads={['Corner', 'Width', 'Height']} rows={[['Top left', t, l], ['Top right', 100 - t, r], ['Bottom right', 100 - b, 100 - r], ['Bottom left', b, 100 - l]].map(([name, w, h]) => [name, `${w}%`, `${h}%`])} />
          </div>
        </div>
      </Part>
      <Part title="Twelve to copy" note="Press a line to select all of it.">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {RADIUS_LOOKS.map(({ name, set }) => (
            <li key={name} className="flex min-w-0 items-center gap-4 rounded-2xl border border-border p-3">
              <span aria-hidden="true" className="size-14 flex-none" style={{ borderRadius: radiusOf(set), background: 'linear-gradient(135deg, #FF8A5C, #D9269A)' }} />
              <span className="flex min-w-0 flex-col gap-0.5"><span className="text-sm font-medium">{name}</span><span translate="no" className="font-mono text-xs text-muted-foreground select-all">{radiusOf(set)}</span></span>
            </li>
          ))}
        </ul>
      </Part>
    </>
  );
};

const MORE: Record<string, () => ReactNode> = {
  'svg-wave-generator': () => <><WaveUses /><WaveByHand /></>,
  'section-divider': DividerFaults, 'layered-waves': LayerParts, 'wave-animation': MotionParts, 'slanted-section': SlantParts, 'torn-paper-edge': TornParts,
  'drip-effect': DripParts, 'blob-generator': BlobParts, 'blob-image-mask': PhotoParts, 'animated-blob': AnimatedParts, 'css-blob': RadiusParts,
};

/* ---------- pictures ---------- */

const look = (list: { name: string; set: Partial<Divider> }[], name: string) => list.find((l) => l.name === name)!.set;
/** For the picture of the one that moves: further from each other than they are there. */
const MOVING: BlobLook = { ...STARTS['animated-blob'].blob, uneven: 0.75 };
const Middle = ({ className = '', children }: { className?: string; children: ReactNode }) => <span className={`relative block size-full ${className}`}><span className="absolute top-1/2 left-1/2 block aspect-square h-[78%] -translate-1/2">{children}</span></span>;
/** For the links between the pages. */
const THUMBS: Record<string, () => ReactNode> = {
  'svg-wave-generator': () => <DividerThumb d={divider({ ...look(WAVE_LOOKS, 'Uneven'), above: '#EAF0FF' })} />,
  'section-divider': () => <DividerThumb d={divider({ ...look(DIVIDER_LOOKS, 'Mountains'), above: '#FFE9D6', below: '#5A1A58' })} />,
  'layered-waves': () => <PictureThumb p={{ ...SOFT, colours: COLOURINGS[0].colours }} />,
  'wave-animation': () => <DividerThumb d={divider({ ...look(MOTION_LOOKS, 'Deep'), above: '#0A1230', below: '#1F8FA8' })} />,
  'slanted-section': () => <svg viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true" className="block size-full"><rect width="1600" height="900" fill="#F3EFE6" /><polygon points={corners({ ...SLANT, angle: 9 }, 1600, 170, 730).join(' ')} fill={BLUE} /></svg>,
  'torn-paper-edge': () => <DividerThumb d={{ ...RIP, below: '#2F5BD3' }} />,
  'drip-effect': () => <DividerThumb d={divider({ ...DRIP_LOOKS[0].set, below: '#FFF1F2' })} />,
  'blob-generator': () => <Middle className="bg-[#FFF4EC]"><Blob b={DEFAULTS.blob} name="thumb-blob" /></Middle>,
  'blob-image-mask': () => <Middle className="bg-[#EAF0FF]"><Blob b={STARTS['blob-image-mask'].blob} name="thumb-photo" /></Middle>,
  'animated-blob': () => <Middle className="bg-[#14122B]"><svg viewBox="0 0 600 600" overflow="visible" className="block size-full"><BlobShape b={{ ...STARTS['animated-blob'].blob, moves: false }} name="thumb-moving" />{blobsOf(MOVING, 4).slice(1).map((s, i) => <path key={i} d={closed(s)} fill="none" stroke="#FFFFFF" strokeOpacity={0.6 - i * 0.18} strokeWidth="5" />)}</svg></Middle>,
  'css-blob': () => <Middle className="bg-[#F4F1FF]"><span className="block size-full" style={{ borderRadius: radiusOf(RADIUS_LOOKS[0].set), background: 'linear-gradient(135deg, #7C5CFF, #D9269A)' }} /></Middle>,
};

const CODE = ['html', 'css', 'tailwind', 'react', 'svg'] as const;
const MAKERS: Record<string, () => ReactNode> = {
  'svg-wave-generator': () => <DividerMaker alone png looks={WAVE_LOOKS} name="a wave" ink="color of the wave" ground="color behind it" formats={['svg', 'html', 'css', 'tailwind', 'react']} />,
  'section-divider': () => <DividerMaker looks={DIVIDER_LOOKS} name="a section divider" ink="color of the shape" ground="color it reaches into" formats={[...CODE]} />,
  'layered-waves': () => <LayersMaker />,
  'wave-animation': () => <DividerMaker looks={MOTION_LOOKS} name="a moving wave" ink="color of the waves" ground="color behind them" formats={['html', 'react', 'svg']} />,
  'slanted-section': () => <SlantMaker start={SLANT} />,
  'torn-paper-edge': () => <DividerMaker alone png looks={TORN_LOOKS} name="a torn edge" ink="color of the paper" ground="color under it" formats={[...CODE]} />,
  'drip-effect': () => <DividerMaker alone png looks={DRIP_LOOKS} name="drips" ink="color of the drips" ground="color under them" formats={['svg', 'html', 'css', 'tailwind', 'react']} />,
  'blob-generator': () => <BlobMaker mode="colour" formats={['svg', 'css', 'tailwind']} />,
  'blob-image-mask': () => <BlobMaker mode="photo" formats={['css', 'tailwind', 'svg']} />,
  'animated-blob': () => <BlobMaker mode="moving" formats={['svg', 'css', 'tailwind']} />,
  'css-blob': () => <RadiusMaker looks={RADIUS_LOOKS} />,
};

/**
 * What moves on a page moves as soon as the page can be seen, and whoever wants less motion is only heard by its script,
 * seconds later on a weak network. Until then this holds it still.
 */
const STILL = `if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('main svg').forEach(function (svg) {
svg.pauseAnimations(); svg.querySelectorAll('g[style*="animation"]').forEach(function (g) { g.style.animationPlayState = 'paused'; }); })`;

/** One row of them, beginning after this one, so that each is linked from as many. */
const others = (p: PageCopy) => { const at = SHAPE_PAGES.indexOf(p); return [...SHAPE_PAGES.slice(at + 1), ...SHAPE_PAGES.slice(0, at)].slice(0, 4); };

export function ShapePageView({ page: p }: { page: PageCopy }) {
  const Parts = MORE[p.slug], start = STARTS[p.slug];
  return (
    <Maker start={start}>
      <TemplatePage
        tool={{ name: 'Waves and blobs', href: TOOL }} words={{ use: 'Go on in the full tool', more: 'More shapes', how: 'How to make it' }}
        open={(className, words) => <ToolLink className={className}>{words}</ToolLink>}
        slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq}
        media={<>{MAKERS[p.slug]()}{(start.divider.moves || start.blob.moves) && <script dangerouslySetInnerHTML={{ __html: STILL }} />}</>} tall
        others={others(p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <span aria-hidden="true" data-thumb={o.slug} className="block size-full">{THUMBS[o.slug]()}</span> }))}
      >
        <Parts />
      </TemplatePage>
    </Maker>
  );
}
