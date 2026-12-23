import type { Metadata } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import { preload } from 'react-dom';
import { TemplatePage } from '@/components/template-page';
import { EASING_PAGES, type EasingPage } from '@/data/easing-pages';
import { GLASS_PAGES, type GlassPage } from '@/data/glass-pages';
import { SCALE_PAGES, type ScalePage } from '@/data/scale-pages';
import { SHADOW_PAGES, type ShadowPage } from '@/data/shadow-pages';
import { SHIMMER_PAGES, type ShimmerPage } from '@/data/shimmer-pages';
import { SOUND_PAGES, type SoundPage } from '@/data/sound-pages';
import { modes } from '@/lib/dark-mode';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { contrast, ratioText } from '@/engine/color';
import { colourCode } from '@/tools/color-scale/roles';
import { stepOf } from '@/tools/color-scale/scale';
import { scalesOf } from '@/tools/color-scale/settings';
import { CHARACTERS, SOUNDS, outline, soundCode, type SoundSettings } from '@/tools/ui-sounds/sounds';
import { SoundPlayer } from './sound-player';
import { easingCss, lengthOf, pointsOf } from '@/tools/easing/easing';
import { filterOf, glassCode, surfaceOf } from '@/tools/glass/glass';
import { shadowCss } from '@/tools/shadow/shadow';
import { PAGE, coloursOf, framesOf, imageOf, loopOf, shimmerCode } from '@/tools/shimmer/shimmer';
import { Icon } from './icon';

type Kind = 'glass' | 'shimmer' | 'shadow' | 'easing' | 'color-scale' | 'ui-sounds';
type Page = GlassPage | ShimmerPage | ShadowPage | EasingPage | ScalePage | SoundPage;
const TOOLS: Record<Kind, { name: string; more: string; pages: Page[]; note: string }> = {
  glass: { name: 'Frosted glass', more: 'More glass', pages: GLASS_PAGES, note: 'Dark mode is in it, and so are the settings people make on their device for less transparency. In the tool you can copy it for Tailwind 4 too.' },
  shimmer: { name: 'Shimmer', more: 'More shimmer', pages: SHIMMER_PAGES, note: 'Dark mode is in it, and so are the settings people make on their device for less motion. In the tool you can copy it for Tailwind 4 too.' },
  shadow: { name: 'Shadows', more: 'More shadows', pages: SHADOW_PAGES, note: 'Dark mode is in it. In the tool you get all five heights, for CSS, Tailwind 4 and design tokens.' },
  'color-scale': { name: 'Colour scales', more: 'More palettes', pages: SCALE_PAGES, note: 'The ratio beside each step is its contrast on white. In the tool you can add more colours and a grey, and copy a Tailwind 4 theme or design tokens.' },
  'ui-sounds': { name: 'UI sounds', more: 'More sounds', pages: SOUND_PAGES, note: 'A small script that makes the sound in the browser, with no audio file to load. Call play() when a person presses something.' },
  easing: { name: 'Easing', more: 'More motion', pages: EASING_PAGES, note: 'People who asked their device for less motion get almost none. In the tool you can copy it for Tailwind 4, Motion and SwiftUI too.' },
};

export const surfaceMetadata = (tool: Kind, p: Page): Metadata => pageMetadata({
  path: `/tools/${tool}/${p.slug}`,
  title: 'hue' in p ? `${shortTitle(p.title)}: hex codes, 50 to 950` : [`${p.title}: free generator`, `${p.title}, free`],
  description: p.description,
  image: `/og/${tool}-${p.slug}.jpg`,
  alt: p.title,
});

