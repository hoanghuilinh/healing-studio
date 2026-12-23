import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { KIT_PAGES, kitImage, kitPageBySlug } from '@/data/kit-pages';
import { TemplatePage } from '@/components/template-page';
import { NOTHING, kitCode, kitOf, shownVars } from '@/tools/design-kit/files';
import { KIT_FORMATS } from '@/tools/design-kit/kit';
import { KitFile, KitLink, KitNames, KitPreview, KitProvider, KitScales } from '@/tools/design-kit/kit-starter';
import { pageMetadata, shortTitle } from '@/lib/seo';
import { Part } from '@/components/page-parts';
import { SiteFooter, SiteHeader } from '@/components/site-header';

const TOOL = '/tools/design-kit';

export function generateStaticParams() {
  return KIT_PAGES.map((p) => ({ slug: p.slug }));
}

// Every one is prerendered; unknown ones 404 in src/proxy.ts.
export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = kitPageBySlug((await params).slug);
  return p ? pageMetadata({
    path: `${TOOL}/${p.slug}`,
    title: `${p.title}, free`,
    description: p.description,
    image: `/og/kit-${p.slug}.jpg`,
    alt: p.title,
  }) : {};
}

export default async function DesignKitFilePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader cta={false} />
      <KitContent params={params} />
      <SiteFooter />
    </>
  );
}

/** What the small sample on the page reads, out of some hundred and fifty. */
const SEEN = ['page', 'surface', 'fill', 'line-strong', 'ink', 'ink-quiet', 'link', 'primary', 'on-primary', 'shadow-sm', 'radius-sm', 'radius-md', 'radius-lg', ...['success', 'warning', 'danger'].flatMap((s) => [`${s}-soft`, `on-${s}-soft`])];

async function KitContent({ params }: { params: Promise<{ slug: string }> }) {
  const p = kitPageBySlug((await params).slug);
  if (!p) notFound();
  const { file, mime } = KIT_FORMATS.find((f) => f.id === p.format)!, look = p.looks[0].set, kit = kitOf(look, NOTHING);
  const seen = (dark: boolean) => { const all = shownVars(kit, dark, p.format); return Object.fromEntries(SEEN.map((n) => [`--${n}`, all[`--${n}`]])); };
  const faq = [...p.faq, { q: 'Is it free?', a: 'Yes, with no sign-up. The file is yours to use in any project, paid work included.' }];
  return (
    <KitProvider slug={p.slug} look={look} format={p.format} file={file} mime={mime} first={{ light: seen(false), dark: seen(true), code: kitCode(kit, p.format) }}>
    <TemplatePage
      tool={{ name: 'Design kit', href: TOOL }} words={{ use: 'Open the design kit', more: 'Other files' }}
      slug={p.slug} title={p.title} description={p.description} intro={p.intro} uses={p.uses} faq={faq} steps={p.steps}
      open={(className, words) => <KitLink className={className}>{words}</KitLink>} media={<KitPreview />} og={`/og/kit-${p.slug}.jpg`}
      others={KIT_PAGES.filter((o) => o !== p).map((o) => ({ slug: o.slug, title: shortTitle(o.title), image: kitImage(o.slug) }))}
    >
      <Part title="The file you get" note="In the color and with the corners you chose above. It is made in your browser and sent nowhere."><KitFile /></Part>
      {p.names && <Part title="Its colors by name" note="Light on the left, dark on the right, with the text color that goes on each."><KitNames names={p.names} /></Part>}
      {p.scales && <Part title="Its colors by name" note="Ten shades of each, from 0 to 9. Filled buttons are shade 6."><KitScales scales={p.scales} /></Part>}
      <section className="mt-14">
        <h2 className="text-2xl font-semibold tracking-tight">Start from another one</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {p.looks.slice(1).map((l, i) => (
            <li key={l.label}>
              {/* A plain link: the tool starts in the browser and reads the address then. */}
              <a href={`${TOOL}?template=${p.slug}&look=${i + 1}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <Image src={kitImage(p.slug, i + 1).src} alt="" width={640} height={360} sizes="(min-width: 640px) 320px, 100vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)]" />
                <span className="text-sm font-medium underline-offset-2 group-hover:underline">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </TemplatePage>
    </KitProvider>
  );
}
