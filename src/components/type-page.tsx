import type { CSSProperties, ReactNode } from 'react';
import { Code } from '@/components/page-code';
import { Part, Table } from '@/components/page-parts';
import { TemplatePage } from '@/components/template-page';
import { TYPE_PAGES, type TypePage } from '@/data/type-pages';
import {
  BROWSER_HEADINGS, IOS_SIZES, IOS_STYLES, MATERIAL_STYLES, STYLESHEETS, TAILWIND_BREAKPOINTS, TAILWIND_CONTAINERS, TAILWIND_LEADING, TAILWIND_TEXT, TAILWIND_TRACKING, TAILWIND_WEIGHTS,
} from '@/data/type-systems';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { ClampMaker } from '@/tools/type-scale/clamp-maker';
import { CssConverter } from '@/tools/type-scale/css-converter';
import { typeCode } from '@/tools/type-scale/export';
import { LineHeightMaker } from '@/tools/type-scale/line-height-maker';
import { RATIOS, clampOf, pxText, rem, rolesOf, sizeAt, sizeCss, stepsOf } from '@/tools/type-scale/scale';
import { ScaleMaker } from '@/tools/type-scale/scale-maker';
import { DEFAULTS, PRESETS } from '@/tools/type-scale/settings';
import { SizeFinder } from '@/tools/type-scale/size-finder';
import { SpacingMaker } from '@/tools/type-scale/spacing-maker';
import { UnitConverter } from '@/tools/type-scale/unit-converter';
import { onGrid } from '@/tools/type-scale/units';

const TOOL = '/tools/type-scale';
const ogOf = (p: TypePage) => `/og/type-scale-${p.slug}.jpg`;

export const typeMetadata = (p: TypePage) => pageMetadata({ path: `${TOOL}/${p.slug}`, title: p.title, description: p.description, image: ogOf(p), alt: p.title });

/* ---------- pieces ---------- */

/** A value to copy: one press selects all of it. */
const V = ({ children, long = false }: { children: ReactNode; /** May take more than one line, in a sentence on a phone. */ long?: boolean }) => <span translate="no" className={`font-mono text-xs select-all ${long ? 'break-words' : 'whitespace-nowrap'}`}>{children}</span>;
const None = () => <span className="text-xs text-muted-foreground">None</span>;
const px = (v: number) => `${+v.toFixed(2) + 0}px`;
const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);
const range = (from: number, to: number, step = 1) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => +(from + i * step).toFixed(4));

const textClass = (size: number) => { const t = TAILWIND_TEXT.find(([, r]) => r * 16 === size); return t ? <V>text-{t[0]}</V> : <None />; };
/** Tailwind counts space in steps of 4px, quarters included. */
const spaceClass = (size: number) => <V>{size === 1 ? 'p-px' : `p-${size / 4}`}</V>;

/** Lines of text in the sizes of a system, as large as they are. */
function Specimen({ label, lines, family, className = '' }: { label: string; lines: { name: string; style: CSSProperties }[]; family?: string; className?: string }) {
  return (
    <div role="img" aria-label={label} className={`flex min-w-0 flex-col gap-1.5 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5 ${className}`} style={{ fontFamily: family }}>
      {lines.map((l) => <span key={l.name} aria-hidden="true" className="flex-none whitespace-nowrap" style={l.style}>{l.name}</span>)}
    </div>
  );
}
const scaleLines = (id: string, end: 'small' | 'large') => {
  const s = PRESETS.find((p) => p.id === id)!.set, steps = stepsOf(s), roles = rolesOf(s);
  return (['h1', 'h2', 'h3', 'h4'] as const).map((tag) => ({ tag, step: steps.find((x) => x.step === roles[tag])! })).map(({ tag, step }) => ({ tag, step, size: step[end] }));
};

/* ---------- what each page has besides its steps and questions ---------- */

const PIXELS = [1, 2, 4, 6, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48, 56, 60, 64, 72, 80, 96, 128];
const REMS = [0.0625, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.8125, 0.875, 0.9375, 1, 1.0625, 1.125, 1.25, 1.375, 1.5, 1.75, 1.875, 2, 2.25, 2.5, 3, 3.5, 3.75, 4, 4.5, 5, 6, 8];
const POINTS = [6, 7, 8, 9, 10, 10.5, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 48, 54, 60, 72];
const AROUND = [14, 16, 18, 20, 24];
const PAIRS: [number, number][] = [[16, 18], [16, 20], [18, 24], [20, 28], [24, 32], [28, 40], [32, 48], [36, 56], [40, 64], [48, 80]];
const WIDTHS = [360, 768, 1024, 1280];
const website = PRESETS[0].set;

