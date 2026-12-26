import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@/components/icon';
import { Live } from '@/tools/loader/live';
import { filterOf } from '@/tools/glass/glass';
import { imageOf, loopOf } from '@/tools/shimmer/shimmer';
import { nameOf, rolesOf, type Role } from '@/tools/type-scale/scale';
import type { Kit } from './kit';
import { playSounds } from '@/tools/ui-sounds/play';
import type { SoundId } from '@/tools/ui-sounds/sounds';

const v = (name: string) => `var(--${name})`;
const ring = 'outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--focus)]';
const move = (props: string, kind: 'enter' | 'exit' | 'move'): CSSProperties => ({ transitionProperty: props, transitionDuration: v(`duration-${kind}`), transitionTimingFunction: v(`ease-${kind}`) });
const STATUS = ['success', 'warning', 'danger', 'info'];

/** A small working interface that takes everything from the kit's variables, as a site using the file would. */
export function Sample({ title, vars, kit }: { title: string; vars: Record<string, string>; kit: Kit }) {
  const { loader, sound, skeleton, glass, type } = kit, roles = type && rolesOf(type);
  /** The kit's size for this kind of text. Without a type scale the class beside it stands. */
  const text = (role: Role): CSSProperties => {
    if (!roles) return {};
    const name = nameOf(roles[role]);
    return { fontSize: v(`text-${name}`), lineHeight: v(`leading-${name}`), letterSpacing: v(`tracking-${name}`) };
  };
  const heading = (role: Role): CSSProperties => (type ? { ...text(role), fontFamily: v('font-heading'), fontWeight: type.weight } : {});
  const [menu, setMenu] = useState(false), optionsRef = useRef<HTMLButtonElement>(null);
  const [weekly, setWeekly] = useState(true);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const play = (id: SoundId) => { if (sound && !sound.tweaks[id]?.off) playSounds(sound, [[id, 0]]); };
  // Sending takes a moment, as it would on a site: long enough to see the loader.
  useEffect(() => {
    if (!sending) return;
    const id = setTimeout(() => { setSending(false); setSent(true); play('success'); }, 1400);
    return () => clearTimeout(id);
    // Only starting to send starts the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sending]);
  useEffect(() => {
    if (!refreshing) return;
    const id = setTimeout(() => setRefreshing(false), 2400);
    return () => clearTimeout(id);
  }, [refreshing]);
  const bone = (className: string) => <span className={`block motion-reduce:!animate-none ${className}`} style={{ background: `${imageOf(skeleton)} 100% 0 / 400% 100% no-repeat`, borderRadius: v('radius-sm'), animation: `kit-shimmer ${loopOf(skeleton)}ms linear infinite` }} />;
  const bar: CSSProperties = glass ? { background: v('glass-fill'), color: v('glass-text'), border: `1px solid ${v('glass-edge')}`, borderRadius: v('radius-lg'), boxShadow: `inset 0 1px 0 ${v('glass-shine')}, 0 8px 32px rgb(0 0 0 / 12%)`, WebkitBackdropFilter: filterOf(glass), backdropFilter: filterOf(glass), padding: '8px 8px 8px 12px' } : {};
  const card: CSSProperties = { background: v('surface'), boxShadow: v('shadow-sm'), borderRadius: v('radius-lg') };
  const button: CSSProperties = { borderRadius: v('radius-md'), ...move('background-color', 'move') };
  return (
    <section aria-label={`Sample, ${title.toLowerCase()}`} className="min-w-0 rounded-xl p-4 text-[0.8125rem] sm:p-5" style={{ ...vars, background: v('page'), color: v('ink'), ...(type ? { fontFamily: v('font-text'), containerType: 'inline-size' } : {}) } as CSSProperties}>
      <div className="flex flex-col gap-4" style={text('small')}>
      {/* Glass needs something behind it: the bar then floats over a picture. */}
      <div className="relative" style={glass ? { background: `center / cover url(/gradients/mesh-gradient-${title === 'Dark' ? 'orchid' : 'sunset'}.webp)`, borderRadius: v('radius-lg'), padding: '12px 12px 44px' } : undefined}>
        <div className="flex flex-wrap items-center gap-2" style={bar}>
          <span className="size-5 flex-none" style={{ background: v('primary'), borderRadius: v('radius-sm') }} />
          <span className="text-sm font-semibold" style={text('body')}>Overview</span>
          <span style={{ color: glass ? undefined : v('ink-quiet') }}>{title}</span>
          <button ref={optionsRef} className={`ml-auto inline-flex h-8 items-center gap-1 bg-[var(--fill)] px-3 font-medium text-[var(--ink)] ${ring}`} style={button} aria-expanded={menu} onClick={() => { play(menu ? 'close' : 'open'); setMenu(!menu); }}>Options<Icon name="chevron-down" size={14} /></button>
        </div>
        <ul inert={!menu} aria-label="Options" className={`absolute ${glass ? 'top-15 right-3' : 'top-10 right-0'} z-10 flex w-40 origin-top-right flex-col p-1.5 motion-reduce:!transition-none`}
          style={{ background: v('surface'), boxShadow: v('shadow-lg'), borderRadius: v('radius-lg'), opacity: menu ? 1 : 0, transform: menu ? 'none' : 'translateY(-8px) scale(0.94)', ...move('opacity, transform', menu ? 'enter' : 'exit') }}>
          {['Rename', 'Duplicate', 'Archive'].map((x) => <li key={x}><button className={`w-full px-2.5 py-1.5 text-left hover:bg-[var(--fill)] ${ring}`} style={{ borderRadius: v('radius-sm') }} onClick={() => { play('close'); setMenu(false); optionsRef.current?.focus(); }}>{x}</button></li>)}
        </ul>
      </div>
      {type && <div className="flex flex-col gap-1"><p className="text-balance" style={heading('h1')}>Good morning, Sam</p><p style={{ ...text('body'), color: v('ink-quiet') }}>Three reports are waiting for you.</p></div>}
      <div className="relative p-4" style={card} aria-busy={refreshing}>
        <button aria-disabled={refreshing} className={`absolute top-3 right-3 h-7 px-2.5 text-xs font-medium hover:bg-[var(--fill)] ${ring}`} style={{ ...button, ...text('caption') }} onClick={() => { if (refreshing) return; play('tap'); setRefreshing(true); }}>Refresh</button>
        {refreshing && <div className="absolute inset-4 flex flex-col justify-between"><span className="sr-only">Loading</span>{bone('h-4 w-32')}{bone('h-7 w-24')}{bone('h-2 w-full')}{bone('h-4 w-40')}</div>}
        <div className={`flex flex-col gap-1 ${refreshing ? 'invisible' : ''}`}>
          <span style={{ color: v('ink-quiet') }}>Visitors this week</span>
          <span className="text-2xl font-semibold tabular-nums" style={heading('h2')}>12,480</span>
          <span className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: v('fill') }}><span className="block h-full w-[68%] rounded-full" style={{ background: v('primary') }} /></span>
          <span className="mt-1 font-medium underline underline-offset-2" style={{ color: v('link') }}>See where they come from</span>
        </div>
      </div>
      <div className="flex flex-col gap-3 p-4" style={card}>
        <span className="font-semibold" style={heading('h4')}>Send a report</span>
        <span className="flex h-9 items-center border px-3" style={{ borderColor: v('line-strong'), borderRadius: v('radius-md'), color: v('ink-quiet') }}><span className="truncate">name@example.com</span></span>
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
        {STATUS.map((s) => <span key={s} className="px-2 py-0.5 text-xs font-medium" style={{ ...text('caption'), background: v(`${s}-soft`), color: v(`on-${s}-soft`), borderRadius: v('radius-sm') }}>{s}</span>)}
      </div>
      <div className="flex h-11 flex-none items-end overflow-hidden">
        <p role="status" className="flex h-10 w-full items-center gap-2 px-3 font-medium motion-reduce:!transition-none"
          style={{ background: v('success-soft'), color: v('on-success-soft'), borderRadius: v('radius-md'), opacity: sent ? 1 : 0, visibility: sent ? 'visible' : 'hidden', transform: sent ? 'none' : 'translateY(24px)', ...move('opacity, transform, visibility', sent ? 'enter' : 'exit') }}>
          {sent && <><Icon name="check" size={16} /><span>Report sent</span></>}
        </p>
      </div>
      </div>
    </section>
  );
}
