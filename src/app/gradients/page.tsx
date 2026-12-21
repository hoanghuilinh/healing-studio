import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { FAMILIES } from '@/data/styles';
import { STYLE_PAGES } from '@/data/style-pages';
import { SiteFooter, SiteHeader } from './site-header';

export const metadata: Metadata = {
  title: 'Gradient styles: 34 free gradient generators · Healing Studio',
  description: 'Mesh, aurora, waves, grain, glass and more: 34 gradient styles you can edit for free and export as PNG, CSS or video.',
  alternates: { canonical: '/gradients' },
};

export default function GradientsPage() {
  return (
    <>
      <SiteHeader current="styles" />
      <main className="mx-auto w-full max-w-[1360px] px-4 pt-8 sm:px-6 lg:pt-12">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Gradient styles</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
          {STYLE_PAGES.length} free gradient generators in one studio. Pick a style to see examples, then open it and make it yours.
        </p>
        {FAMILIES.map((f) => (
          <section key={f.id} className="mt-12">
            <h2 className="text-2xl font-semibold tracking-tight">{f.label}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{f.hint}</p>
            <ul className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
              {STYLE_PAGES.filter((p) => p.style.family === f.id).map((p) => (
                <li key={p.slug}>
                  <Link href={`/gradients/${p.slug}`} className="group flex flex-col gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                    <Image src={`/gradients/${p.slug}.webp`} alt="" width={1600} height={900} sizes="(min-width: 1024px) 320px, (min-width: 640px) 33vw, 50vw" className="h-auto w-full rounded-xl shadow-[0_0_0_1px_var(--border)] transition-transform group-hover:scale-[1.02] motion-reduce:transition-none" />
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold">{p.style.name} gradient</span>
                      <span className="text-xs text-muted-foreground">{p.style.hint}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
