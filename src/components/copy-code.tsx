'use client';

// The button on a piece of code that stands on a page: it copies what is beside it.
import { useEffect, useState, type MouseEvent } from 'react';
import { say } from '@/lib/say';
import { focusRing } from '@/lib/ui';
import { Icon } from './icon';

const codeOf = (box: Element) => box.parentElement!.querySelector('pre')!;
/** Where scrollbars take room (Windows), it stands beside the one of the code and not on it. */
function beside(box: HTMLSpanElement | null) {
  if (!box) return;
  const code = codeOf(box), seen = new ResizeObserver(() => { box.style.right = `${code.offsetWidth - code.clientWidth}px`; });
  seen.observe(code);
  return () => seen.disconnect();
}

/** `of`: what the code is, for those who hear the button instead of seeing where it is. */
export function CopyCode({ of }: { of: string }) {
  const [said, setSaid] = useState('');
  useEffect(() => {
    if (!said) return;
    say(said);
    const later = setTimeout(() => setSaid(''), 2500);
    return () => clearTimeout(later);
  }, [said]);
  const copy = async (e: MouseEvent<HTMLButtonElement>) => {
    const code = codeOf(e.currentTarget.parentElement!);
    try {
      await navigator.clipboard.writeText(code.textContent!);
      setSaid('Copied');
    } catch {
      // The browser said no: then the code is marked, and one key is left to press.
      getSelection()?.selectAllChildren(code);
      setSaid('Press Cmd/Ctrl+C');
    }
  };
  // Long lines run out below it, softly.
  return (
    <span ref={beside} className="absolute top-0 right-0 flex items-center gap-1.5 rounded-r-2xl bg-muted p-2 before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:w-6 before:bg-linear-to-r before:from-transparent before:to-muted">
      {said && <span aria-hidden="true" className="rounded-full bg-foreground px-2.5 py-1 text-xs font-medium whitespace-nowrap text-background">{said}</span>}
      <button type="button" aria-label={`Copy the code: ${of}`} title="Copy" onClick={copy} className={`grid size-9 place-items-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground ${focusRing}`}>
        <Icon name={said === 'Copied' ? 'check' : 'copy'} />
      </button>
    </span>
  );
}
