'use client';

// The way from a page into the tool: pictures chosen, dropped or pasted on the page go along, and the tool has them as soon as it opens.
import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState, useTransition } from 'react';
import { Icon } from '@/components/icon';
import { ANY_IMAGE, useImageAccept, useImageDrop } from '@/lib/drop';
import { passFiles } from '@/lib/pass-files';

const TOOL = '/tools/image-compressor';

/** `query`: what the tool opens with (starts.ts). */
function useBring(query: string) {
  const router = useRouter(), [going, go] = useTransition();
  return {
    going,
    bring(files: File[]) {
      if (!files.length) return;
      passFiles(files, query);
      go(() => router.push(TOOL + query));
    },
    /** By the time somebody has found the picture, the tool is there. */
    soon: () => router.prefetch(TOOL + query),
  };
}

/** The button alone. `className`: its look. `heic`: it asks an iPhone for its photos as they are, and not as JPG. */
export function Choose({ query, className, heic, words = 'Choose pictures' }: { query: string; className: string; heic?: boolean; words?: string }) {
  const { going, bring, soon } = useBring(query), inputRef = useRef<HTMLInputElement>(null), accept = useImageAccept();
  /** The file input works before the script of the page is there: whoever was that quick has chosen already. */
  const early = useEffectEvent(() => { const input = inputRef.current!, files = [...input.files ?? []]; input.value = ''; bring(files); });
  useEffect(() => { queueMicrotask(early); }, []);
  return (
    <label className={`${className} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring`} onPointerEnter={soon}>
      <Icon name="image" />{going ? 'One moment…' : words}
      <input
        ref={inputRef} type="file" multiple accept={heic ? ANY_IMAGE : accept} className="sr-only" onFocus={soon}
        onChange={(e) => { const files = [...e.target.files ?? []]; e.target.value = ''; bring(files); }}
      />
    </label>
  );
}

/** The button, and the whole page as a place to drop pictures on. `drop`: what is said while files are held over it. */
export function Bring({ query, drop, className, heic, words }: { query: string; drop: string; className: string; heic?: boolean; words?: string }) {
  const { bring } = useBring(query), [over, setOver] = useState(false);
  useImageDrop((_, files) => bring(files), setOver);
  return (
    <>
      <Choose query={query} className={className} heic={heic} words={words} />
      <p className="w-full text-sm text-muted-foreground"><span className="pointer-coarse:hidden">Or drop them anywhere on this page, or paste one with Cmd/Ctrl+V. </span>They never leave your device.</p>
      {over && <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">{drop}</div>}
    </>
  );
}
