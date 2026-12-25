'use client';

// The way from a page into the tool: pictures chosen, dropped or pasted on the page go along, and the tool has them as soon as it opens.
import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState, useTransition } from 'react';
import { Icon } from '@/components/icon';
import { ANY_IMAGE, ONLY_LINK, isLink, useImageAccept, useImageDrop } from '@/lib/drop';
import { passFiles } from '@/lib/pass-files';

/** `to`: the tool. `query`: what it opens with (its starts.ts). */
function useBring(to: string, query: string) {
  const router = useRouter(), [going, go] = useTransition();
  return {
    going,
    bring(files: File[]) {
      if (!files.length) return;
      passFiles(files, query);
      go(() => router.push(to + query));
    },
    /** By the time somebody has found the picture, the tool is there. */
    soon: () => router.prefetch(to + query),
  };
}

interface Way { to: string; query: string; className: string; /** It asks an iPhone for its photos as they are, and not as JPG. */ heic?: boolean; /** The tool takes one picture at a time. */ one?: boolean; words?: string }
/** The button alone. `className`: its look. */
export function Choose({ to, query, className, heic, one, words = one ? 'Choose picture' : 'Choose pictures' }: Way) {
  const { going, bring, soon } = useBring(to, query), inputRef = useRef<HTMLInputElement>(null), accept = useImageAccept();
  /** The file input works before the script of the page is there: whoever was that quick has chosen already. */
  const early = useEffectEvent(() => { const input = inputRef.current!, files = [...input.files ?? []]; input.value = ''; bring(files); });
  useEffect(() => { queueMicrotask(early); }, []);
  return (
    <label className={`${className} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring`} onPointerEnter={soon}>
      <Icon name="image" />{going ? 'One moment…' : words}
      <input
        ref={inputRef} type="file" multiple={!one} accept={heic ? ANY_IMAGE : accept} className="sr-only" onFocus={soon}
        onChange={(e) => { const files = [...e.target.files ?? []]; e.target.value = ''; bring(files); }}
      />
    </label>
  );
}

/** The button, and the whole page as a place to drop pictures on. `drop`: what is said while files are held over it. */
export function Bring({ drop, ...way }: Way & { drop: string }) {
  const { bring } = useBring(way.to, way.query), [over, setOver] = useState(false), [link, setLink] = useState(false);
  useImageDrop((file, files) => { setLink(isLink(file)); bring(files); }, setOver);
  return (
    <>
      <Choose {...way} />
      <p className="w-full text-sm text-muted-foreground" role={link ? 'alert' : undefined}><span className="pointer-coarse:hidden">{link ? `${ONLY_LINK} ` : way.one ? 'Or drop it anywhere on this page, or paste it with Cmd/Ctrl+V. ' : 'Or drop them anywhere on this page, or paste one with Cmd/Ctrl+V. '}</span>{way.one ? 'It never leaves your device.' : 'They never leave your device.'}</p>
      {over && <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-foreground bg-background/80 text-lg font-semibold">{drop}</div>}
    </>
  );
}
