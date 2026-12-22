import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { KIT_PAGES } from '@/data/kit-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { DesignKitLoader } from './loader';

const description = 'Free design token generator: colours by role, shadows, corners and motion in one CSS file or Tailwind 4 theme, for light and dark mode, with a guide for AI coding assistants.';

export const metadata: Metadata = {
  title: 'Design token generator: colours, shadows, corners and motion · Healing Studio',
  description,
  alternates: { canonical: '/tools/design-kit' },
  openGraph: {
    title: 'One design kit: colours, shadows, corners and motion · Healing Studio',
    description: 'Colours by role, shadows, corners and motion in one CSS file or Tailwind theme, with a guide for AI coding assistants. Free, in your browser.',
    url: '/tools/design-kit',
    images: [{ url: '/og/design-kit-tool.jpg', width: 1200, height: 630, alt: 'The same small interface in light and in dark, made with one design kit' }],
  },
};

const STEPS = [
  'Choose colours, shadows and motion: a ready-made set, or Yours from Colour scales, Shadows and Easing.',
  'Set how round the corners are, and try the sample in light and in dark: open the menu, flip the switch, send the report.',
  'Say how your site turns dark mode on: by the system setting or with a dark class.',
  'Download all in a ZIP: CSS, a Tailwind 4 theme, the loader, sounds if you chose them, and DESIGN.md, the guide for your coding assistant.',
];

const FAQ = [
  { q: 'What is a colour by role?', a: 'A name for the job, such as page, ink, line or primary, in place of a step such as blue-600. Each role knows its colour in light and in dark, so your code names the job once and both modes work.' },
  { q: 'How do I use it with Claude Code or Cursor?', a: 'Put DESIGN.md in your project and mention it in CLAUDE.md or AGENTS.md. It lists every variable, what it is for and the rules, so the assistant uses your kit and does not make up new values.' },
  { q: 'Does it work with shadcn/ui?', a: 'Yes. Choose the .dark class for dark mode, as shadcn/ui does. Both use the name --primary, so its buttons take your colour: set --primary-foreground to var(--on-primary) too, and the text on them reads. With a second colour both also use --accent, which shadcn/ui paints under the pointer, so rename one of the two.' },
  { q: 'Where do Yours come from?', a: 'From your last work in Colour scales, Shadows and Easing, kept in this browser. Nothing is sent anywhere.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: design kit',
    url: `${siteUrl}/tools/design-kit`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/design-kit-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function DesignKitPage() {
  preload('/tools/design-kit.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <DesignKitLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About the design kit</h2>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
          Colours, shadows, corners and motion decide how an interface feels, and they work best when they are chosen
          together. This tool puts them side by side in a working sample, then gives you one file with all of them.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to use it</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[15px] leading-relaxed">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Questions</h3>
            <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
              {FAQ.map((f) => (
                <details key={f.q} className="px-4 py-3">
                  <summary className="cursor-pointer text-[15px] font-medium marker:text-muted-foreground">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
        <h3 className="mt-10 text-lg font-semibold tracking-tight">By file</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {KIT_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/design-kit/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ generator$/, '')}</Link></li>
          ))}
        </ul>
      </section>
      <SiteFooter />
      {/* On phones the tool's action bar stays fixed at the bottom: keep the footer clear of it. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
