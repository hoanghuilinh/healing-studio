import type { CSSProperties, ReactNode } from 'react';
import { Code, Part, Table } from '@/components/page-parts';
import { TemplatePage } from '@/components/template-page';
import { GRADIENT_PAGES } from '@/data/css-gradient-pages';
import { BORDER_LOOKS, BUTTON_LOOKS, CSS_TO_CONVERT, MOTION_LOOKS, OVERLAY_LOOKS, STARTS, STEP_LOOK, TAILWIND_LOOKS, TEXT_LOOKS } from '@/data/gradient-looks';
import type { PageCopy } from '@/data/page-copy';
import { ratioText } from '@/engine/color';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { toCode } from '@/lib/share';
import { focusRing } from '@/lib/ui';
import { PAGE, imagesOf } from '@/tools/css-gradient/code';
import { converted } from '@/tools/css-gradient/convert-class';
import { colourAt, fit, solidFor, worst, type Gradient } from '@/tools/css-gradient/gradient';
import { borderStyle, textStyle } from '@/tools/css-gradient/look';
import { Maker, ToolLink } from '@/tools/css-gradient/maker-parts';
import { BorderMaker, ButtonMaker, ClassConverter, MotionMaker, OverlayMaker, StepsMaker, TailwindMaker, TextMaker } from '@/tools/css-gradient/makers';
import { READY, made } from '@/tools/css-gradient/ready';
import { DEFAULTS } from '@/tools/css-gradient/settings';
import { MODES, imageOf, toolGradient, type Mode } from '@/tools/css-gradient/tailwind';

const TOOL = '/tools/css-gradient', PICTURE = 'url(/tools/sample-landscape.svg)';
const ogOf = (p: PageCopy) => `/og/css-gradient-${p.slug}.jpg`;
export const gradientMetadata = (p: PageCopy) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

/* ---------- pieces ---------- */

const now = (g: Gradient) => imagesOf(g).now;
const V = ({ children }: { children: ReactNode }) => <span className="font-mono text-xs whitespace-nowrap select-all">{children}</span>;
const ring = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]';

/** One thing that goes wrong: how it looks, how it looks put right, and what to write. Both are drawn by the reader's own browser. */
function Case({ title, text, wrong, right, labels = ['Wrong', 'Right'], code }: { title: string; text: string; wrong: ReactNode; right: ReactNode; labels?: [string, string]; code: string }) {
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div aria-hidden="true" className="grid grid-cols-2 gap-2">
        {[wrong, right].map((node, i) => (
          <div key={labels[i]} className="flex min-w-0 flex-col gap-1.5">
            <div className="grid h-28 content-center overflow-clip rounded-lg bg-white px-3 text-[#17141F] shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]">{node}</div>
            <span className="text-xs text-muted-foreground">{labels[i]}</span>
          </div>
        ))}
      </div>
      <h3 className="font-semibold tracking-tight">{title}</h3>
      <p className="text-sm text-muted-foreground">{text}</p>
      <Code label={`${title}: the code`} className="mt-auto max-h-56">{code}</Code>
    </li>
  );
}
const Cases = ({ children }: { children: ReactNode }) => <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</ul>;

/* ---------- what each page has besides its maker, steps and questions ---------- */

const WORDS = made('#2F5CFA #DF34C6 #FEA92F', { angle: 90 }), clip = textStyle(now(WORDS)), big = 'text-2xl font-bold tracking-tight sm:text-3xl';
const RINGED = made('#FEA92F #DF34C6 #2F5CFA #FEA92F', { shape: 'conic', angle: 0 }), LINE = made('#2F5CFA #DF34C6 #FEA92F');
const SHADE = OVERLAY_LOOKS[0].set, FLAT = 'linear-gradient(rgb(0 0 0 / 0.54), rgb(0 0 0 / 0.54))';
const LAYERS: [string, string][] = [['Black', '#000000'], ['Near-black', '#18181B'], ['Navy', '#0B1030'], ['Plum', '#3B0A45'], ['Pine', '#00271C'], ['Violet', '#4B1BB5'], ['Blue', '#1D4ED8'], ['Red', '#B91C1C']];