const GOOD_FOR: Record<string, string> = {
  '1.067': 'Tables and very dense screens. Many steps look alike.', '1.125': 'Apps, dashboards, documentation.', '1.2': 'Websites with a lot of text, and phones.', '1.25': 'Most websites. A good first try.',
  '1.333': 'Blogs, marketing pages, slides.', '1.414': 'Pages with few words. Every second step doubles the size.', '1.5': 'Covers, posters, portfolios.', '1.618': 'One large title and little else.',
};
/** Inter’s own rule for letter spacing, in em, as published by its designer. */
const interAt = (size: number) => +(-0.0223 + 0.185 * Math.exp(-0.1745 * size)).toFixed(3) + 0;

/** One line for each text on the page, so that what is pasted counts how often each size is used. */
const SIZES_OF_A_PAGE = `copy([...document.querySelectorAll('body *')]
  .filter((el) => el.checkVisibility() && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()))
  .map((el) => \`font-size: \${getComputedStyle(el).fontSize};\`)
  .join('\\n'))
`;

const MORE: Record<string, () => ReactNode> = {
  'px-to-rem': () => (
    <>
      <Part title="A whole stylesheet" note="Paste a file and copy it back in rem. It is worked out in your browser and sent nowhere."><CssConverter to="rem" /></Part>
      <Part title="Common sizes in rem" note="With the text size of the browser at 16px. Press a value to select it. The last two columns are the classes of Tailwind CSS 4.">
        <Table label="Pixels in rem" heads={['Pixels', 'REM', 'Text in Tailwind', 'Space in Tailwind']} rows={PIXELS.map((v) => [`${v}px`, <V key="r">{rem(v)}</V>, textClass(v), spaceClass(v)])} />
      </Part>
      <Part title="Let the code divide" note="The size from the design file stays readable, and nobody has to do the sum.">
        <Code label="Pixels to rem in code">{`/* CSS */
.title { font-size: calc(24rem / 16); }

// Sass
@use "sass:math";
@function rem($px) { @return math.div($px, 16) * 1rem; }
.title { font-size: rem(24); }

// JavaScript
const rem = (px) => \`\${px / 16}rem\`;
`}</Code>
      </Part>
    </>
  ),
  'rem-to-px': () => (
    <>
      <Part title="A whole stylesheet" note="For a design file, an email or an old browser. It is worked out in your browser and sent nowhere."><CssConverter to="px" /></Part>
      <Part title="Text and space" note="With the text size of the browser at 16px, and the classes of Tailwind CSS 4 that have the same size.">
        <Table label="REM in pixels" heads={['REM', 'Pixels', 'Text in Tailwind', 'Space in Tailwind']} rows={REMS.map((v) => [`${v}rem`, <V key="p">{px(v * 16)}</V>, textClass(v * 16), spaceClass(v * 16)])} />
      </Part>
      <Part title="Widths" note="The widths of Tailwind CSS 4: boxes such as max-w-md, and the screens where md: and the others begin.">
        <Table label="Widths in rem and pixels" heads={['REM', 'Pixels', 'Box', 'Screen']} rows={[...new Set([...TAILWIND_CONTAINERS, ...TAILWIND_BREAKPOINTS].map(([, v]) => v))].sort((a, b) => a - b).map((v) => {
          const box = TAILWIND_CONTAINERS.find(([, r]) => r === v), screen = TAILWIND_BREAKPOINTS.find(([, r]) => r === v);
          return [`${v}rem`, <V key="p">{v * 16}px</V>, box ? <V key="b">max-w-{box[0]}</V> : <None key="b" />, screen ? <V key="s">{screen[0]}:</V> : <None key="s" />];
        })} />
      </Part>
    </>
  ),
  'px-to-em': () => (
    <>
      <Part title="Pixels in em" note="Each column is the size of the text around it.">
        <Table label="Pixels in em for text of five sizes" heads={['Pixels', ...AROUND.map((a) => `In ${a}px`)]} rows={[1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48].map((v) => [`${v}px`, ...AROUND.map((a) => <V key={a}>{+(v / a).toFixed(4)}em</V>)])} />
      </Part>
      <Part title="One button, three sizes" note="Only the size of the text differs. Everything in em follows it.">
        <div role="img" aria-label="The same button with text of 14, 18 and 24 pixels: the space around the text and the corners grow with it" className="mb-5 flex flex-wrap items-center gap-4">
          {[14, 18, 24].map((size) => <span key={size} aria-hidden="true" className="bg-foreground font-semibold text-background" style={{ fontSize: rem(size), padding: '0.6em 1.2em', borderRadius: '0.6em' }}>Get started</span>)}
        </div>
        <Code label="A button in em">{`.button {
  font-size: 1rem;
  padding: 0.6em 1.2em;
  border-radius: 0.6em;
}
.button svg { width: 1.25em; height: 1.25em; }

.button.small { font-size: 0.875rem; }
.button.large { font-size: 1.5rem; }
`}</Code>
      </Part>
    </>
  ),
  'pt-to-px': () => (
    <Part title="Points in pixels" note="The last column is for pictures that are printed: the height of the text in dots at 300 dpi.">
      <Table label="Points in pixels, rem, millimeters and dots" heads={['Points', 'Pixels', 'REM', 'Millimeters', 'At 300 dpi']} rows={POINTS.map((v) => [`${v}pt`, <V key="p">{px((v * 4) / 3)}</V>, <V key="r">{rem((v * 4) / 3)}</V>, <V key="m">{((v * 25.4) / 72).toFixed(2)} mm</V>, <V key="d">{Math.round((v * 300) / 72)}</V>])} />
    </Part>
  ),
  'css-font-size-checker': () => (
    <>
      <Part title="The sizes of a page that is online" note="Open the page, paste this into the console of your browser, and paste what it copies into the box above. It takes the size that every visible text has in the end, em and % worked out.">
        <Code label="Copy the size of every text on a page">{SIZES_OF_A_PAGE}</Code>
      </Part>
      <Part title="How many others have" note="The main CSS file of each, counted with this checker on 22 December 2026, without sizes in em and %. The third column is how many are left once every size has moved to the nearest scale.">
        <Table label="Sizes of text in well-known stylesheets" heads={['Stylesheet', 'Sizes', 'On a scale', 'Nearest scale', 'Smallest', 'Largest']} rows={STYLESHEETS.map((s) => [
          <span key="n" className="whitespace-nowrap">{s.name} <span className="font-normal text-muted-foreground">{s.version}</span></span>, s.sizes, s.on, <V key="s">{s.base}px × {s.ratio}</V>, px(s.from), px(s.to),
        ])} />
      </Part>
    </>
  ),
  'css-clamp-generator': () => (
    <>
      <Part title="Ready to copy" note="From a screen of 360px to one of 1280px.">
        <Table label="Common sizes as clamp()" heads={['Phone', 'Large', 'CSS']} rows={PAIRS.map(([a, b]) => [`${a}px`, `${b}px`, <V key="c">{clampOf(a, b, 360, 1280)}</V>])} />
      </Part>
      <Part title="How it is worked out" note="With 20px on a screen of 360px and 32px on one of 1280px.">
        <ol className="flex max-w-3xl list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
          <li>The size grows by 32 − 20 = 12px while the screen grows by 1280 − 360 = 920px. 12 ÷ 920 is 1.3043% of the width, or <V>1.3043vw</V>.</li>
          <li>At 360px that part alone is 4.7px, so 20 − 4.7 = 15.3px are missing: <V>0.9565rem</V>.</li>
          <li>The two together are the middle value, and the two sizes are its limits: <V long>{clampOf(20, 32, 360, 1280)}</V>.</li>
        </ol>
      </Part>
    </>
  ),
  'tailwind-font-sizes': () => (
    <>
      <Part title="All text sizes" note="The line height comes with the class.">
        <Table label="Text sizes of Tailwind CSS 4" heads={['Class', 'REM', 'Pixels', 'Line height', 'As a number']} rows={TAILWIND_TEXT.map(([name, size, line]) => [<V key="n">text-{name}</V>, <V key="r">{size}rem</V>, <V key="p">{size * 16}px</V>, <V key="l">{line * 16}px</V>, <V key="v">{+(line / size).toFixed(3)}</V>])} />
      </Part>
      <Part title="Line height, letter spacing and weight">
        <div className="grid items-start gap-5 md:grid-cols-3">
          <Table label="Line heights of Tailwind CSS 4" heads={['Class', 'Value']} rows={TAILWIND_LEADING.map(([name, v]) => [<V key="n">leading-{name}</V>, <V key="v">{v}</V>])} />
          <Table label="Letter spacing of Tailwind CSS 4" heads={['Class', 'Value']} rows={TAILWIND_TRACKING.map(([name, v]) => [<V key="n">tracking-{name}</V>, <V key="v">{v ? `${v}em` : '0'}</V>])} />
          <Table label="Weights of Tailwind CSS 4" heads={['Class', 'Value']} rows={TAILWIND_WEIGHTS.map(([name, v]) => [<V key="n">font-{name}</V>, <V key="v">{v}</V>])} />
        </div>
      </Part>
      <Part title="Your own sizes" note="In the CSS file that imports Tailwind.">
        <Code label="Text sizes in a Tailwind theme">{`@import "tailwindcss";

@theme {
  /* Changes text-base everywhere. */
  --text-base: 1.0625rem;
  --text-base--line-height: 1.6;

  /* Adds the class text-lead. */
  --text-lead: 1.375rem;
  --text-lead--line-height: 1.45;
  --text-lead--letter-spacing: -0.01em;
}
`}</Code>
      </Part>
    </>
  ),
  'tailwind-fluid-typography': () => (
    <>
      <Part title="What the classes become" note="In pixels, on screens of four widths. Between them the sizes grow evenly.">
        <Table label="The sizes of the theme on four screens" heads={['Class', ...WIDTHS.map((w) => `${w}px wide`)]} rows={[...stepsOf(website)].reverse().map((x) => [<V key="n">text-{x.name}</V>, ...WIDTHS.map((w) => <V key={w}>{pxText(sizeAt(website, x, w))}</V>)])} />
      </Part>
      <Part title="The theme" note="Change the sizes and the ratios in the tool: it writes this file.">
        <Code label="Tailwind theme with fluid text sizes">{typeCode(DEFAULTS, 'tailwind')}</Code>
      </Part>
    </>
  ),
  'heading-sizes': () => (
    <>
      <Part title="What browsers do" note="From the HTML standard. All six are bold. The margin is the space above and below, measured by the heading’s own size.">
        <Table label="Default sizes of headings" heads={['Tag', 'Size', 'In pixels', 'Margin', 'Margin in pixels']} rows={BROWSER_HEADINGS.map(([tag, size, margin]) => [<V key="t">{tag}</V>, <V key="s">{size}em</V>, <V key="p">{px(size * 16)}</V>, <V key="m">{margin}em</V>, <V key="q">{px(size * margin * 16)}</V>])} />
      </Part>
      <Part title="Better sizes" note="In pixels, on a phone and on a large screen. Each row is one of the starting points of the tool.">
        <Table label="Sizes for headings by kind of page" heads={['For', 'h1', 'h2', 'h3', 'h4', 'Text']} rows={PRESETS.map((p) => {
          const steps = stepsOf(p.set), roles = rolesOf(p.set), of = (step: number) => { const x = steps.find((s) => s.step === step)!; return <V key={step}>{x.small === x.large ? x.small : `${x.small} to ${x.large}`}</V>; };
          return [p.label, ...(['h1', 'h2', 'h3', 'h4', 'body'] as const).map((r) => <span key={r}>{of(roles[r])}</span>)];
        })} />
      </Part>
      <Part title="CSS to copy" note="The sizes for a website. They grow with the screen by themselves.">
        <Code label="Heading sizes in CSS">{`h1, h2, h3, h4 {
  font-weight: ${DEFAULTS.weight};
  text-wrap: balance;
}
${scaleLines('website', 'large').map(({ tag, step }) => `${tag} { font-size: ${sizeCss(website, step)}; line-height: ${step.leading}; letter-spacing: ${step.tracking}em; }`).join('\n')}
`}</Code>
      </Part>
    </>
  ),
  'modular-scale': () => (
    <>
      <Part title="Every ratio, from 16px" note="Two sizes below the text and five above it, in pixels.">
        <Table label="Sizes by ratio" heads={['Ratio', '−2', '−1', 'Text', '+1', '+2', '+3', '+4', '+5']} rows={RATIOS.map((r) => [<span key="n" className="whitespace-nowrap">{r.label} <V>{r.ratio}</V></span>, ...range(-2, 5).map((step) => <V key={step}>{pxText(16 * r.ratio ** step)}</V>)])} />
      </Part>
      <Part title="What each is good for">
        <Table label="Ratios and what they suit" heads={['Ratio', 'Good for']} rows={RATIOS.map((r) => [<span key="n" className="whitespace-nowrap">{r.label} <V>{r.ratio}</V></span>, GOOD_FOR[r.id]])} />
      </Part>
    </>
  ),
  'golden-ratio-typography': () => (
    <>
      <Part title="Golden sizes" note="In pixels, for running text from 14 to 21px.">
        <Table label="Sizes by the golden ratio" heads={['Text', 'One below', '+1', '+2', '+3', '+4']} rows={[14, 15, 16, 17, 18, 19, 20, 21].map((v) => [`${v}px`, ...[-1, 1, 2, 3, 4].map((step) => <V key={step}>{pxText(v * 1.618 ** step)}</V>)])} />
      </Part>
      <Part title="A golden layout" note="The same number splits a page into content and a sidebar.">
        <Table label="Widths by the golden ratio" heads={['Page', 'Content', 'Sidebar']} rows={[960, 1080, 1200, 1280, 1440].map((v) => [`${v}px`, <V key="c">{Math.round((v * 1.618) / 2.618)}px</V>, <V key="s">{Math.round(v / 2.618)}px</V>])} />
        <div className="mt-5"><Code label="A golden layout in CSS">{`.page {
  display: grid;
  grid-template-columns: minmax(0, 1.618fr) minmax(0, 1fr);
}
@media (max-width: 48rem) {
  .page { grid-template-columns: minmax(0, 1fr); }
}
`}</Code></div>
      </Part>
    </>
  ),
  'line-height-calculator': () => (
    <Part title="Line heights that work" note="All on a grid of 4px. Running text gets about 1.5 times its size, a title its size plus 8px.">
      <div className="grid items-start gap-5 md:grid-cols-2">
        <Table label="Line heights for running text" heads={['Text', 'Line height', 'CSS']} rows={[12, 13, 14, 15, 16, 17, 18, 20, 22, 24].map((v) => { const line = onGrid(v * 1.5, v); return [`${v}px`, <V key="l">{line}px</V>, <V key="c">{+(line / v).toFixed(3)}</V>]; })} />
        <Table label="Line heights for titles" heads={['Title', 'Line height', 'CSS']} rows={[20, 24, 28, 32, 36, 40, 48, 56, 64, 80, 96].map((v) => [`${v}px`, <V key="l">{v + 8}px</V>, <V key="c">{+((v + 8) / v).toFixed(3)}</V>])} />
      </div>
    </Part>
  ),
  'letter-spacing-calculator': () => (
    <>
      <Part title="Inter, size by size" note="By the rule its designer published. Many plain sans-serif fonts want about the same.">
        <Table label="Letter spacing for Inter" heads={['Size', 'In Figma', 'In CSS', 'Pixels']} rows={[11, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 40, 48, 64, 80].map((v) => { const em = interAt(v); return [`${v}px`, <V key="f">{+(em * 100).toFixed(1)}%</V>, <V key="c">{em ? `${em}em` : '0'}</V>, <V key="p">{+(em * v).toFixed(2) + 0}</V>]; })} />
      </Part>
      <Part title="Tailwind classes">
        <Table label="Letter spacing classes of Tailwind CSS" heads={['Class', 'In CSS', 'In Figma']} rows={TAILWIND_TRACKING.map(([name, em]) => [<V key="n">tracking-{name}</V>, <V key="c">{em ? `${em}em` : '0'}</V>, <V key="f">{+(em * 100).toFixed(1)}%</V>])} />
      </Part>
    </>
  ),
  'ios-font-sizes': () => (
    <>
      <Part title="The sizes people start with" note="In points, from Apple’s Human Interface Guidelines. The letter spacing is that of SF Pro, which iOS sets by itself.">
        <Table label="Text styles of iOS" heads={['Style', 'Size', 'Line height', 'Weight', 'Letter spacing', 'SwiftUI']} rows={IOS_STYLES.map((s) => [<span key="n" className="whitespace-nowrap">{s.name}</span>, <V key="s">{s.size}</V>, <V key="l">{s.line}</V>, s.weight, <V key="t">{signed(s.spacing)}</V>, <V key="c">{s.swift}</V>])} />
      </Part>
      <Part title="Every Dynamic Type size" note="The size of each style for each setting. Large is the one people start with, and AX1 to AX5 are under Accessibility.">
        <Table label="Dynamic Type sizes" heads={['Setting', ...IOS_STYLES.map((s) => s.name)]} rows={IOS_SIZES.map(([setting, sizes]) => [setting, ...sizes.map((v, i) => <V key={i}>{v}</V>)])} />
      </Part>
      <Part title="On a website" note="Safari on iPhone and iPad knows the size that was chosen for Body. With this in your CSS, 1rem is that size: 17px to start with. On a Mac the same font has 13px, so it is left out.">
        <Code label="Dynamic Type in CSS">{`@supports (font: -apple-system-body) and (-webkit-touch-callout: none) {
  html { font: -apple-system-body; }
}

/* The line above also sets the font and the line height, so set yours after it. */
body {
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}
`}</Code>
      </Part>
    </>
  ),
  'material-type-scale': () => (
    <>
      <Part title="The fifteen styles" note="From the tokens of Google’s own web components. One sp is one pixel until people set larger text.">
        <Table label="Text styles of Material 3" heads={['Style', 'Size', 'Line height', 'Letter spacing', 'Weight', 'REM']} rows={MATERIAL_STYLES.map(([name, size, line, spacing, weight]) => [<span key="n" className="whitespace-nowrap">{name}</span>, <V key="s">{size}sp</V>, <V key="l">{line}sp</V>, <V key="t">{spacing ? `${signed(spacing)}sp` : '0'}</V>, <V key="w">{weight}</V>, <V key="r">{rem(size)}</V>])} />
      </Part>
      <Part title="As CSS variables" note="By the names Material’s web components read, so setting them changes those too.">
        <Code label="Material 3 type scale in CSS">{`:root {
${MATERIAL_STYLES.map(([name, size, line, spacing, weight]) => { const id = `  --md-sys-typescale-${name.toLowerCase().replace(' ', '-')}`; return `${id}-size: ${rem(size)};\n${id}-line-height: ${rem(line)};\n${id}-tracking: ${spacing ? rem(spacing) : '0'};\n${id}-weight: ${weight};`; }).join('\n')}
}
`}</Code>
      </Part>
    </>
  ),
};

