import type { Metadata } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import { preload } from 'react-dom';
import { TemplatePage } from '@/components/template-page';
import { GLASS_PAGES, SHIMMER_PAGES, type GlassPage, type ShimmerPage } from '@/data/surface-pages';
import { filterOf, glassCode, surfaceOf } from '@/tools/glass/glass';
import { PAGE, coloursOf, framesOf, imageOf, loopOf, shimmerCode } from '@/tools/shimmer/shimmer';
import { Icon } from './icon';

type Kind = 'glass' | 'shimmer';
type Page = GlassPage | ShimmerPage;
const NAMES = { glass: 'Frosted glass', shimmer: 'Shimmer' };

export function surfaceMetadata(tool: Kind, p: Page): Metadata {
  const title = `${p.title}: free generator · Healing Studio`, url = `/tools/${tool}/${p.slug}`;
  return {
    title, description: p.description, alternates: { canonical: url },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url, images: [{ url: `/og/${tool}-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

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
    form: <><span className="text-lg font-semibold">Welcome back</span><span className="px-3 py-2" style={field}>name@example.com</span><span className="px-3 py-2" style={field}>Password</span><span className="px-3 py-2 text-center font-semibold" style={{ ...field, background: s.text, color: s.solid }}>Sign in</span></>,
    player: <><span className="flex items-center gap-3"><span className="flex flex-1 flex-col"><span className="font-semibold">Evening light</span><span>Three minutes left</span></span><Icon name="media-pause" size={22} /></span><span className="mt-1 h-1 overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${s.text} 25%, transparent)` }}><span className="block h-full w-2/5" style={{ background: s.text }} /></span></>,
  };
  return (
    <span className={`flex size-full justify-center ${bar ? 'items-start' : 'items-center'} ${small ? 'p-3' : 'p-5 sm:p-8'}`} style={{ background: `center / cover url(/gradients/${behind}.webp)` }}>
      <span className={`flex text-sm ${bar ? 'w-full items-center gap-4' : 'w-full flex-col'} ${bar ? '' : small ? 'max-w-32 gap-2' : 'max-w-72 gap-2.5'} ${small ? 'px-3 py-2.5' : bar ? 'px-5 py-3' : 'p-5'}`} style={glass}>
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

const Stage = ({ page, at, small }: { page: Page; at: number; small?: boolean }) => ('shape' in page ? <Glass page={page} at={at} small={small} /> : <Shimmer page={page} at={at} small={small} />);

/** What tells the looks of a page apart, in words. */
const lookName = (p: Page, at: number) => {
  if ('shape' in p) { const { set, dark } = p.looks[at]; return `${dark ? 'Dark' : 'Light'}, fill ${set.fill}%, blur ${set.blur} px, corners ${set.radius} px`; }
  const { set, dark } = p.looks[at];
  return `${dark ? set.dark : set.light} on ${dark ? 'dark' : 'white'}, ${(set.ms / 1000).toFixed(1)} s`;
};

export function SurfacePage({ tool, page: p }: { tool: Kind; page: Page }) {
  const pages: Page[] = tool === 'glass' ? GLASS_PAGES : SHIMMER_PAGES, href = `/tools/${tool}`;
  if ('shape' in p) preload(`/gradients/${p.looks[0].behind}.webp`, { as: 'image', fetchPriority: 'high' });
  const code = 'shape' in p ? glassCode(p.looks[0].set, 'css') : shimmerCode(p.looks[0].set, 'css');
  return (
    // The box stops every light on the page, with no script.
    <div className="has-[[data-pause]:checked]:[&_[data-shine]]:![animation-play-state:paused] motion-reduce:[&_[data-shine]]:!animate-none">
      <TemplatePage
        tool={{ name: NAMES[tool], href }} words={{ crumb: 'Examples', use: 'Open it in the tool', more: tool === 'glass' ? 'More glass' : 'More shimmer' }}
        slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={`/og/${tool}-${p.slug}.jpg`} steps={p.steps}
        faq={[...p.faq, { q: 'Can I use it in commercial work?', a: 'Yes. What you make is yours, with no watermark and no credit to give.' }]}
        media={
          <div className="flex flex-col gap-3">
            <div role="img" aria-label={`Example: ${p.name}`} data-stage className="aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-[0_0_0_1px_var(--border)] sm:aspect-video"><Stage page={p} at={0} /></div>
            {tool === 'shimmer' && (
              <label className="flex items-center gap-2 self-start text-sm text-muted-foreground">
                <input type="checkbox" data-pause className="size-4 accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />
                Pause the animations
              </label>
            )}
          </div>
        }
        others={pages.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: o.title.replace(/ in CSS$/, ''), media: <span aria-hidden="true" className="block size-full"><Stage page={o} at={0} small /></span> }))}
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
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">CSS for this {p.name}</h2>
          <p className="mt-2 text-[15px] text-muted-foreground">Dark mode is in it, and so are the settings people make on their device for {tool === 'glass' ? 'less transparency' : 'less motion'}. In the tool you can copy it for Tailwind 4 too.</p>
          <pre tabIndex={0} role="region" aria-label="CSS code" className="mt-4 max-h-72 overflow-auto rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{code}</pre>
        </section>
      </TemplatePage>
    </div>
  );
}