/** The ready gradients of the tool, each as much darker as white words need. */
const FOR_WHITE = [...READY[0].list, ...READY[2].list].filter((r) => !['Lime fizz', 'High noon', 'Coal', 'Garnet'].includes(r.name)).map(({ name, set }) => ({ name, set: fit(set, '#FFFFFF', 4.5) }));

const BLEND_NOTES: Record<Mode, string> = {
  '': 'Even steps, blended in OKLab. This is what version 4 does by itself.', oklch: 'Round the color wheel by the short way. Strong colors in between, sometimes one you did not ask for.', srgb: 'As in version 3 and in every browser before 2023. Opposite colors turn gray halfway.',
  hsl: 'Round the color wheel of design programs. Loud, and uneven in lightness.', longer: 'The long way round the wheel. Every other color comes by on the way.',
};
const BLUE_TO_YELLOW = { shape: 'linear', side: 'r', colours: ['blue-600', 'yellow-400'], text: false } as const;

const box = (inside: ReactNode, style: CSSProperties, line?: CSSProperties) => (
  <span aria-hidden="true" className="relative grid h-11 w-28 place-items-center text-xs" style={style}>{line && <span className="absolute inset-0 rounded-[inherit]" style={line} />}{inside}</span>
);
const solid = borderStyle(now(LINE), { line: 3, radius: 12, hollow: false }, 'var(--background)').box, hollow = borderStyle(now(LINE), { line: 3, radius: 12, hollow: true }, '');