/* ---------- the example at the top ---------- */

const GOLDEN = [{ ratio: 1.618, label: 'Whole steps, 1.618' }, { ratio: 1.272, label: 'Half steps, 1.272' }];
const tight = { fontWeight: 600, letterSpacing: '-0.02em' };

const MEDIA: Record<string, () => ReactNode> = {
  'px-to-rem': () => <UnitConverter from="px" to="rem" value={24} />,
  'rem-to-px': () => <UnitConverter from="rem" to="px" value={2.5} />,
  'px-to-em': () => <UnitConverter from="px" to="em" value={12} />,
  'pt-to-px': () => <UnitConverter from="pt" to="px" value={12} />,
  'css-font-size-checker': () => <SizeFinder tool={`${TOOL}#css`} />,
  'css-clamp-generator': () => <ClampMaker />,
  'tailwind-font-sizes': () => <Specimen label="The text sizes of Tailwind CSS from text-xs to text-7xl" lines={TAILWIND_TEXT.slice(0, 11).map(([name, size]) => ({ name: `text-${name}`, style: { fontSize: `${size}rem`, lineHeight: 1.1, ...(size > 1.2 ? tight : {}) } }))} />,
  'tailwind-fluid-typography': () => (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {[['Before', '<h1 class="text-3xl leading-tight\n  sm:text-4xl md:text-5xl\n  lg:text-6xl xl:text-7xl\n  xl:leading-none tracking-tight">'], ['After', '<h1 class="text-6xl">']].map(([title, text]) => (
        <div key={title}><p className="mb-1.5 text-sm font-medium">{title}</p><Code label={title}>{text}</Code></div>
      ))}
    </div>
  ),
  'heading-sizes': () => (
    <div role="img" aria-label="Headings from h1 to h4: as browsers show them, and with a clear step between any two" className="grid min-w-0 grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card">
      <div aria-hidden="true" className="flex min-w-0 flex-col gap-4 border-r border-border p-4 sm:p-6">
        <span className="text-xs text-muted-foreground">Browser</span>
        {BROWSER_HEADINGS.slice(0, 4).map(([tag, size]) => <span key={tag} className="leading-tight font-bold whitespace-nowrap" style={{ fontSize: `${size}rem` }}>Title {tag}</span>)}
        <span>Text of 16px</span>
      </div>
      <div aria-hidden="true" className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
        <span className="text-xs text-muted-foreground">With a scale</span>
        {scaleLines('website', 'small').map(({ tag, step }) => <span key={tag} className="whitespace-nowrap" style={{ fontSize: `clamp(${rem(step.small)}, 0.5rem + ${step.step * 0.9}vw, ${rem(step.small * 1.3)})`, lineHeight: step.leading, letterSpacing: `${step.tracking}em`, fontWeight: 600 }}>Title {tag}</span>)}
        <span>Text of 16px</span>
      </div>
    </div>
  ),
  'modular-scale': () => <ScaleMaker ratio={1.25} ratios={RATIOS.map((r) => ({ ratio: r.ratio, label: `${r.label}, ${r.ratio}` }))} up={5} down={2} />,
  'golden-ratio-typography': () => <ScaleMaker ratio={1.618} ratios={GOLDEN} up={3} down={1} />,
  'line-height-calculator': () => <LineHeightMaker />,
  'letter-spacing-calculator': () => <SpacingMaker />,
  'ios-font-sizes': () => <Specimen label="The text styles of iOS, from Large Title to Caption 2" family="-apple-system, system-ui, sans-serif" lines={IOS_STYLES.map((s) => ({ name: s.name, style: { fontSize: rem(s.size), lineHeight: s.line / s.size, fontWeight: s.weight === 'Semibold' ? 600 : 400, letterSpacing: `${s.spacing / s.size}em` } }))} />,
  'material-type-scale': () => <Specimen label="The text styles of Material 3, from Display large to Label small" family="Roboto, system-ui, sans-serif" lines={MATERIAL_STYLES.map(([name, size, line, spacing, weight]) => ({ name, style: { fontSize: rem(size), lineHeight: line / size, letterSpacing: `${spacing / size}em`, fontWeight: weight } }))} />,
};

