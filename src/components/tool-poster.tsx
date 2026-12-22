import Link from 'next/link';
import { btn, focusRing } from '@/lib/ui';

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

const NOT_STARTED = 'This tool did not start, because a part of the page is missing. Check your connection and reload. If that does not help, update your browser.';
const NO_SCRIPT = 'This tool runs in your browser with JavaScript, which is switched off here. Switch it on and reload the page.';
/**
 * Says that the tool did not start: when one of the page's scripts could not be fetched (nothing
 * starts then), or when it is still not there a while after everything has arrived. Written in old
 * JavaScript, as it also has to run in browsers that cannot read the tool's own.
 */
const WATCH = `(function(){
function say(){var n=document.getElementById('not-started');if(!n)return;n.hidden=false;document.getElementById('poster').removeAttribute('aria-busy');n.querySelector('button').onclick=function(){location.reload()}}
addEventListener('error',function(e){var s=e.target;if(s&&s.tagName==='SCRIPT'&&s.src.indexOf('/_next/static/')>0)say()},true);
addEventListener('load',function(){setTimeout(say,8000)});
})()`;

/**
 * What a tool shows before its script runs (the tools render in the browser only): its header
 * and a picture of what it makes. It is in the first HTML, so people and search engines see
 * the tool's name and something to look at straight away; the tool replaces it once loaded.
 */
export function ToolPoster({ name, image, note }: { name: string; image: string; /** Why the tool does not open. */ note?: string }) {
  const says = 'max-w-prose text-center text-sm';
  return (
    <div id="poster" className="flex min-h-svh flex-col bg-background text-foreground" aria-busy={!note}>
      <header className="flex h-[57px] items-center gap-3 border-b border-border bg-card px-4">
        <Brand compact />
        <span aria-hidden="true" className="text-muted-foreground">/</span>
        <h1 className="min-w-0 truncate text-[15px] font-medium">{name}</h1>
      </header>
      <div className="flex flex-1 flex-col items-center gap-5 p-3 lg:justify-center lg:p-5">
        {note ? <p role="alert" className={says}>{note}</p> : (
          <>
            <div id="not-started" role="alert" hidden className="flex flex-col items-center gap-3">
              <p className={says}>{NOT_STARTED}</p>
              <button type="button" className={btn}>Reload</button>
            </div>
            <noscript><p className={says}>{NO_SCRIPT}</p></noscript>
            <script dangerouslySetInnerHTML={{ __html: WATCH }} />
          </>
        )}
        <img src={image} alt="" width={1600} height={900} fetchPriority="high" className="h-auto max-h-[40svh] w-auto max-w-full rounded-lg lg:max-h-[70svh]" />
      </div>
    </div>
  );
}
