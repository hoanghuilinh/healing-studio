/* eslint-disable @next/next/no-html-link-for-pages -- the Studio runs in the browser only; a full load lets it read the address before it starts. */
import Link from 'next/link';
import { REPORT_URL } from '@/lib/site';

const link = 'inline-flex h-8 items-center rounded-full px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Header for the server-rendered pages under /gradients. */
export function SiteHeader({ current }: { current?: 'styles' }) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-card px-4 py-2.5">
      <a href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <span aria-hidden="true" className="size-6 rounded-[7px] bg-[linear-gradient(135deg,#F2939B,#2350A5)]" />
        <span className="text-[15px] font-bold tracking-tight">Healing Studio</span>
      </a>
      <nav aria-label="Main" className="flex gap-0.5 rounded-full bg-muted p-[3px] max-sm:order-last max-sm:w-full">
        <a href="/" className={`${link} text-muted-foreground hover:text-foreground max-sm:flex-1 max-sm:justify-center`}>Studio</a>
        <a href="/#gallery" className={`${link} text-muted-foreground hover:text-foreground max-sm:flex-1 max-sm:justify-center`}>Gallery</a>
        <Link
          href="/gradients"
          aria-current={current === 'styles' ? 'page' : undefined}
          className={`${link} ${current === 'styles' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'} max-sm:flex-1 max-sm:justify-center`}
        >
          Styles
        </Link>
      </nav>
      <div className="flex-1" />
      <a href="/" className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-sm:hidden">
        Open the Studio
      </a>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border px-4 py-8 text-center text-sm text-muted-foreground">
      Healing Studio is free and open source under the MIT licence.{' '}
      <a className="underline underline-offset-2 hover:text-foreground" href="https://github.com/hoanghuilinh/healing-studio">Source on GitHub</a>
      {' · '}
      <a className="underline underline-offset-2 hover:text-foreground" href={REPORT_URL}>Report an issue</a>
    </footer>
  );
}
