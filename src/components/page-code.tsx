// Code that stands on a page, with a button to copy it: by itself, or in a card that shows what it does. Apart from page-parts.tsx, because the button
// brings a script, and most pages have no code.
import type { ReactNode } from 'react';
import { focusRing } from '@/lib/ui';
import { CopyCode } from './copy-code';

/**
 * `label`: what it is, for those who do not see the words around it. `className`: the room around it, and how high it gets before it scrolls. `plain`: nothing
 * to copy, such as a list of files. `wrap`: one long line that is no code to read, or one that goes on below at a space (`words`), as a command does.
 */
export const Code = ({ label, of = label, children, className = 'max-h-96', plain, wrap }: { label: string; of?: string; children: string; className?: string; plain?: boolean; wrap?: boolean | 'words' }) => (
  <div className={`relative flex min-w-0 flex-col ${className}`}>
    <pre translate="no" tabIndex={0} role="region" aria-label={label} className={`min-h-0 flex-1 overflow-auto rounded-2xl bg-muted p-4 font-mono text-xs leading-relaxed ${plain ? '' : wrap === 'words' ? 'pr-19' : 'pr-14'} ${wrap ? `whitespace-pre-wrap ${wrap === 'words' ? 'wrap-break-word' : 'break-all'}` : ''} ${focusRing}`}>{children}</pre>
    {!plain && <CopyCode of={of} />}
  </div>
);

/** The same above what is in a frame, where it would cover the ring. */
const edge = 'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(127_127_127/0.25)]';
/** Picture, title, words and code: rows that cards beside each other share, so that each begins where the other's does. */
const box = 'grid min-w-0 grid-cols-1 grid-rows-subgrid gap-y-3 rounded-2xl border border-border bg-card p-3 sm:p-4';

/** One thing that goes wrong: how it looks, how it looks put right, and what to write, where that is code. Both are drawn by the reader's own browser. `bare`: they fill their frames. */
export function Case({ title, text, wrong, right, labels = ['Wrong', 'Right'], code, plain, bare }: { title: string; text: ReactNode; wrong: ReactNode; right: ReactNode; labels?: [string, string]; code?: string; plain?: boolean; bare?: boolean }) {
  return (
    <li className={`${box} ${code ? 'row-span-4' : 'row-span-3'}`}>
      <div aria-hidden="true" className="grid grid-cols-2 gap-2">
        {[wrong, right].map((node, i) => (
          <div key={labels[i]} className="flex min-w-0 flex-col gap-1.5">
            <div className={`relative overflow-clip rounded-lg bg-white text-[#17141F] ${edge} ${bare ? 'h-36' : 'grid h-28 content-center px-3'}`}>{node}</div>
            <span className="text-xs text-muted-foreground">{labels[i]}</span>
          </div>
        ))}
      </div>
      <h3 className="font-semibold tracking-tight">{title}</h3>
      <p className="text-sm text-muted-foreground">{text}</p>
      {code && <Code label={`${title}: the code`} of={title} className="max-h-80" plain={plain}>{code}</Code>}
    </li>
  );
}
/** One way to do something: how it looks, where there is something to see, a few words, and what to write. */
export function Sample({ title, text, code, className = 'h-40 bg-white text-[#17141F]', children }: { title: string; text: ReactNode; code: string; className?: string; children?: ReactNode }) {
  return (
    <li className={`${box} ${children ? 'row-span-4' : 'row-span-3'}`}>
      {children && <div aria-hidden="true" className={`relative overflow-clip rounded-lg ${edge} ${className}`}>{children}</div>}
      <h3 className="font-semibold tracking-tight">{title}</h3>
      <p className="text-sm text-muted-foreground">{text}</p>
      <Code label={`${title}: the code`} of={title} className="max-h-80">{code}</Code>
    </li>
  );
}
export const Cases = ({ children }: { children: ReactNode }) => <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 print:grid-cols-2">{children}</ul>;