/** A piece of interface made of glass. `small` leaves out what a thumbnail has no room for. */
function Glass({ page, at, small }: { page: GlassPage; at: number; small?: boolean }) {
  const { set, dark, behind } = page.looks[at], s = surfaceOf(set, dark), f = filterOf(set);
  const glass: CSSProperties = {
    color: s.text, background: s.fill, border: `1px solid ${s.edge}`, borderRadius: small ? set.radius / 2 : set.radius,
    boxShadow: `inset 0 1px 0 ${s.shine}, 0 8px 32px rgb(0 0 0 / 12%)`, WebkitBackdropFilter: f, backdropFilter: f,
  };
  const line = (className: string) => <span className={`block h-1.5 rounded-full ${className}`} style={{ background: s.text }} />;
  const field: CSSProperties = { background: s.solid, border: `1px solid color-mix(in srgb, ${s.text} 60%, ${s.solid})`, borderRadius: Math.min(12, set.radius / 2) };
  const bar = page.shape === 'navbar';
  const inside: Record<GlassPage['shape'], ReactNode> = {
    card: <><span className="text-lg font-semibold">Coastal walk</span><span>Twelve kilometres along the cliffs, with a café half way.</span><span className="pt-2 font-semibold">3 h 20 min</span></>,
    navbar: <><span className="flex-1 font-semibold">Studio</span><span>Work</span><span>About</span><span>Contact</span></>,
    form: <><span className="text-lg font-semibold">Welcome back</span><span className="truncate px-3 py-2" style={field}>name@example.com</span><span className="px-3 py-2" style={field}>Password</span><span className="px-3 py-2 text-center font-semibold" style={{ ...field, background: s.text, color: s.solid }}>Sign in</span></>,
    player: <><span className="flex items-center gap-3"><span className="flex flex-1 flex-col"><span className="font-semibold">Evening light</span><span>Three minutes left</span></span><Icon name="media-pause" size={22} /></span><span className="mt-1 h-1 overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${s.text} 25%, transparent)` }}><span className="block h-full w-2/5" style={{ background: s.text }} /></span></>,
  };
  return (
    <span className={`flex size-full justify-center ${bar ? 'items-start' : 'items-center'} ${small ? 'p-3' : 'p-5 sm:p-8'}`} style={{ background: `center / cover url(/gradients/${behind}.webp)` }}>
      <span className={`flex text-sm ${bar ? 'w-full flex-wrap items-center gap-x-4' : 'w-full flex-col'} ${bar ? '' : small ? 'max-w-32 gap-2' : 'max-w-72 gap-2.5'} ${small ? 'px-3 py-2.5' : bar ? 'px-5 py-3' : 'p-5'}`} style={glass}>
        {small ? (bar ? <>{line('w-8')}<span className="flex-1" />{line('w-4')}{line('w-4')}</> : <>{line('w-3/5')}{line('w-full opacity-70')}{line('w-2/5 opacity-70')}</>) : inside[page.shape]}
      </span>
    </span>
  );
}