const MORE: Record<string, () => ReactNode> = {
  'gradient-text': () => (
    <Part title="Five ways it goes wrong" note="Each of these is drawn by your own browser, so what you see here is what your visitors would see.">
      <Cases>
        <Case
          title="The colors run on past the words" text="A heading is as wide as its column, and so is its background. Short words get the first color and little else. A span is as wide as the words."
          wrong={<p className={big} style={clip}>Hello</p>} right={<p className={big}><span style={clip}>Hello</span></p>}
          code={'<h1><span class="gradient-text">Hello</span></h1>\n'}
        />
        <Case
          title="A colored block, and no words" text="The shorthand background sets background-clip back to the whole box. The clip has to come after it."
          wrong={<p className={big}><span style={{ background: now(WORDS), color: 'transparent' }}>Hello</span></p>} right={<p className={big}><span style={clip}>Hello</span></p>}
          code={'background: linear-gradient(…);\n-webkit-background-clip: text;\nbackground-clip: text;\ncolor: transparent;\n'}
        />
        <Case
          title="Letters lose their feet" text="With a tight line height, g and y reach out of the box, and there is no background out there. Give a block some room below, or put the class on a span."
          wrong={<p className={`${big} !leading-[0.8]`} style={clip}>Typography</p>} right={<p className={`${big} !leading-[0.8] pb-[0.2em]`} style={clip}>Typography</p>}
          code={'.title {\n  line-height: 0.8;\n  padding-bottom: 0.2em;\n}\n'}
        />
        <Case
          title="The shadow shows through" text="text-shadow lies behind the letters, and these are see-through. A filter takes the letters as they are, colors and all, and puts the shadow behind that."
          wrong={<p className={big}><span className="inline-block" style={{ ...clip, textShadow: '0 3px 4px rgb(0 0 0 / 0.55)' }}>Hello</span></p>} right={<p className={big}><span className="inline-block" style={{ ...clip, filter: 'drop-shadow(0 3px 3px rgb(0 0 0 / 0.35))' }}>Hello</span></p>}
          code={'.gradient-text {\n  display: inline-block;\n  filter: drop-shadow(0 3px 3px rgb(0 0 0 / 35%));\n}\n'}
        />
        <Case
          title="Two lines share one gradient" text="Over two lines the second goes on where the first ended. With clone, each line gets all of the colors."
          wrong={<p className={`${big} !text-xl !leading-tight sm:!text-2xl`}><span style={clip}>One line and then another</span></p>} right={<p className={`${big} !text-xl !leading-tight sm:!text-2xl`}><span style={{ ...clip, WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone' }}>One line and then another</span></p>}
          labels={['As it comes', 'With clone']}
          code={'.gradient-text {\n  -webkit-box-decoration-break: clone;\n  box-decoration-break: clone;\n}\n'}
        />
        <li className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <h3 className="font-semibold tracking-tight">And smaller ones</h3>
          <ul className="flex list-disc flex-col gap-2.5 pl-5 text-sm text-muted-foreground marker:text-foreground">
            <li>In Safari, an element inside the words with display: inline-block is not there at all. Leave the inside inline.</li>
            <li>In Firefox, an underline is as see-through as the text. Set text-decoration-color on links.</li>
            <li>On paper and in high contrast mode backgrounds are left out, and the words go with them. The code above puts them back.</li>
            <li>An emoji becomes a colored shape. It needs a span of its own, with a color.</li>
          </ul>
        </li>
      </Cases>
    </Part>
  ),
  'gradient-border': () => (
    <>
      <Part title="Four ways to do it" note="Drawn by your browser. In one that does not know border-area yet, that row falls back on the first way.">
        <Table
          label="Four ways to make a gradient border" heads={['Way', 'Looks like', 'Round corners', 'See-through', 'Good for', 'Browsers']}
          rows={[
            ['Two backgrounds', box('Aa', solid), 'Yes', 'No', 'Nearly everything, inputs too', 'All of them'],
            ['A mask', box('Aa', hollow.box, hollow.ring), 'Yes', 'Yes', 'On photos and patterns', 'All since 2023, older ones with -webkit-'],
            ['border-area', <span key="b" className="contents"><style>{`.new-border{border:3px solid transparent;border-radius:12px;background:linear-gradient(var(--background),var(--background)) padding-box,${now(LINE)} border-box}@supports (background-clip:border-area){.new-border{background:${now(LINE)} border-area}}`}</style><span aria-hidden="true" className="new-border grid h-11 w-28 place-items-center text-xs">Aa</span></span>, 'Yes', 'Yes', 'Dashed and dotted borders', 'Safari 18.2, Chrome and Edge 150, Firefox 162'],
            ['border-image', box('Aa', { border: '3px solid', borderRadius: 12, borderImage: `${now(LINE)} 1` }), 'No', 'Yes', 'A line on one side', 'All of them'],
          ].map((row) => row.map((cell, i) => (i > 1 ? <span key={i} className="block min-w-24">{cell}</span> : cell)))}
        />
      </Part>
      <Part title="The short way, now in every browser" note="Since December 2026 the newest version of each browser can cut a background to the border. Older ones need the way above, so ask first.">
        <Code label="A gradient border with border-area">{`.card {
  border: 2px dashed transparent;
  border-radius: 16px;
}
@supports (background-clip: border-area) {
  .card { background: linear-gradient(135deg, #2f5cfa, #df34c6, #fea92f) border-area; }
}
`}</Code>
      </Part>
      <Part title="On one side, or round a picture">
        <Cases>
          <li className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4">
            <p className="text-lg font-semibold tracking-tight" style={{ borderBottom: '3px solid', borderImage: `${now({ ...LINE, angle: 90 })} 1`, paddingBottom: 8 }}>A line under a title</p>
            <p className="text-sm text-muted-foreground">There are no corners here, so border-image will do.</p>
            <Code label="A gradient line on one side" className="mt-auto">{`.title {
  border-bottom: 3px solid;
  border-image: linear-gradient(90deg, #2f5cfa, #df34c6, #fea92f) 1;
}
`}</Code>
          </li>
          <li className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4">
            <span aria-hidden="true" className="flex items-center gap-3">
              <span className="size-16 rounded-full p-[3px]" style={{ background: now(RINGED) }}><span className="block size-full rounded-full border-3 border-card bg-cover bg-center" style={{ backgroundImage: PICTURE }} /></span>
              <span className="size-11 rounded-full p-0.5" style={{ background: now(RINGED) }}><span className="block size-full rounded-full border-2 border-card bg-cover bg-center" style={{ backgroundImage: PICTURE }} /></span>
            </span>
            <p className="text-sm text-muted-foreground">A conic gradient goes round the middle. It ends in the color it starts with, so there is no edge.</p>
            <Code label="A gradient ring round a picture" className="mt-auto">{`.ring {
  padding: 3px;
  border-radius: 50%;
  background: conic-gradient(#fea92f, #df34c6, #2f5cfa, #fea92f);
}
.ring img {
  display: block;
  border: 3px solid white; /* your page */
  border-radius: 50%;
}
`}</Code>
          </li>
        </Cases>
      </Part>
    </>
  ),
  'tailwind-gradient': () => (
    <>
      <Part title="Version 3 and version 4" note="What each class is called now. The old names of the first two rows still work in version 4.">
        <Table label="Gradient classes in version 3 and 4 of Tailwind" heads={['Version 3', 'Version 4', 'What it does']} rows={[
          [<V key="a">bg-gradient-to-r</V>, <V key="b">bg-linear-to-r</V>, 'Straight, to one side'],
          [<V key="a">bg-gradient-to-br</V>, <V key="b">bg-linear-to-br</V>, 'Straight, to a corner'],
          [<V key="a">bg-[linear-gradient(25deg,…)]</V>, <V key="b">bg-linear-25</V>, 'At any angle'],
          [<V key="a">bg-[radial-gradient(…)]</V>, <V key="b">bg-radial</V>, 'From the middle outwards'],
          [<V key="a">bg-[radial-gradient(at_25%_25%,…)]</V>, <V key="b">bg-radial-[at_25%_25%]</V>, 'From a place of your own'],
          [<V key="a">bg-[conic-gradient(…)]</V>, <V key="b">bg-conic, bg-conic-180</V>, 'Round the middle'],
          ['Blended in sRGB', <V key="b">bg-linear-to-r/srgb</V>, 'Brings back the old look'],
          ['A variant such as dark:from-sky-500 lets go of via and to', <V key="b">dark:via-none</V>, 'They stay now. This takes the middle one out'],
        ].map((row) => row.map((cell, i) => (typeof cell === 'string' ? <span key={i} className="block min-w-32">{cell}</span> : cell)))} />
      </Part>
      <Part title="The same two colors, five blends" note="From blue-600 to yellow-400. What stands after the slash says how the colors meet.">
        <ul className="flex flex-col gap-4">
          {MODES.map((m) => (
            <li key={m.id} className="flex flex-col gap-2">
              <span aria-hidden="true" className={`h-14 rounded-xl ${ring}`} style={{ background: imageOf({ ...BLUE_TO_YELLOW, colours: [...BLUE_TO_YELLOW.colours], mode: m.id }) }} />
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><V>{`bg-linear-to-r${m.id && `/${m.id}`}`}</V><span className="text-sm text-muted-foreground">{BLEND_NOTES[m.id]}</span></span>
            </li>
          ))}
        </ul>
      </Part>
      <Part title="Colors that fade under the pointer" note="New in version 4: the browser knows that these are colors, so transition-colors works on them. In plain CSS and in version 3 a gradient jumps. On a phone, press and hold.">
        <span className="mb-4 flex flex-wrap items-center gap-4">
          <button type="button" className={`cursor-pointer rounded-full bg-linear-to-r from-violet-600 to-pink-600 px-6 py-3 font-semibold text-white transition-colors duration-500 hover:from-blue-600 hover:to-violet-600 active:from-blue-700 active:to-violet-700 ${focusRing}`}>Point at me</button>
        </span>
        <Code label="A Tailwind gradient that fades">{`<button class="rounded-full bg-linear-to-r from-violet-600 to-pink-600 px-6 py-3
  font-semibold text-white transition-colors duration-500
  hover:from-blue-600 hover:to-violet-600
  active:from-blue-700 active:to-violet-700">
  Point at me
</button>
`}</Code>
      </Part>
      <Part title="More than three colors" note="All of it in one class, or a class of your own in the CSS file. Both work with md:, hover: and dark:.">
        <Code label="Five colors in Tailwind">{`<div class="bg-[linear-gradient(90deg_in_oklab,var(--color-sky-400),var(--color-indigo-500),var(--color-fuchsia-500),var(--color-rose-500),var(--color-amber-400))]">

/* or in your CSS file, for class="sunset" */
@utility sunset {
  background-image: linear-gradient(90deg in oklab,
    var(--color-sky-400), var(--color-indigo-500), var(--color-fuchsia-500),
    var(--color-rose-500), var(--color-amber-400));
}
`}</Code>
      </Part>
    </>
  ),
  'image-overlay': () => (
    <>
      <Part title="How dark it has to be" note="How solid a layer of each color must be where white words stand, so that they can be read on any photo, even a white one.">
        <Table label="How solid an overlay has to be for white text" heads={['Color', 'Large text, 3:1', 'All text, 4.5:1', 'Strictest, 7:1']} rows={LAYERS.map(([name, hex]) => [
          <span key="n" className="flex items-center gap-2"><span aria-hidden="true" className={`size-5 flex-none rounded-full ${ring}`} style={{ background: hex }} />{name}<span className="font-mono text-xs font-normal text-muted-foreground max-sm:hidden">{hex}</span></span>,
          ...[3, 4.5, 7].map((need) => { const v = solidFor(hex, need); return v === null ? <span key={need} className="text-muted-foreground">Too light</span> : <V key={need}>{v}%</V>; }),
        ])} />
      </Part>
      <Part title="A gradient or a flat layer?" note="The words are as easy to read on both. The gradient is dark only where they stand.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[['Flat, 54% black everywhere', FLAT], ['A gradient from below', now(SHADE)]].map(([name, image]) => (
            <figure key={name} className="flex flex-col gap-2">
              <div aria-hidden="true" className="flex aspect-video items-end overflow-clip rounded-2xl bg-cover bg-center p-4 text-white" style={{ backgroundImage: `${image}, ${PICTURE}` }}><span className="text-2xl font-semibold tracking-tight">A quiet morning</span></div>
              <figcaption className="text-sm text-muted-foreground">{name}</figcaption>
            </figure>
          ))}
        </div>
      </Part>
      <Part title="Two ways to put it there" note="With an element of its own the photo stays an image: it can have words for screen readers, load late and be found in a search. One background is shorter, for a photo that is only decoration.">
        <Cases>
          <li className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <h3 className="font-semibold tracking-tight">Between the photo and the words</h3>
            <Code label="An overlay as an element of its own" className="max-h-none">{`<div class="cover">
  <img src="photo.jpg" alt="A lake at dawn">
  <div class="photo-shade"></div>
  <h2>A quiet morning</h2>
</div>

.cover { position: relative; color: white; }
.cover img { display: block; width: 100%; }
.cover h2 { position: absolute; left: 24px; bottom: 24px; }
`}</Code>
          </li>
          <li className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <h3 className="font-semibold tracking-tight">Photo and overlay in one background</h3>
            <Code label="An overlay in the background of a box" className="max-h-none">{`.cover {
  display: grid;
  align-items: end;
  aspect-ratio: 16 / 9;
  padding: 24px;
  color: white;
  /* The first one lies on top. */
  background:
    linear-gradient(0deg, rgb(0 0 0 / 70%), transparent 70%),
    url(photo.jpg) center / cover;
}
`}</Code>
          </li>
        </Cases>
      </Part>
    </>
  ),
  'gradient-button': () => (
    <>
      <Part title="Gradients that carry white words" note="White reaches 4.5:1 on every one of them, at the palest place. Press one to open it in the tool.">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {FOR_WHITE.map((r) => (
            <li key={r.name}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}#s=${toCode({ ...DEFAULTS, main: r.set, words: r.name })}`} className={`flex h-full flex-col gap-2 rounded-2xl p-1 ${focusRing}`}>
                <span className="grid h-12 place-items-center rounded-full px-3 text-sm font-semibold text-white" style={{ background: now(r.set) }}>{r.name}</span>
                <span className="px-2 text-center font-mono text-[0.6875rem] leading-snug text-muted-foreground">{r.set.stops.map((s) => s.hex.toLowerCase()).join(' ')}<br />{ratioText(worst(r.set, '#FFFFFF'))}</span>
              </a>
            </li>
          ))}
        </ul>
      </Part>
      <Part title="Why it jumps, and what does not" note="Point at both, or press and hold them. The left one changes at once, although its CSS asks for half a second.">
        <style>{`.jumps,.slides{padding:.75em 1.5em;border-radius:99px;color:#fff;font-weight:600}.jumps{background:linear-gradient(90deg,#7920f1,#da1191);transition:background .5s}.jumps:is(:hover,:active){background:linear-gradient(90deg,#0973c5,#048064)}.slides{background:linear-gradient(90deg,#7920f1,#da1191,#7920f1) 0 0/200% 100%;transition:background-position .5s}.slides:is(:hover,:active){background-position:100% 0}`}</style>
        <div className="mb-4 flex flex-wrap gap-4"><button type="button" className={`jumps ${focusRing}`}>This one jumps</button><button type="button" className={`slides ${focusRing}`}>This one slides</button></div>
        <Code label="Colors of a gradient that change slowly">{`/* The colors themselves can change slowly too, once the browser knows that they are colors.
   Chrome and Edge from 85, Safari from 16.4, Firefox from 128. */
@property --from { syntax: "<color>"; inherits: false; initial-value: #7920f1; }
@property --to { syntax: "<color>"; inherits: false; initial-value: #da1191; }

.button {
  background: linear-gradient(90deg, var(--from), var(--to));
  transition: --from 0.4s, --to 0.4s;
}
@media (hover: hover) {
  .button:hover { --from: #0973c5; --to: #048064; }
}
`}</Code>
      </Part>
    </>
  ),
  'animated-gradient': () => (
    <>
      <Part title="What each way costs" note="Counted in Chrome, on a box of 1280 by 800 pixels. In a card none of it matters. Across a whole screen it does, most of all on a phone.">
        <Table label="Ways to move a gradient" heads={['Way', 'In any direction', 'Without an edge', 'Painted anew']} rows={[
          ['Moving background-position, back and forth', 'Yes', 'It turns round', '60 times a second'],
          ['Moving background-position, round and round', 'Straight only', 'Yes', '60 times a second'],
          ['Turning an angle with @property', 'All of them', 'Yes', '60 times a second'],
          ['Moving a layer with transform', 'Straight only', 'Yes', 'Never'],
        ].map((row) => row.map((cell, i) => <span key={i} className="block min-w-24">{cell}</span>))} />
      </Part>
      <Part title="Behind a whole page: move a layer" note="A pseudo-element twice as wide as the box carries the gradient, and transform moves it. The browser paints it once and only shifts the picture.">
        <Code label="A moving gradient for a large area">{`.hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}
.hero::before {
  content: "";
  position: absolute;
  inset: 0 -100% 0 0;
  z-index: -1;
  background: linear-gradient(90deg, #1d1b4e, #83297e, #ec6d3d, #1d1b4e) 0 0 / 50% 100%;
}
@media (prefers-reduced-motion: no-preference) {
  .hero::before { animation: pass 20s linear infinite; }
}
@keyframes pass {
  to { transform: translateX(-50%); }
}
`}</Code>
      </Part>
      <Part title="Let people stop it" note="WCAG 2.2 asks for this when something moves by itself for more than five seconds beside other content (2.2.2). A button and one line are enough.">
        <Code label="A button that stops the movement">{`<button type="button" aria-pressed="false" onclick="
  const still = this.ariaPressed !== 'true';
  this.ariaPressed = still;
  document.querySelector('.moving-gradient').style.animationPlayState = still ? 'paused' : 'running';
">Stop the movement</button>
`}</Code>
      </Part>
    </>
  ),
  'css-gradient-to-tailwind': () => (
    <Part title="Which part becomes which class" note="For version 4. The first class says shape and direction, the others each a color or its place.">
      <Table label="CSS gradients and the classes for them" heads={['In CSS', 'In Tailwind', 'Good to know']} rows={[
        [<V key="a">to right</V>, <V key="b">bg-linear-to-r</V>, 'Corners too: to-tr, to-br, to-bl, to-tl'],
        [<V key="a">135deg</V>, <V key="b">bg-linear-135</V>, 'Any whole number. Others in brackets'],
        [<V key="a">circle at 25% 25%</V>, <V key="b">bg-radial-[circle_at_25%_25%]</V>, 'An underscore stands for a space'],
        [<V key="a">from 90deg</V>, <V key="b">bg-conic-90</V>, 'Where a conic gradient starts'],
        [<V key="a">in oklch</V>, <V key="b">bg-linear-to-r/oklch</V>, 'Without it, version 4 blends in OKLab'],
        ['Nothing, with hex colors', <V key="b">bg-linear-to-r/srgb</V>, 'How browsers blend when nothing is said'],
        [<V key="a">#7c3aed 10%</V>, <V key="b">from-[#7c3aed] from-10%</V>, 'Color and place are two classes'],
        [<V key="a">rgb(0 0 0 / 50%)</V>, <V key="b">from-black/50</V>, 'What stands after the slash is how solid it is'],
        [<V key="a">transparent</V>, <V key="b">to-transparent</V>, 'Blended in OKLab it leaves no gray edge'],
      ].map((row) => row.map((cell, i) => (typeof cell === 'string' ? <span key={i} className="block min-w-40">{cell}</span> : cell)))} />
    </Part>
  ),
  'color-steps': () => {
    const g = STEP_LOOK;
    return (
      <>
        <Part title="The same two colors, blended three ways" note="Nine steps each. Look at the middle one.">
          <ul className="flex flex-col gap-4">
            {([['srgb', 'Classic, in sRGB. The average of the numbers, which looks a little too dark in the middle.'], ['oklab', 'Even, in OKLab. Each step looks as large as the one before. Opposite colors meet in gray.'], ['oklch', 'Vivid, in OKLCH. It goes round the color wheel, and passes the colors in between.']] as const).map(([blend, text]) => (
              <li key={blend} className="flex flex-col gap-2">
                <span aria-hidden="true" className="flex h-14 overflow-clip rounded-xl">{Array.from({ length: 9 }, (_, i) => <span key={i} className="flex-1" style={{ background: colourAt({ ...g, blend }, i * 12.5).hex }} />)}</span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </li>
            ))}
          </ul>
        </Part>
        <Part title="In your own code" note="Without a library. It mixes two hex colors in OKLab, 0 is the first and 1 the second.">
          <Code label="A function that mixes two colors in OKLab">{MIX}</Code>
        </Part>
      </>
    );
  },
};

