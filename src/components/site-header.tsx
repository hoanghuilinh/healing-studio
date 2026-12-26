import { REPORT_URL } from '@/lib/site';
import { Link } from './link';

const link = 'inline-flex h-8 items-center rounded-full px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const tab = (on: boolean) => `${link} ${on ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'} max-sm:flex-1 max-sm:justify-center`;

/** Where the gradient tool lives. Links to it are plain <a>: it reads ?style= and #d= when it starts. */
export const GRADIENT_TOOL = '/tools/gradient';

/** Header for the server-rendered pages. Tools are listed on the home page, so the nav stays short as tools are added. */
export function SiteHeader({ current, cta = true }: { current?: 'tools' | 'styles'; cta?: boolean }) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-card px-4 py-2.5">
      <Link href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <span aria-hidden="true" className="brand-mark size-6 rounded-[7px] bg-[linear-gradient(135deg,#F2939B,#2350A5)]" />
        <span translate="no" className="text-[0.9375rem] font-bold tracking-tight">Healing Studio</span>
      </Link>
      <nav aria-label="Main" className="flex gap-0.5 rounded-full bg-muted p-[3px] max-sm:order-last max-sm:w-full">
        <Link href="/" aria-current={current === 'tools' ? 'page' : undefined} className={tab(current === 'tools')}>Tools</Link>
        <Link href="/gradients" aria-current={current === 'styles' ? 'page' : undefined} className={tab(current === 'styles')}>Styles</Link>
      </nav>
      <div className="flex-1" />
      {/* The one yellow button: not where the page has its own (home, screenshot templates). */}
      {cta && current !== 'tools' && (
        <a href={GRADIENT_TOOL} className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-sm:hidden">
          Make a gradient
        </a>
      )}
    </header>
  );
}

const footLink = 'whitespace-nowrap rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border px-4 py-8 text-center text-sm text-muted-foreground">
      Healing Studio is free and open source under the <a className={footLink} href="/licenses.txt">MIT license</a>.{' '}
      <a className={footLink} href="https://github.com/hoanghuilinh/healing-studio">Source on GitHub</a>
      {' · '}
      <Link className={footLink} href="/whats-new">What&apos;s new</Link>
      {' · '}
      <Link className={footLink} href="/privacy">Privacy</Link>
      {' · '}
      <a className={footLink} href={REPORT_URL}>Report an issue</a>
    </footer>
  );
}
