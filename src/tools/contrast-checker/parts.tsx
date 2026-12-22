// What the tool and the pages about it both show.
import type { CSSProperties } from 'react';
import { Icon } from '@/components/icon';

export const EDGE = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.35)]';

/** What a ratio is good for, in a few words. */
export const verdict = (ratio: number) => (ratio >= 7 ? 'Good for any text' : ratio >= 4.5 ? 'Good for text' : ratio >= 3 ? 'Only for large text and icons' : 'Too little for text and icons');

/**
 * Words that show a pair of colours, and may fail on purpose. The style sheet writes them, as a
 * part of the picture: there is nothing to select or to find, and no checker takes them for the
 * text of the page. What they show is said in words beside them.
 */
export const Drawn = ({ say, className = '', style }: { say: string; className?: string; style?: CSSProperties }) => <span aria-hidden="true" data-say={say} className={`before:content-[attr(data-say)] ${className}`} style={style} />;

/** Two letters in one colour on the other. */
export const Sample = ({ text, on, className = 'size-9 text-sm' }: { text: string; on: string; className?: string }) =>
  <Drawn say="Aa" className={`grid flex-none place-items-center rounded-lg font-semibold ${EDGE} ${className}`} style={{ background: on, color: text }} />;

export function Pass({ ok }: { ok: boolean }) {
  return <span className={`flex w-14 items-center justify-end gap-1 text-xs ${ok ? 'font-medium' : 'text-muted-foreground'}`}><Icon name={ok ? 'check' : 'xmark'} size={14} />{ok ? 'Pass' : 'Fail'}</span>;
}
