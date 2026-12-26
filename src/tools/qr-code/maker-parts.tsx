'use client';

// What the makers of the pages under /tools/qr-code share besides src/components/maker.tsx.
import { createContext, use, useState, type MouseEvent, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { makingOf } from '@/components/maker';
import { off } from '@/lib/off';
import { passText } from '@/lib/pass-text';
import { btn } from '@/lib/ui';
import type { LoadedImage } from '@/lib/upload';
import { useRun } from '@/state/run';
import type { Paint, Settings } from './settings';
import type { useCode } from './use-code';

const making = makingOf<Settings>('/tools/qr-code');
export const useMaking = making.useMaking;

/** What is not among the settings, as it is never kept: a password, and a picture with the file it came from. */
interface Beside { password: string; setPassword: (v: string) => void; logo: { image: LoadedImage; file: File } | null; setLogo: (logo: { image: LoadedImage; file: File }) => void }
const Kept = createContext<Beside | null>(null);
export const useBeside = () => use(Kept)!;

export function Maker({ start, password: first = '', children }: { start: Settings; password?: string; children: ReactNode }) {
  const [password, setPassword] = useState(first), [logo, setLogo] = useState<Beside['logo']>(null);
  return <making.Maker start={start}><Kept value={{ password, setPassword, logo, setLogo }}>{children}</Kept></making.Maker>;
}
/** The way into the tool. The password and the picture go along in the storage of this tab, and are taken out of it there. */
export function ToolLink({ className, children }: { className: string; children: ReactNode }) {
  const { set } = useMaking(), { password, logo } = useBeside();
  const along = async (e: MouseEvent<HTMLAnchorElement>) => {
    // In another tab there is nothing to take out: what was left here would stay.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (set.kind === 'wifi' && password) passText(`wifi:${password}`);
    if (set.sign !== 'own' || !logo) return;
    const { href } = e.currentTarget, { svg } = logo.image;
    e.preventDefault();
    await import('@/lib/upload').then((m) => m.handOffImage(svg ? new Blob([svg], { type: 'image/svg+xml' }) : logo.file, logo.file.name)).catch(() => false);
    location.assign(href);
  };
  return <making.ToolLink className={className} onOpen={(e) => void along(e)}>{children}</making.ToolLink>;
}

/** The colors of a code, as a stripe on its ground. */
export const Stripe = ({ ink, second, ground }: Paint) => <span className="flex size-full p-1" style={{ background: ground }}><span className="flex-1 rounded-[4px]" style={{ background: second ? `linear-gradient(in oklab 90deg, ${ink}, ${second})` : ink }} /></span>;
/** What happens when somebody scans it, what would keep a scanner from reading it, and the button that puts that right. */
export function Verdict({ code: { said, wrong, found: [worst] }, beside }: { code: ReturnType<typeof useCode>; beside?: boolean }) {
  const { update } = useMaking();
  return (
    <div className={`flex min-w-0 flex-col gap-2 text-xs text-muted-foreground ${beside ? '@md:items-center @md:text-center @max-md:items-start' : 'items-center text-center'}`}>
      <div role="status" className="flex flex-col gap-0.5">
        <p className="text-sm font-medium text-foreground wrap-anywhere">{wrong ?? said.says}</p>
        {!wrong && (worst ? <p><strong className="font-semibold text-foreground">{worst.grade === 2 ? 'Hard to scan.' : 'Some may miss it.'}</strong> {worst.says}</p> : <p className={`flex items-center gap-1 ${beside ? '@md:justify-center' : 'justify-center'}`}><Icon name="check" />Easy to scan</p>)}
      </div>
      {!wrong && worst?.fix && <button type="button" className={`${btn} h-8 px-3 text-xs`} onClick={() => update(worst.fix!.set)}>{worst.fix.label}</button>}
    </div>
  );
}

/** The files, and other things to do with it (`children`). What goes wrong is said next to them. `px`: how many pixels wide the picture is, `cm`: how wide both say they are. */
export function Take({ code: { said, look, photo, drawing, wrong }, password, px = 2048, cm, children }: { code: ReturnType<typeof useCode>; password: string; px?: number; cm?: number; children?: (run: (what: () => Promise<void>, otherwise: string) => void, busy: boolean) => ReactNode }) {
  const { busy, says, run: start, say } = useRun();
  const run: typeof start = (what, otherwise) => { if (wrong) say(wrong); else start(what, otherwise); };
  const save = (format: 'png' | 'svg') => run(async () => (await import('./make-file')).saveFile({ set: look, password, drawing: drawing!, own: photo, says: said.says }, format, px, cm), 'The picture could not be made. Try again.');
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children?.(run, !!busy)}
      <button type="button" className={btn} {...off(busy)} onClick={() => save('png')}><Icon name="download" />Download PNG</button>
      <button type="button" className={btn} {...off(busy)} onClick={() => save('svg')}><Icon name="download" />Download SVG</button>
      <span role="status" className="text-xs text-muted-foreground empty:hidden">{says}</span>
    </div>
  );
}
