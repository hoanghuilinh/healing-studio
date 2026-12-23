'use client';

// What the makers of the pages under /tools/qr-code share besides src/components/maker.tsx.
import { createContext, use, useState, type MouseEvent, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { Looks, makingOf } from '@/components/maker';
import { CARD_LOOKS, type CardLook } from '@/data/qr-looks';
import { whyFailed } from '@/lib/not-loaded';
import { passText } from '@/lib/pass-text';
import { saveBlob } from '@/lib/save';
import { btn } from '@/lib/ui';
import type { LoadedImage } from '@/lib/upload';
import { paintOf } from './card-words';
import { makeFile } from './make-file';
import { CORNERS, DEFAULTS, type Settings } from './settings';
import { markPaths } from './shapes';
import { fileOf, type useCode } from './use-code';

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

const MARK = markPaths(7, 0, CORNERS.soft.r, CORNERS.soft.r);
/** The colors of a code, as a stripe on its ground. */
export const Stripe = ({ ink, second, ground }: Omit<CardLook, 'paint'>) => <span className="flex size-full p-1" style={{ background: ground }}><span className="flex-1 rounded-[4px]" style={{ background: second ? `linear-gradient(in oklab 90deg, ${ink}, ${second})` : ink }} /></span>;
/** Ready colors, each as a small card. For a code by itself only those that differ without one. */
export function CardLooks({ now, card, onPick }: { now: CardLook; card: boolean; onPick: (look: CardLook) => void }) {
  return (
    <Looks label="Ready colors" looks={card ? CARD_LOOKS : CARD_LOOKS.filter((l) => l.set.paint !== 'paper')} on={(l) => now.ink === l.ink && now.second === l.second && now.ground === l.ground && (!card || now.paint === l.paint)} columns={card ? 'grid-cols-4 min-[30rem]:grid-cols-8' : 'grid-cols-4 min-[30rem]:grid-cols-7'} onPick={onPick}
      draw={(l) => {
        if (!card) return <Stripe {...l} />;
        const { inks } = paintOf({ ...DEFAULTS, ...l }, { size: 'a6', paint: l.paint, plain: false });
        return <span className="grid size-full grid-rows-[100%] place-items-center" style={{ background: inks.length > 1 ? `linear-gradient(135deg, ${inks.join(', ')})` : inks[0] }}><svg viewBox="-1.5 -1.5 10 10" aria-hidden="true" className="h-[70%] rounded-[3px]" style={{ background: l.ground }} fill={l.ink}><path d={MARK.frame + MARK.middle} /></svg></span>;
      }}
    />
  );
}

/** What happens when somebody scans it, and what would keep a scanner from reading it. */
export function Verdict({ code: { said, wrong, found } }: { code: ReturnType<typeof useCode> }) {
  return (
    <div role="status" className="flex flex-col gap-0.5 text-center text-xs text-muted-foreground">
      <p className="text-sm font-medium text-foreground wrap-anywhere">{wrong ?? said.says}</p>
      {!wrong && (found.length ? <p><strong className="font-semibold text-foreground">{found[0].grade === 2 ? 'Hard to scan.' : 'Some may miss it.'}</strong> {found[0].says}</p> : <p className="flex items-center justify-center gap-1"><Icon name="check" />Easy to scan</p>)}
    </div>
  );
}

/** The files, and other things to do with it (`children`). What goes wrong is said next to them. */
export function Take({ code: { said, look, photo, drawing, wrong }, password, children }: { code: ReturnType<typeof useCode>; password: string; children?: (run: (what: () => Promise<void>, otherwise: string) => void, busy: boolean) => ReactNode }) {
  const [state, setState] = useState<{ busy?: boolean; says?: string }>({}), title = `QR code. ${said.says}`;
  const run = (what: () => Promise<void>, otherwise: string) => {
    if (wrong) { setState({ says: wrong }); return; }
    setState({ busy: true });
    what().then(() => setState({}), (e) => setState({ says: whyFailed(e, otherwise) }));
  };
  const save = (format: 'png' | 'svg') => run(async () => saveBlob(await makeFile({ set: look, password, drawing: drawing!, own: photo, title }, format, 2048), `${fileOf(said, !!look.card)}.${format}`), 'The picture could not be made. Try again.');
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children?.(run, !!state.busy)}
      <button type="button" className={btn} disabled={state.busy} onClick={() => save('png')}><Icon name="download" />Download PNG</button>
      <button type="button" className={btn} disabled={state.busy} onClick={() => save('svg')}><Icon name="download" />Download SVG</button>
      <span role="status" className="text-xs text-muted-foreground empty:hidden">{state.says}</span>
    </div>
  );
}
