import Link from 'next/link';
import { focusRing } from '@/lib/ui';

/** The logo and name. It always goes home, to the list of tools. */
export function Brand({ as: Tag = 'span', compact = false }: { as?: 'h1' | 'span'; compact?: boolean }) {
  return (
    <Link href="/" className={`flex flex-none items-center gap-2.5 rounded-lg ${focusRing}`} aria-label="Healing Studio, all tools">
      <span aria-hidden="true" className="size-6 rounded-[7px] bg-[linear-gradient(135deg,#F2939B,#2350A5)]" />
      {/* compact: the logo alone on phones, where the tool's name needs the room. */}
      <Tag className={`text-[15px] font-bold tracking-tight whitespace-nowrap ${compact ? 'max-sm:sr-only' : ''}`}>Healing Studio</Tag>
    </Link>
  );
}

/** Shown in place of a tool that cannot draw at all without WebGL. */
export const NO_WEBGL = 'This tool needs WebGL, and your browser has it switched off. Turn on hardware acceleration in the browser settings and reload, or open this page in another browser.';

/**
 * What a tool shows before its script runs (the tools render in the browser only): its header
 * and a picture of what it makes. It is in the first HTML, so people and search engines see
 * the tool's name and something to look at straight away; the tool replaces it once loaded.
 */
export function ToolPoster({ name, image, note }: { name: string; image: string; /** Why the tool does not open. */ note?: string }) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground" aria-busy={!note}>
      <header className="flex h-[57px] items-center gap-3 border-b border-border bg-card px-4">
        <Brand compact />
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <h1 className="min-w-0 truncate text-[15px] font-medium">{name}</h1>
      </header>
      <div className={`flex flex-1 items-start justify-center p-3 lg:items-center lg:p-5 ${note ? 'flex-col gap-5 lg:justify-center' : ''}`}>
        {note && <p role="alert" className="max-w-prose self-center text-center text-sm">{note}</p>}
        { }
        <img src={image} alt="" width={1600} height={900} fetchPriority="high" className="h-auto max-h-[40svh] w-auto max-w-full rounded-lg lg:max-h-[70svh]" />
      </div>
    </div>
  );
}
