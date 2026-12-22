import type { Metadata } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { SHADOW_PAGES } from '@/data/surface-pages';
import { siteUrl } from '@/lib/site';
import { SiteFooter } from '../../gradients/site-header';
import { ShadowLoader } from './loader';

const description = 'Free CSS box-shadow generator: five smooth, layered shadows from one light, for light and dark mode. Export CSS variables, a Tailwind 4 theme, design tokens or an AI guide.';

export const metadata: Metadata = {
  title: 'CSS shadow generator: five smooth, layered box-shadows · Healing Studio',
  description,
  alternates: { canonical: '/tools/shadow' },
  openGraph: {
    title: 'Smooth layered shadows for CSS and Tailwind · Healing Studio',
    description: 'Five smooth shadows from one light, for light and dark mode. CSS, Tailwind, design tokens or an AI guide. Free, in your browser.',
    url: '/tools/shadow',
    images: [{ url: '/og/shadow-tool.jpg', width: 1200, height: 630, alt: 'Five cards, each higher off the page than the last' }],
  },
};

const STEPS = [
  'Start from a preset, then set the light, distance, softness and strength. Every level follows.',
  'Look at the five levels in light and in dark mode, or see them on cards, a menu and a dialog.',
  'Tint the shadow with a colour close to your page for a natural look, and choose whether surfaces get a hairline edge.',
  'Download CSS, a Tailwind 4 theme, design tokens or an AI guide. Click any level to copy it.',
];

const FAQ = [
  { q: 'Why stack several shadows?', a: 'A single blur fades evenly, which no real light does. A tight layer grounds the surface and wider, fainter ones carry it away, so the shadow looks soft without going grey.' },
  { q: 'What happens in dark mode?', a: 'Shadows barely show on a dark page, so the dark set is about three times stronger and always black. With the hairline edge on, a faint light line marks each surface. Make raised surfaces lighter than the page too.' },
  { q: 'Does it work with Tailwind?', a: 'Yes. The export is a Tailwind 4 theme: shadow-xs, shadow-sm, shadow-md, shadow-lg and shadow-xl use your shadows, and change by themselves in dark mode.' },
  { q: 'What is the AI guide?', a: 'A short Markdown file with the values and the rules for using them. Give it to Claude, Cursor or another coding assistant, so it uses your shadows and does not make up new ones.' },
  { q: 'Is it free?', a: 'Yes, with no sign-up and no watermark. Healing Studio is open source under the MIT licence.' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Healing Studio: shadows',
    url: `${siteUrl}/tools/shadow`,
    applicationCategory: 'DesignApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description,
    image: `${siteUrl}/og/shadow-tool.jpg`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];

export default function ShadowPage() {
  preload('/tools/shadow.webp', { as: 'image', fetchPriority: 'high' }); // the poster shown until the tool loads
  return (
    <>
      {/* The tool renders in the browser only; keep the space so the text below never jumps. */}
      <div className="min-h-svh">
        <ShadowLoader />
      </div>
      <section aria-labelledby="about" className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6">
        <h2 id="about" className="text-2xl font-semibold tracking-tight">About shadows</h2>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">
          One box-shadow looks like a grey smudge. Real shadows are dark and tight near the surface and fade as they
          spread. This tool stacks a few layers to do that, at five heights that all share one light.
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
          {SHADOW_PAGES.map((p) => (
            <li key={p.slug}><Link href={`/tools/shadow/${p.slug}`} className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{p.title.replace(/ in CSS$/, '')}</Link></li>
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
