import type { Metadata } from 'next';
import { Link } from '@/components/link';

export const metadata: Metadata = { title: 'Page not found · Healing Studio', robots: { index: false } };

export default function NotFound() {
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-background p-5">
      <div
        aria-hidden="true"
        className="absolute -inset-[20%] opacity-80 blur-[60px] motion-safe:animate-[drift_18s_ease-in-out_infinite_alternate] dark:opacity-40"
        style={{
          background:
            'radial-gradient(40% 45% at 25% 30%, #f2a7b7, transparent 70%), radial-gradient(45% 50% at 75% 25%, #8fa8ff, transparent 70%), radial-gradient(50% 50% at 60% 80%, #b593f0, transparent 70%), radial-gradient(40% 40% at 20% 80%, #ffd3a1, transparent 70%)',
        }}
      />
      <div className="relative w-full max-w-md rounded-3xl bg-card/80 p-9 text-center shadow-2xl backdrop-blur-xl">
        <p className="text-sm font-medium tracking-[0.12em] text-muted-foreground">404</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">This page drifted off</h1>
        <p className="mt-3 mb-7 leading-relaxed text-muted-foreground">The link may be old or mistyped. Your saved gradients are safe in the studio.</p>
        <Link href="/" className="inline-flex h-11 items-center rounded-full bg-foreground px-5 font-semibold text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
          Back to the studio
        </Link>
      </div>
    </main>
  );
}