const MIX = `const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

function toLab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function toHex([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(Math.min(1, Math.max(0, toGamma(v))) * 255).toString(16).padStart(2, '0')).join('');
}

const mix = (from, to, t) => {
  const a = toLab(from), b = toLab(to);
  return toHex(a.map((v, i) => v + (b[i] - v) * t));
};

// Seven colors from blue to orange, with both ends
const colors = Array.from({ length: 7 }, (_, i) => mix('#0d7dd4', '#fea92f', i / 6));
`;

/* ---------- pictures ---------- */

/** For the links between the pages. Measured by the width of its frame, so that a share card can show it large. */
const THUMBS: Record<string, () => ReactNode> = {
  'gradient-text': () => <Frame className="bg-white font-bold" size={26}><span style={clip}>Glow</span></Frame>,
  'gradient-border': () => <Frame style={{ background: PAGE.dark, color: '#fff' }} size={10}><span className="px-[1.6em] py-[0.9em] font-semibold" style={{ border: '0.32em solid transparent', borderRadius: '1.6em', background: `linear-gradient(${PAGE.dark}, ${PAGE.dark}) padding-box, ${now(LINE)} border-box` }}>Pro plan</span></Frame>,
  'tailwind-gradient': () => <Frame style={{ background: imageOf(TAILWIND_LOOKS[5].set) }} size={8.4}><span className="font-mono font-semibold text-white">bg-linear-to-r</span></Frame>,
  'image-overlay': () => <Frame className="bg-cover bg-center text-white" style={{ backgroundImage: `${now(SHADE)}, ${PICTURE}` }} size={11}><span className="absolute bottom-[0.6em] left-[0.7em] font-semibold tracking-tight">Words on a photo</span></Frame>,
  'gradient-button': () => <Frame className="bg-white" size={10}><span className="rounded-full px-[1.6em] py-[0.75em] font-semibold text-white" style={{ background: now(BUTTON_LOOKS[0].set) }}>Get started</span></Frame>,
  'animated-gradient': () => <Frame className="font-semibold text-white" style={{ background: now(MOTION_LOOKS[0].set) }} size={17}>Moving</Frame>,
  'css-gradient-to-tailwind': () => <Frame style={{ background: '#18181B', color: '#F4F4F5' }} size={6.4}><span className="flex flex-col gap-[0.9em] font-mono"><span>linear-gradient(90deg, …)</span><span className="rounded-[0.6em] px-[0.8em] py-[0.6em] text-white" style={{ background: imageOf(TAILWIND_LOOKS[0].set) }}>bg-linear-to-r from-…</span></span></Frame>,
  'color-steps': () => <span className="flex size-full">{Array.from({ length: 7 }, (_, i) => <span key={i} className="flex-1" style={{ background: colourAt(STEP_LOOK, (i * 100) / 6).hex }} />)}</span>,
};
function Frame({ size, className = '', style, children }: { size: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return <span className="@container block size-full"><span className={`relative grid size-full place-items-center tracking-tight whitespace-nowrap ${className}`} style={{ ...style, fontSize: `${size}cqw`, lineHeight: 1.15 }}>{children}</span></span>;
}

/** What the page starts with where that is read from CSS. */
function first() {
  const found = converted(CSS_TO_CONVERT);
  if ('problem' in found) throw new Error(found.problem);
  return found;
}
const startOf = (slug: string) => STARTS[slug] ?? { ...DEFAULTS, use: 'background' as const, main: slug === 'tailwind-gradient' ? toolGradient(TAILWIND_LOOKS[0].set) : first().gradient, words: '' };
const MAKERS: Record<string, () => ReactNode> = {
  'gradient-text': () => <TextMaker looks={TEXT_LOOKS} />,
  'gradient-border': () => <BorderMaker looks={BORDER_LOOKS} />,
  'tailwind-gradient': () => <TailwindMaker looks={TAILWIND_LOOKS} />,
  'image-overlay': () => <OverlayMaker looks={OVERLAY_LOOKS} />,
  'gradient-button': () => <ButtonMaker looks={BUTTON_LOOKS} />,
  'animated-gradient': () => <MotionMaker looks={MOTION_LOOKS} />,
  'css-gradient-to-tailwind': () => <ClassConverter text={CSS_TO_CONVERT} first={first()} />,
  'color-steps': () => <StepsMaker />,
};

/** One row of them, beginning after this one, so that each is linked from as many. */
const others = (p: PageCopy) => { const at = GRADIENT_PAGES.indexOf(p); return [...GRADIENT_PAGES.slice(at + 1), ...GRADIENT_PAGES.slice(0, at)].slice(0, 4); };

export function GradientPageView({ page: p }: { page: PageCopy }) {
  return (
    <Maker start={startOf(p.slug)}>
      <TemplatePage
        tool={{ name: 'CSS gradient', href: TOOL }} words={{ use: 'Go on in the full tool', more: 'More for gradients', how: 'How to make it' }}
        open={(className, words) => <ToolLink className={className}>{words}</ToolLink>}
        slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq}
        media={MAKERS[p.slug]()} tall
        others={others(p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <span aria-hidden="true" data-thumb={o.slug} className="block size-full">{THUMBS[o.slug]()}</span> }))}
      >
        {MORE[p.slug]()}
      </TemplatePage>
    </Maker>
  );
}
