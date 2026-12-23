import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ALSO } from '@/data/also';
import { appFacts, faqFacts, shortTitle, wayFacts, type Question } from '@/lib/seo';
import { focusRing } from '@/lib/ui';
import { Breadcrumb, Facts, Questions } from './page-parts';

export interface TemplatePageProps {
  /** Words that differ when the page is not about a template. */
  words?: { use: string; more: string; how?: string };
  /** Sections of its own, between the example and the steps. */
  children?: ReactNode;
  /** The tool the template belongs to. */
  tool: { name: string; href: string };
  /** What the tool is opened with, after its address. */
  start?: string;
  /** The way into the tool, where it is more than a link: it gets the look of one. */
  open?: (className: string, words: string) => ReactNode;
  slug: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  steps: string[];
  faq: Question[];
  /** The example: a picture, or something of its own in its place. */
  image?: { src: string; width: number; height: number };
  media?: ReactNode;
  /** The example is a tall one: the words beside it stand at its top, and stay in view until it ends. */
  tall?: boolean;
  og: string;
  others: { slug: string; title: string; image?: { src: string; width: number; height: number }; media?: ReactNode; /** Fill the frame, for pictures that may be cut. */ cover?: boolean }[];
}

const cta = `inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:brightness-95 ${focusRing}`;

/**
 * The page of one template of a tool (/tools/<tool>/<template>): what it makes, an example, the
 * steps and questions, and the tool's other templates. "Use this template" is a plain link: the
 * tool starts in the browser and reads ?template= (or `start`) then.
 */
export function TemplatePage(p: TemplatePageProps) {
  const words: NonNullable<TemplatePageProps['words']> = p.words ?? { use: 'Use this template', more: 'More templates' };
  const path = `${p.tool.href}/${p.slug}`, way = [{ name: p.tool.name, path: p.tool.href }, { name: shortTitle(p.title), path }], also = ALSO[path];
  return (
    <>
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 lg:pt-12">
        <Breadcrumb way={way} />
        <div className={`grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] ${p.tall ? 'lg:items-start' : 'lg:items-center'}`}>
          <div className={`flex flex-col gap-4 ${p.tall ? 'lg:pt-8 lg:[@media(min-height:40rem)]:sticky lg:[@media(min-height:40rem)]:top-0' : ''}`}>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{p.title}</h1>
            <p className="text-lg leading-relaxed text-muted-foreground">{p.intro}</p>
            <p className="text-sm text-muted-foreground"><strong className="font-semibold text-foreground">Good for:</strong> {p.uses}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              {p.open?.(cta, words.use) ?? <a href={`${p.tool.href}${p.start ?? `?template=${p.slug}`}`} className={cta}>{words.use}</a>}
            </div>
          </div>
          {p.media ?? (p.image && <Image
            src={p.image.src}
            alt={`${shortTitle(p.title)}: an example made with Healing Studio`}
            width={p.image.width}
            height={p.image.height}
            priority
            sizes="(min-width: 1024px) 560px, 100vw"
            style={{ maxWidth: `calc(70svh * ${p.image.width / p.image.height})` }}
            className="mx-auto h-auto w-full rounded-2xl shadow-[0_0_0_1px_var(--border)]"
          />)}
        </div>

        {p.children}

        <section className="mt-14 grid grid-cols-1 gap-10 wrap-break-word lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{words.how ?? 'How to make it'}</h2>
            <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-[0.9375rem] leading-relaxed">
              {p.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
            <Questions faq={p.faq} />
          </div>
        </section>

        {also && (
          <section className="mt-14">
            <h2 className="text-2xl font-semibold tracking-tight">Goes well with</h2>
            <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {also.map((a) => (
                <li key={a.href}>
                  <Link href={a.href} className={`flex h-full flex-col gap-1 rounded-2xl border border-border p-4 hover:bg-muted ${focusRing}`}>
                    <span className="font-semibold tracking-tight">{a.title}</span>
                    <span className="text-sm leading-relaxed text-muted-foreground">{a.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-14">
          <h2 className="text-2xl font-semibold tracking-tight">{words.more}</h2>
          <ul className={`mt-5 grid grid-cols-2 gap-4 ${p.others.length === 5 ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'}`}>
            {p.others.map((o) => (
              <li key={o.slug}>
                <Link href={`${p.tool.href}/${o.slug}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <span className="grid aspect-video grid-rows-[100%] place-items-center overflow-hidden rounded-xl bg-muted shadow-[0_0_0_1px_var(--border)]">
                    {o.media ?? (o.image && <Image src={o.image.src} alt="" width={o.image.width} height={o.image.height} sizes="(min-width: 640px) 240px, 50vw" className={o.cover ? 'h-full w-full object-cover' : 'h-full w-auto max-w-full object-contain'} />)}
                  </span>
                  <span className="text-sm font-medium">{o.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Facts of={[appFacts({ name: p.title, path, description: p.description, image: p.og }), wayFacts(way), faqFacts(p.faq)]} />
    </>
  );
}
