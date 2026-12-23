import { useEffect, useEffectEvent, type FocusEvent, type MouseEvent, type RefObject } from 'react';

type Field = HTMLInputElement | HTMLTextAreaElement;
let entered: EventTarget | null = null;
/**
 * For a field that holds one value: going into it selects all of it, so that what is typed or pasted
 * takes its place. Safari drops a selection made on focus once the press is over, after the click even,
 * so it is made again then, unless the press selected a part. Any later press sets the caret as usual.
 */
export const selectsAll = {
  onFocus: (e: FocusEvent<Field>) => { entered = e.currentTarget; e.currentTarget.select(); },
  onClick: (e: MouseEvent<Field>) => {
    const field = e.currentTarget, fresh = entered === field;
    entered = null;
    if (fresh) requestAnimationFrame(() => { if (field.selectionStart === field.selectionEnd) field.select(); });
  },
  onKeyUp: () => { entered = null; },
};

/**
 * For the main part of a tool. Below 1024px, or zoomed in, the picture and the actions lie over its panels, and Firefox
 * leaves a control where it is when some of it shows. One reached with the keyboard comes into full view, up to its scroll margin.
 */
export const wholeInView = (e: FocusEvent) => { if (e.target.matches('.tool-panel :is(a, button):focus-visible')) e.target.scrollIntoView({ block: 'nearest' }); };

/**
 * What was typed into a field of a finished page before its script arrived: the page shows it and
 * knows nothing of it. Hands it over once, when the field comes to life. By then a <textarea> has
 * lost it again: src/lib/early-script.ts, which is in every page, wrote it down.
 */
export function useEarlyText(fieldRef: RefObject<Field | null>, take: (text: string) => void) {
  const handOver = useEffectEvent(() => { const field: (Field & { early?: string }) | null = fieldRef.current, text = field && (field.early ?? field.value); if (field && text !== null && text !== field.defaultValue) take(text); });
  useEffect(() => { handOver(); }, []);
}

/** What somebody types to search, in small letters and in one spelling: "Grey colour" finds "gray color". */
export const plain = (s: string) => s.toLowerCase().replace(/colour/g, 'color').replace(/grey/g, 'gray').replace(/centre/g, 'center');
