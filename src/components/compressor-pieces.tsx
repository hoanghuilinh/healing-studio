// What the pages under /tools/image-compressor are put together from, beside the parts that all pages share: pictures out of public/compress, and what is
// drawn on the cards between them.
import type { ReactNode } from 'react';
import { Icon } from './icon';
import { ring } from './page-parts';

/** What a page brings of its own. `drop`: what is said while files are held over it. `around` and `open`: when more than the usual button leads into the tool. */
export interface Own { drop: string; media: ReactNode; parts: ReactNode; thumb: ReactNode; around?: (page: ReactNode) => ReactNode; open?: (className: string) => ReactNode }

export const n = (v: number) => v.toLocaleString('en-US');
/** A size of a file. The number and the unit stay on one line. */
export const size = (kb: number) => (kb < 1000 ? `${kb}\u00a0KB` : `${(kb / 1000).toFixed(1)}\u00a0MB`);
export const file = (name: string) => `/compress/${name}`;
/** What is told of a picture in small letters. */
export const Note = ({ children }: { children: ReactNode }) => <p className="mt-3 text-xs text-muted-foreground">{children}</p>;
/** What stands beside the title. In one column it does not grow past the pictures in it. */
export const Media = ({ children }: { children: ReactNode }) => <div className="w-full max-w-[640px] min-w-0 lg:max-w-none">{children}</div>;
/** One pixel of the picture for one of the page: nothing is hidden by making it smaller. */
export const Whole = ({ src, alt, at = 'object-center', first }: { src: string; alt: string; at?: string; first?: boolean }) => <img src={file(src)} alt={alt} width={640} height={480} decoding="async" fetchPriority={first ? 'high' : 'low'} className={`size-full object-none ${at}`} />;
/** A small place in a picture, two times as large. */
export const Close = ({ src }: { src: string }) => <img src={file(src)} alt="" width={108} height={72} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover [image-rendering:pixelated]" />;
export const Photo = ({ of, className = '', large, now }: { of: string; className?: string; /** For a share card. */ large?: string; now?: boolean }) => <img src={file(`${of}.jpg`)} data-large={large && file(large)} alt="" width={480} height={320} loading={now ? undefined : 'lazy'} decoding="async" className={`absolute inset-0 size-full object-cover ${className}`} />;

/** A file that a program does not know: its sign, and nothing of the picture. */
export const Unknown = ({ className, children }: { className: string; children?: ReactNode }) => <span className={`absolute inset-y-0 left-0 bg-[#E4E1EA] text-[#17141F] ${className}`}><span className="absolute top-1/2 left-1/4 flex -translate-1/2 flex-col items-center gap-2"><Icon name="file-image" />{children}</span></span>;
/** What is behind a picture that can be seen through, as programs show it. How large the squares are is up to the place. */
export const CLEAR = 'bg-white bg-[conic-gradient(#D9D6E0_25%,transparent_0_50%,#D9D6E0_0_75%,transparent_0)]';
/** One line of a table about pictures: a small one, and what it is. `whole`: nothing of it is cut off. */
export const Named = ({ picture, whole, children }: { picture: string; whole?: boolean; children: string }) => (
  <span className="flex items-center gap-3">
    <img src={file(picture)} alt="" width={72} height={48} loading="lazy" decoding="async" className={`h-10 w-15 flex-none rounded-md max-sm:hidden bg-white ${ring} ${whole ? 'object-contain px-1' : 'object-cover'}`} />{children}
  </span>
);
/** One bar of a chart: what it is, how much, and how long that is beside the longest, from 0 to 1. */
export const Bar = ({ name, more, value, part, className = '' }: { name: string; more: string; value: string; part: number; className?: string }) => (
  <li className={`text-sm ${className}`}>
    <p className="flex justify-between gap-x-3"><span><strong className="font-semibold">{name}</strong> <span className="text-muted-foreground tabular-nums">{more}</span></span><span className="font-semibold tabular-nums">{value}</span></p>
    <span aria-hidden="true" className="mt-1.5 block h-3 rounded-r-sm bg-foreground/70" style={{ width: `${part * 100}%` }} />
  </li>
);

/** What a photo may say about somebody. */
const TELLS: [string, string][] = [['Where it was taken', '48.8462° N, 2.3372° E'], ['When', '18 October 2026, 09:12'], ['Camera', 'Garden phone 7, C02F8QX1'], ['By', 'Mai Tran']];
export const Tells = ({ className, struck, many }: { className: string; struck?: boolean; many?: number }) => (
  <span className={`flex flex-col gap-[0.5em] rounded-[0.8em] bg-[#17141F]/90 p-[1em] leading-snug text-white ${className}`}>
    {TELLS.slice(0, many).map(([what, is]) => <span key={what} className="flex flex-col"><span className="text-[0.82em] text-white/75">{what}</span><span className={`font-semibold tabular-nums ${struck ? 'line-through decoration-[#FFB4A8] decoration-[0.14em]' : ''}`}>{is}</span></span>)}
  </span>
);

/** For the links between the pages, and large on the cards of shared links: all of it is measured by the width of its frame. */
export const Thumb = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className="@container relative block size-full overflow-clip"><span className={`absolute inset-0 ${className}`}>{children}</span></span>;
export const Tag = ({ children, className }: { children: ReactNode; className: string }) => <span className={`absolute rounded-full bg-[#17141F] px-[0.7em] py-[0.25em] text-[6.4cqw] leading-tight font-semibold tracking-tight whitespace-nowrap text-white ${className}`}>{children}</span>;
export const Edge = () => <span className="absolute inset-y-0 left-1/2 w-[0.7cqw] -translate-x-1/2 bg-[#2F5BFF]"><span className="absolute top-1/2 left-1/2 grid size-[12cqw] -translate-1/2 place-items-center rounded-full bg-[#2F5BFF] text-white [&>svg]:size-[6cqw]"><Icon name="swap" /></span></span>;