function Shimmer({ page, at, small }: { page: ShimmerPage; at: number; small?: boolean }) {
  const { set, dark } = page.looks[at], c = coloursOf(set, dark), name = `shine-${page.slug}-${at}${small ? 's' : ''}`;
  const light: CSSProperties = { background: `${imageOf(set, c.base, c.light)} 100% 0 / 400% 100% no-repeat`, animation: `${name} ${loopOf(set)}ms linear infinite` };
  const text: CSSProperties = { ...light, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
  const shape = (className: string) => <span data-shine className={`block ${className}`} style={light} />;
  return (
    <span className={`grid size-full place-items-center ${small ? 'p-4' : 'p-6 sm:p-10'}`} style={{ background: PAGE[dark ? 'dark' : 'light'] }}>
      <style>{framesOf(set, name)}</style>
      {page.kind === 'skeleton' ? (
        <span className={`flex w-full flex-col ${small ? 'max-w-40 gap-2' : 'max-w-sm gap-4'}`}>
          <span className="flex items-center gap-3">{shape(`shrink-0 rounded-full ${small ? 'size-6' : 'size-11'}`)}<span className="flex flex-1 flex-col gap-2">{shape(`w-2/5 rounded ${small ? 'h-1.5' : 'h-3.5'}`)}{shape(`w-1/4 rounded ${small ? 'h-1.5' : 'h-3'}`)}</span></span>
          {shape(`w-full ${small ? 'h-8 rounded-md' : 'h-24 rounded-xl'}`)}
          {!small && shape('h-3 w-3/5 rounded')}
        </span>
      ) : page.kind === 'text'
        ? <span data-shine className={`font-medium tracking-tight ${small ? 'text-xl' : 'text-4xl'}`} style={text}>Thinking</span>
        : <span data-shine className={`rounded-full font-semibold ${small ? 'px-4 py-2 text-xs' : 'px-7 py-3.5 text-base'}`} style={{ ...light, color: c.label }}>Start free trial</span>}
    </span>
  );
}

function Shadow({ page, at, small }: { page: ShadowPage; at: number; small?: boolean }) {
  const { set, dark, colour } = page.looks[at];
  const box: CSSProperties = { background: colour ?? (dark ? '#27272A' : '#FFFFFF'), color: colour ? '#FFFFFF' : dark ? '#F4F4F5' : '#18181B', boxShadow: shadowCss(set, page.level, dark) };
  const inside: Record<string, ReactNode> = {
    card: <span className="flex w-64 max-w-[88%] flex-col gap-1.5 rounded-2xl p-5 text-sm" style={box}><span className="text-base font-semibold">Weekly report</span><span>12 pages, ready to read</span></span>,
    floating: <span className="flex w-52 flex-col rounded-xl p-1.5 text-sm" style={box}><span className="rounded-md bg-zinc-100 px-3 py-2">Rename</span><span className="px-3 py-2">Duplicate</span><span className="px-3 py-2">Move to folder</span></span>,
    glow: <span className="rounded-full px-8 py-4 text-base font-semibold" style={box}>Start free trial</span>,
    raised: <span className="flex w-64 max-w-[88%] flex-col gap-1.5 rounded-2xl p-5 text-sm" style={box}><span className="text-base font-semibold">Quiet hours</span><span>Until 7:00 tomorrow</span></span>,
  };
  return (
    <span className="grid size-full grid-cols-1 place-items-center" style={{ background: dark ? '#18181B' : '#F6F6F7' }}>
      {small ? <span className={page.className === 'glow' ? 'h-9 w-24 rounded-full' : 'h-14 w-24 rounded-xl'} style={box} /> : inside[page.className]}
    </span>
  );
}

const REST = 900;
/** The motion on a block or a dialog, there and back for ever, over a drawing of its curve. */
function Moving({ page, at, small }: { page: EasingPage; at: number; small?: boolean }) {
  const { enter, exit } = page.looks[at].set, name = `move-${page.slug}-${at}${small ? 's' : ''}`;
  const slide = page.move === 'slide', back = slide ? enter : exit;
  const there = lengthOf(enter), away = lengthOf(back), all = there + away + 2 * REST;
  const pc = (ms: number) => `${+((ms / all) * 100).toFixed(2)}%`;
  const from = slide ? 'translate: 0' : 'opacity: 0; scale: 0.95', to = slide ? 'translate: calc(100cqw - 100%)' : 'opacity: 1; scale: 1';
  const css = `@keyframes ${name} { 0% { ${from}; animation-timing-function: ${easingCss(enter)}; } ${pc(there)}, ${pc(there + REST)} { ${to}; animation-timing-function: ${easingCss(back)}; } ${pc(there + REST + away)}, 100% { ${from}; } }`;
  const run: CSSProperties = { animation: `${name} ${all}ms infinite` };
  const line = pointsOf(enter, 60).map(([x, y], i) => `${i ? 'L' : 'M'}${(x * 100).toFixed(1)} ${(100 - y * 100).toFixed(1)}`).join('');
  return (
    <span className={`flex size-full flex-col items-center justify-center bg-[#F3F2FF] text-[#18181B] ${small ? 'gap-2 px-5' : 'gap-8 px-10'}`}>
      <style>{css}</style>
      {slide ? <>
        <svg viewBox="-4 -45 108 150" aria-hidden="true" className={small ? 'h-12' : 'h-36'} fill="none"><path d="M0 100H100M0 0H100" stroke="#C9C5EE" strokeWidth="1.5" /><path d={line} stroke="#5B3FD6" strokeWidth={small ? 6 : 3.5} strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span className="block w-4/5 [container-type:inline-size]"><span data-shine className={`block bg-[#5B3FD6] ${small ? 'size-4 rounded' : 'size-10 rounded-xl'}`} style={run} /></span>
      </> : small
        ? <span data-shine data-dialog className="flex w-28 flex-col gap-1.5 rounded-lg bg-white p-3 shadow-md" style={run}><span className="h-1.5 w-3/5 rounded bg-[#18181B]" /><span className="h-1.5 rounded bg-[#C9C5EE]" /></span>
        : <span data-shine data-dialog className="flex w-full max-w-64 flex-col gap-2 rounded-2xl bg-white p-5 text-sm shadow-xl" style={run}><span className="text-base font-semibold">Delete this report?</span><span>You can bring it back for 30 days.</span><span className="mt-2 self-end rounded-full bg-[#18181B] px-4 py-2 font-medium text-white">Delete</span></span>}
    </span>
  );
}

function Steps({ page, at, small }: { page: ScalePage; at: number; small?: boolean }) {
  const { shades } = scalesOf(page.looks[at].set)[0];
  if (small) return <span className="flex size-full">{shades.map((s) => <span key={s.step} className="flex-1" style={{ background: s.hex }} />)}</span>;
  return (
    <span className="flex size-full flex-col font-mono text-[0.6875rem] sm:text-xs">
      {shades.map((s) => {
        const onWhite = contrast(s.hex, '#FFFFFF');
        return (
          <span key={s.step} className="flex min-h-0 flex-1 items-center gap-3 px-4" style={{ background: s.hex, color: onWhite >= contrast(s.hex, '#000000') ? '#FFFFFF' : '#000000' }}>
            <span className="w-8">{s.step}</span><span className="flex-1">{s.hex}</span><span>{ratioText(onWhite)}</span>
          </span>
        );
      })}
    </span>
  );
}

const WAVES: Record<string, [string, string]> = { soft: ['#EEF1FF', '#3A5BFF'], glass: ['#E3F6F5', '#0F766E'], wood: ['#F7EFE5', '#8A4B14'], warm: ['#FFF0EC', '#C2410C'], arcade: ['#1B1033', '#B79CFF'] };
function Wave({ page, at }: { page: SoundPage; at: number }) {
  const { set } = page.looks[at], [ground, ink] = WAVES[set.character];
  return <span className="grid size-full place-items-center p-[8%]" style={{ background: ground }}><svg viewBox="0 0 112 40" aria-hidden="true" className="max-h-full w-full" fill="none" stroke={ink} strokeWidth="1.3" strokeLinecap="round"><path d={outline(set, page.sound)} /></svg></span>;
}

function Stage({ page, at, small }: { page: Page; at: number; small?: boolean }) {
  if ('shape' in page) return <Glass page={page} at={at} small={small} />;
  if ('kind' in page) return <Shimmer page={page} at={at} small={small} />;
  if ('level' in page) return <Shadow page={page} at={at} small={small} />;
  if ('hue' in page) return <Steps page={page} at={at} small={small} />;
  if ('sound' in page) return <Wave page={page} at={at} />;
  return <Moving page={page} at={at} small={small} />;
}

const characterOf = (s: SoundSettings) => CHARACTERS.find((c) => c.id === s.character)!;

/** What tells the looks of a page apart, in words. */
function lookName(p: Page, at: number) {
  if ('shape' in p) { const { set, dark } = p.looks[at]; return `${dark ? 'Dark' : 'Light'}, fill ${set.fill}%, blur ${set.blur} px, corners ${set.radius} px`; }
  if ('kind' in p) { const { set, dark } = p.looks[at]; return `${dark ? set.dark : set.light} on ${dark ? 'dark' : 'white'}, ${(set.ms / 1000).toFixed(1)} s`; }
  if ('level' in p) { const { set, dark } = p.looks[at]; return `${set.tint} on ${dark ? 'dark' : 'light'}, ${set.layers} layers, ${Math.round(set.strength * 100)}%`; }
  if ('hue' in p) { const { hex } = p.looks[at].set.colours[0]; return `${hex} at step ${stepOf(hex)}`; }
  if ('sound' in p) { const c = characterOf(p.looks[at].set); return `${c.name}: ${c.hint.toLowerCase()}`; }
  const m = p.looks[at].set.enter;
  return m.kind === 'spring' ? `Spring, ${m.ms} ms, bounce ${Math.round(m.bounce * 100)}%` : `${easingCss(m)}, ${m.ms} ms`;
}

/** The code a page shows: its first look, for the one thing it is about. */
export function pageCode(p: Page): string {
  if ('shape' in p) return glassCode(p.looks[0].set, 'css');
  if ('kind' in p) return shimmerCode(p.looks[0].set, 'css');
  if ('level' in p) {
    const { set, colour } = p.looks[0], v = `${p.className}-shadow`, line = (dark: boolean) => `${v}: ${shadowCss(set, p.level, dark)}`;
    return `${modes([line(false)], [line(true)])}\n.${p.className} {\n${colour ? `  color: #FFFFFF;\n  background: ${colour};\n` : ''}  box-shadow: var(--${v});\n}\n`;
  }
  if ('hue' in p) return colourCode(p.looks[0].set, 'css');
  // Only the one sound the page is about.
  if ('sound' in p) return soundCode({ ...p.looks[0].set, tweaks: Object.fromEntries(SOUNDS.filter((x) => x.id !== p.sound).map((x) => [x.id, { off: true }])) }, 'script');
  const { enter, exit } = p.looks[0].set, ease = `  --ease-enter: ${easingCss(enter)};\n  --duration-enter: ${lengthOf(enter)}ms;\n`;
  if (p.move === 'slide') return `:root {\n${ease}}\n\n.box {\n  transition: transform var(--duration-enter) var(--ease-enter);\n}\n.box.moved {\n  transform: translateX(200px);\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .box { transition-duration: 1ms; }\n}\n`;
  const move = (r: string) => `  transition: opacity var(--duration-${r}) var(--ease-${r}), transform var(--duration-${r}) var(--ease-${r}),\n    display var(--duration-${r}) allow-discrete, overlay var(--duration-${r}) allow-discrete;\n`;
  return `:root {\n${ease}  --ease-exit: ${easingCss(exit)};\n  --duration-exit: ${lengthOf(exit)}ms;\n}

/* Closed, and on its way out. Some versions of Safari let go of its place before that is over, so it is given here. */
dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  opacity: 0;
  transform: scale(0.95);
${move('exit')}}

/* Open, and on its way in. */
dialog[open] {
  opacity: 1;
  transform: none;
${move('enter')}}
@starting-style {
  dialog[open] { opacity: 0; transform: scale(0.95); }
}

@media (prefers-reduced-motion: reduce) {
  dialog, dialog[open] { transform: none; }
}
`;
}

export function SurfacePage({ tool, page: p }: { tool: Kind; page: Page }) {
  const { name, more, pages, note } = TOOLS[tool], href = `/tools/${tool}`, code = tool === 'ui-sounds' ? 'JavaScript' : 'CSS';
  if ('shape' in p) preload(`/gradients/${p.looks[0].behind}.webp`, { as: 'image', fetchPriority: 'high' });
  return (
    // The box stops every light on the page, with no script.
    <div className="has-[[data-pause]:checked]:[&_[data-shine]]:![animation-play-state:paused] has-[[data-pause]:checked]:[&_[data-dialog]]:!animate-none motion-reduce:[&_[data-shine]]:!animate-none">
      <TemplatePage
        tool={{ name, href }} words={{ use: 'Open it in the tool', more }}
        slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={`/og/${tool}-${p.slug}.jpg`} steps={p.steps}
        faq={[...p.faq, { q: 'Can I use it in commercial work?', a: 'Yes. What you make is yours, with no watermark and no credit to give.' }]}
        media={
          <div className="flex flex-col gap-3">
            <div role="img" aria-label={`Example: ${p.name}`} data-stage className="aspect-[4/3] w-full overflow-clip rounded-2xl shadow-[0_0_0_1px_var(--border)] sm:aspect-video"><Stage page={p} at={0} /></div>
            {'sound' in p && <SoundPlayer set={p.looks[0].set} id={p.sound} label={`the ${p.name}, ${characterOf(p.looks[0].set).name}`} file={p.slug} />}
            {(tool === 'shimmer' || tool === 'easing') && (
              <label className="flex items-center gap-2 self-start text-sm text-muted-foreground">
                <input type="checkbox" data-pause className="size-4 accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />
                Pause the animations
              </label>
            )}
          </div>
        }
        others={pages.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), media: <span aria-hidden="true" className="block size-full"><Stage page={o} at={0} small /></span> }))}
      >
        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">In other looks</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {p.looks.slice(1).map((_, i) => (
              <li key={i}>
                {/* A plain link: the tool starts in the browser and reads the address then. */}
                <a href={`${href}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <span aria-hidden="true" className="block aspect-video overflow-hidden rounded-xl shadow-[0_0_0_1px_var(--border)]"><Stage page={p} at={i + 1} small /></span>
                  <span className="text-sm font-medium underline-offset-2 group-hover:underline">{lookName(p, i + 1)}</span>
                </a>
                {'sound' in p && <div className="mt-2"><SoundPlayer set={p.looks[i + 1].set} id={p.sound} label={`the ${p.name}, ${characterOf(p.looks[i + 1].set).name}`} /></div>}
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">{code} for this {p.name}</h2>
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">{note}</p>
          <pre tabIndex={0} role="region" aria-label={`${code} code`} className="mt-4 max-h-72 overflow-auto rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{pageCode(p)}</pre>
        </section>
      </TemplatePage>
    </div>
  );
}
