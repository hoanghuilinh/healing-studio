import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { SCALE_PAGES } from '@/data/surface-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { ColorScaleLoader } from './loader';

const description = 'Free colour scale generator: turn a brand color into eleven steps, 50 to 950, each made to meet a WCAG contrast ratio. Export CSS variables, a Tailwind theme or design tokens.';

export const metadata: Metadata = {
  title: 'Colour scale generator with WCAG contrast: 50 to 950 · Healing Studio',
  description,
  alternates: { canonical: '/tools/color-scale' },
  openGraph: {
    title: 'Colour scale generator with WCAG contrast · Healing Studio',
    description: 'A brand colour in eleven steps, 50 to 950, each made to meet a contrast ratio. CSS, Tailwind and design tokens. Free, in your browser.',
    url: '/tools/color-scale',
    images: [{ url: '/og/color-scale-tool.jpg', width: 1200, height: 630, alt: 'Three colour scales from 50 to 950' }],
  },
};

const STEPS = [
  'Pick your brand colour, or paste its hex code. Add up to six colours, and a grey tinted to match the first.',
  'Keep my colour puts your exact colour at the step nearest to it. Turn it off to have every step meet its ratio.',
  'Click a scale and check each step as text on white, on black, or on the lightest and darkest step.',
  'Open Roles to see which step does which job, such as page, ink, line or primary, in light and in dark. Turn on Export roles to have them in your file.',
  'Download CSS, a Tailwind theme, design tokens or SVG. Click any step to copy it.',
];

const FAQ = [
  { q: 'What do the steps promise?', a: 'On white, 500 and darker reach 3:1 (large text and icons), 600 and darker 4.5:1 (WCAG AA text), and 700 and darker 7:1 (AAA), whatever the hue. Your own colour, if you keep it exact, may differ: its real ratio is shown.' },
  { q: 'Why does the same step look equally dark in every colour?', a: 'Each step is solved for its contrast ratio, not for a fixed lightness, so blue 600 and yellow 600 can swap places without breaking legibility.' },
  { q: 'Does it work with Tailwind?', a: 'Yes. The Tailwind export is a version 4 theme, so classes such as bg-blue-600 and text-blue-700 use your colours.' },
  { q: 'What are roles?', a: 'Names for the job a colour does: page, surface, ink, line, primary, danger and so on. Each one points to a step in light and another in dark, and is checked against what it sits on, so your code never picks a step by hand.' },
  { q: 'What is OKLCH?', a: 'A way to write colours by lightness, chroma and hue as people see them. Steps keep one hue in OKLCH, so a blue does not turn purple as it gets lighter.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: colour scales',
    url: `${siteUrl}/tools/color-scale`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/color-scale-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function ColorScalePage() {
  preload('/tools/color-scale.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <ColorScaleLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About colour scales</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          A design system needs more than one brand colour: it needs light tints for backgrounds, strong steps for buttons
          and dark ones for text. This tool makes all eleven from one colour, and makes sure people can read them.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">How to use it</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Questions</h3>
            <div className="mt-4 flex flex-col divide-y divide-border rounded-2xl border border-border">
              {FAQ.map((f) => (
                <details key={f.q} className="px-4 py-3">
                  <summary className="cursor-pointer text-[0.9375rem] font-medium marker:text-muted-foreground">{f.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
        <h3 className="mt-10 text-lg font-semibold tracking-tight">Examples</h3>
        <ul className="mt-4 flex flex-wrap gap-2">
          {SCALE_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/color-scale/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/, 50 to 950$/, '')}</Link></li>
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
