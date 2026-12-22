import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LOADER_PAGES, loaderPageBySlug, type LoaderPage } from '@/data/loader-pages';
import { TemplatePage } from '@/components/template-page';
import { Live } from '@/tools/loader/live';
import { loaderCode } from '@/tools/loader/loaders';
import { SiteFooter, SiteHeader } from '../../../gradients/site-header';

const TOOL = '/tools/loader';

export function generateStaticParams() {
  return LOADER_PAGES.map((p) => ({ slug: p.slug }));
}

// Every loader page is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = loaderPageBySlug((await params).slug);
  if (!p) return {};
  const title = `${p.title}: CSS, SVG and React · Healing Studio`;
  return {
    title,
    description: p.description,
    alternates: { canonical: `${TOOL}/${p.slug}` },
    openGraph: { type: 'website', siteName: 'Healing Studio', title, description: p.description, url: `${TOOL}/${p.slug}`, images: [{ url: `/og/loader-${p.slug}.jpg`, width: 1200, height: 630, alt: p.title }] },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function LoaderTemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <LoaderContent params={params} />
      <SiteFooter />
    </>
  );
}

/** One look of a page, moving, on its background. */
function Stage({ page, at, size, className }: { page: LoaderPage; at: number; size: number; className: string }) {
  const { look, ground } = page.looks[at];
  return <span className={`grid place-items-center ${className}`} style={{ background: ground, color: look.colour }}><Live look={look} name={`${page.slug}-${at}-${size}`} size={size} /></span>;
}

async function LoaderContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = loaderPageBySlug((await params).slug);
  if (!p) notFound();
  const name = p.title.replace(/ generator$/, ''), small = name.toLowerCase();
  const at = LOADER_PAGES.indexOf(p);
  return (
    // The box stops every loader on the page, with no script.
    <div className="has-[[data-pause]:checked]:[&_svg]:[animation-play-state:paused] has-[[data-pause]:checked]:[&_svg_*]:![animation-play-state:paused]">
      <TemplatePage
        tool={{ name: 'Loaders', href: TOOL }} words={{ crumb: 'Loading animations', use: 'Edit this loader', more: 'More loaders' }}
        slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} og={`/og/loader-${p.slug}.jpg`}
        faq={[
          p.tip,
          { q: 'Does it need JavaScript?', a: 'No. It is an SVG moved by CSS, so it keeps going even while your page is busy.' },
          { q: 'What about people who prefer less motion?', a: 'The parts hold still and the loader fades gently, by the prefers-reduced-motion setting of their device.' },
          { q: 'Can I use it in commercial work?', a: 'Yes. What you make is yours, with no watermark and no credit to give.' },
        ]}
        steps={[
          `Open the ${small} in the tool, or start from one of the looks above.`,
          'Choose its colour, size, weight and speed. See it on white, on black, in a button and in a card.',
          'Copy the HTML and CSS, or the React component. Both take the text colour around them.',
          'Or download an animated SVG for an img tag, or a GIF for slides and email.',
        ]}
        media={
          <div className="flex flex-col gap-3">
            <Stage page={p} at={0} size={160} className="aspect-video w-full rounded-2xl" />
            <label className="flex items-center gap-2 self-start text-sm text-muted-foreground">
              <input type="checkbox" data-pause className="size-4 accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />
              Pause the animations
            </label>
          </div>
        }
        // The next four in the list, so that together the pages link to all of them.
        others={[1, 2, 3, 4].map((k) => LOADER_PAGES[(at + k) % LOADER_PAGES.length]).map((o) => ({ slug: o.slug, title: o.title.replace(/ generator$/, ''), media: <Stage page={o} at={0} size={48} className="size-full" /> }))}
      >
        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">In other looks</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {p.looks.slice(1).map(({ look, ground }, i) => (
              <li key={look.colour}>
                {/* A plain link: the tool starts in the browser and reads the address then. */}
                <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <Stage page={p} at={i + 1} size={72} className="aspect-video w-full rounded-xl" />
                  <span className="text-sm font-medium underline-offset-2 group-hover:underline">{look.colour} on {ground}, {(look.ms / 1000).toFixed(1)} s</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">HTML and CSS for this {small}</h2>
          <p className="mt-2 text-[0.9375rem] text-muted-foreground">Paste it where the loader should be. Change the colour and the two sizes to suit your page.</p>
          <pre tabIndex={0} role="region" aria-label="HTML code" className="mt-4 max-h-72 overflow-auto rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {loaderCode(p.looks[0].look, 'html')}
          </pre>
        </section>
      </TemplatePage>
    </div>
  );
}
