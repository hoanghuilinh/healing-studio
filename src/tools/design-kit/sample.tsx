import { useEffect, useState, type CSSProperties } from 'react';
import { Icon } from '@/components/icon';
import { Live } from '@/tools/loader/live';
import type { Look } from '@/tools/loader/loaders';
import { playSounds } from '@/tools/ui-sounds/play';
import type { SoundId, SoundSettings } from '@/tools/ui-sounds/sounds';

const v = (name: string) => `var(--${name})`;
const ring = 'outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--focus)]';
const move = (props: string, kind: 'enter' | 'exit' | 'move'): CSSProperties => ({ transitionProperty: props, transitionDuration: v(`duration-${kind}`), transitionTimingFunction: v(`ease-${kind}`) });
const STATUS = ['success', 'warning', 'danger', 'info'];

/** A small working interface that takes everything from the kit's variables, as a site using the file would. */
export function Sample({ title, vars, loader, sound }: { title: string; vars: Record<string, string>; loader: Look; sound: SoundSettings | null }) {
  const [menu, setMenu] = useState(false);
  const [weekly, setWeekly] = useState(true);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const play = (id: SoundId) => { if (sound && !sound.tweaks[id]?.off) playSounds(sound, [[id, 0]]); };
  // Sending takes a moment, as it would on a site: long enough to see the loader.
  useEffect(() => {
    if (!sending) return;
    const id = setTimeout(() => { setSending(false); setSent(true); play('success'); }, 1400);
    return () => clearTimeout(id);
    // Only starting to send starts the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sending]);
  const card: CSSProperties = { background: v('surface'), boxShadow: v('shadow-sm'), borderRadius: v('radius-lg') };
  const button: CSSProperties = { borderRadius: v('radius-md'), ...move('background-color', 'move') };
  return (
    <section aria-label={`Sample, ${title.toLowerCase()}`} className="flex min-w-0 flex-1 flex-col gap-4 rounded-xl p-4 text-[13px] sm:p-5" style={{ ...vars, background: v('page'), color: v('ink') } as CSSProperties}>
      <div className="relative flex items-center gap-2">
        <span className="size-5" style={{ background: v('primary'), borderRadius: v('radius-sm') }} />
        <span className="text-sm font-semibold">Overview</span>
        <span style={{ color: v('ink-quiet') }}>{title}</span>
        <button className={`ml-auto inline-flex h-8 items-center gap-1 bg-[var(--fill)] px-3 font-medium ${ring}`} style={button} aria-expanded={menu} onClick={() => { play(menu ? 'close' : 'open'); setMenu(!menu); }}>Options<Icon name="chevron-down" size={14} /></button>
        <ul inert={!menu} aria-label="Options" className="absolute top-10 right-0 z-10 flex w-40 origin-top-right flex-col p-1.5 motion-reduce:!transition-none"
          style={{ background: v('surface'), boxShadow: v('shadow-lg'), borderRadius: v('radius-lg'), opacity: menu ? 1 : 0, transform: menu ? 'none' : 'translateY(-8px) scale(0.94)', ...move('opacity, transform', menu ? 'enter' : 'exit') }}>
          {['Rename', 'Duplicate', 'Archive'].map((x) => <li key={x}><button className={`w-full px-2.5 py-1.5 text-left hover:bg-[var(--fill)] ${ring}`} style={{ borderRadius: v('radius-sm') }} onClick={() => { play('close'); setMenu(false); }}>{x}</button></li>)}
        </ul>
      </div>
      <div className="flex flex-col gap-1 p-4" style={card}>
        <span style={{ color: v('ink-quiet') }}>Visitors this week</span>
        <span className="text-2xl font-semibold tabular-nums">12,480</span>
        <span className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: v('fill') }}><span className="block h-full w-[68%] rounded-full" style={{ background: v('primary') }} /></span>
        <span className="mt-1 font-medium underline underline-offset-2" style={{ color: v('link') }}>See where they come from</span>
      </div>
      <div className="flex flex-col gap-3 p-4" style={card}>
        <span className="font-semibold">Send a report</span>
        <span className="flex h-9 items-center border px-3" style={{ borderColor: v('line-strong'), borderRadius: v('radius-md'), color: v('ink-quiet') }}>name@example.com</span>
        <button role="switch" aria-checked={weekly} className={`flex items-center justify-between rounded ${ring}`} onClick={() => { play(weekly ? 'toggle-off' : 'toggle-on'); setWeekly(!weekly); }}>
          Every week
          <span className="flex h-6 w-10 rounded-full p-0.5" style={{ background: weekly ? v('primary') : v('line-strong'), ...move('background-color', 'move') }}>
            <span className="size-5 rounded-full motion-reduce:!transition-none" style={{ background: weekly ? v('on-primary') : v('surface'), transform: weekly ? 'translateX(16px)' : 'none', ...move('transform', 'move') }} />
          </span>
        </button>
        <span className="flex flex-wrap gap-2">
          <button aria-disabled={sending} className={`flex h-9 min-w-24 items-center justify-center gap-2 bg-[var(--primary)] px-3.5 font-semibold text-[var(--on-primary)] hover:bg-[var(--primary-hover)] ${ring}`} style={button} onClick={() => { if (sending) return; play('tap'); if (sent) setSent(false); else setSending(true); }}>{sending ? <><Live look={loader} name={`kit-${title.toLowerCase()}`} size={18} />Sending</> : sent ? 'Take it back' : 'Send'}</button>
          <span className="flex h-9 items-center bg-[var(--fill)] px-3.5 font-medium" style={button}>Cancel</span>
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {STATUS.map((s) => <span key={s} className="px-2 py-0.5 text-xs font-medium" style={{ background: v(`${s}-soft`), color: v(`on-${s}-soft`), borderRadius: v('radius-sm') }}>{s}</span>)}
      </div>
      <div className="flex h-11 flex-none items-end overflow-hidden">
        <p role="status" className="flex h-10 w-full items-center gap-2 px-3 font-medium motion-reduce:!transition-none"
          style={{ background: v('success-soft'), color: v('on-success-soft'), borderRadius: v('radius-md'), opacity: sent ? 1 : 0, visibility: sent ? 'visible' : 'hidden', transform: sent ? 'none' : 'translateY(24px)', ...move('opacity, transform, visibility', sent ? 'enter' : 'exit') }}>
          {sent && <><Icon name="check" size={16} />Report sent</>}
        </p>
      </div>
    </section>
  );
}