/** Two words for each page, for the links between them. */
const THUMBS: Record<string, [string, string]> = {
  'px-to-rem': ['24px', '1.5rem'], 'rem-to-px': ['2.5rem', '40px'], 'px-to-em': ['12px', '0.75em'], 'pt-to-px': ['12pt', '16px'], 'css-font-size-checker': ['13 sizes', '8 will do'], 'css-clamp-generator': ['clamp()', '20 to 32px'], 'tailwind-font-sizes': ['text-lg', '18px'],
  'tailwind-fluid-typography': ['@theme', 'text-6xl'], 'heading-sizes': ['h1', 'h2, h3, h4'], 'modular-scale': ['× 1.25', '16, 20, 25, 31'], 'golden-ratio-typography': ['× 1.618', '16, 26, 42, 68'], 'line-height-calculator': ['1.5', '16 on 24px'],
  'letter-spacing-calculator': ['−2%', '-0.02em'], 'ios-font-sizes': ['17pt', 'Body on iOS'], 'material-type-scale': ['16sp', 'Body large'],
};
const Thumb = ({ slug }: { slug: string }) => (
  <span aria-hidden="true" className="flex size-full flex-col justify-center gap-0.5 px-4">
    <span className="truncate text-2xl font-semibold tracking-tight">{THUMBS[slug][0]}</span><span translate="no" className="truncate font-mono text-xs text-muted-foreground">{THUMBS[slug][1]}</span>
  </span>
);

/** Two rows of them, beginning after this one, so that each is linked from as many. */
const others = (p: TypePage) => { const at = TYPE_PAGES.indexOf(p); return [...TYPE_PAGES.slice(at + 1), ...TYPE_PAGES.slice(0, at)].slice(0, 8); };

export function TypePageView({ page: p }: { page: TypePage }) {
  return (
    <TemplatePage
      tool={{ name: 'Type scale', href: TOOL }} words={{ use: 'Open the type scale tool', more: 'More for type', how: 'How to use it' }} start={p.start ?? ''}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={ogOf(p)} steps={p.steps} faq={p.faq}
      media={MEDIA[p.slug]()}
      others={others(p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <Thumb slug={o.slug} /> }))}
    >
      {MORE[p.slug]()}
    </TemplatePage>
  );
}
