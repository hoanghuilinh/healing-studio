'use client';

// The pages about design kits: a colour typed there shows at once in a small interface and in the file.
import { createContext, use, useState, type CSSProperties, type ReactNode } from 'react';
import { Chips } from '@/components/choices';
import { Icon } from '@/components/icon';
import { whyFailed } from '@/lib/not-loaded';
import { off } from '@/lib/off';
import { saveBlob } from '@/lib/save';
import { btn, focusRing } from '@/lib/ui';
import { ColourInput } from '../color-converter/colour-input';
import { readColour, toHex } from '../color-converter/convert';
import type { KitFormat, KitSettings } from './kit';
import { buttonNote } from './note';

/** What the page shows of a kit: the variables of its sample for light and dark, and the file. */
export interface Made { light: Record<string, string>; dark: Record<string, string>; code: string }
/** `colour` is null until the person has typed one: the kit is then that of the page. */
interface Chosen { colour: string | null; radius: number }
interface Start { slug: string; look: KitSettings; format: KitFormat; file: string; mime: string }
interface State extends Start, Chosen { made: Made & { of: Chosen }; failed: string; change: (patch: Partial<Chosen>) => void }

const Kit = createContext<State | null>(null);
const useKit = () => use(Kit)!;
/** What makes a kit is some of every interface tool: it comes with the first change, or a little before it. */
const maker = () => import('./files');

/** `first`: the kit of the page, written when the site was built. */
export function KitProvider({ first, children, ...start }: Start & { first: Made; children: ReactNode }) {
  const [chosen, setChosen] = useState<Chosen>({ colour: null, radius: start.look.radius });
  const [made, setMade] = useState({ ...first, of: chosen }), [failed, setFailed] = useState('');
  const change: State['change'] = async (patch) => {
    const next = { ...chosen, ...patch };
    setChosen(next);
    try {
      const { NOTHING, kitCode, kitOf, shownVars } = await maker();
      const kit = kitOf({ ...start.look, ...next, colour: next.colour ?? start.look.colour }, NOTHING);
      setMade({ light: shownVars(kit, false, start.format), dark: shownVars(kit, true, start.format), code: kitCode(kit, start.format), of: next });
      setFailed('');
    } catch (e) {
      setFailed(whyFailed(e, 'The colors could not be worked out. Reload the page.'));
    }
  };
  return <Kit value={{ ...start, ...chosen, made, failed, change }}>{children}</Kit>;
}

const v = (name: string) => `var(--${name})`;
const Bar = ({ className = '', style }: { className?: string; style: CSSProperties }) => <span className={`block ${className}`} style={style} />;

/** The sample of the tool, small and still. */
function Small({ vars, title }: { vars: Record<string, string>; title: string }) {
  const card = { background: v('surface'), boxShadow: v('shadow-sm'), borderRadius: v('radius-lg') };
  return (
    <div className="flex min-w-0 flex-col gap-2.5 p-3 text-[0.6875rem] leading-snug sm:p-4 sm:text-xs" style={{ ...vars, background: v('page'), color: v('ink') } as CSSProperties}>
      <div className="flex items-center gap-1.5">
        <Bar className="size-4 flex-none" style={{ background: v('primary'), borderRadius: v('radius-sm') }} />
        <span className="truncate font-semibold">{title}</span>
        <span className="ml-auto px-2 py-1 font-medium max-[24rem]:hidden" style={{ background: v('fill'), borderRadius: v('radius-md') }}>Options</span>
      </div>
      <div className="flex flex-col gap-1 p-3" style={card}>
        <span className="truncate" style={{ color: v('ink-quiet') }}>Visitors this week</span>
        <span className="text-lg leading-tight font-semibold tabular-nums">12,480</span>
        <span className="mt-1 block h-1.5 overflow-hidden rounded-full" style={{ background: v('fill') }}><Bar className="h-full w-2/3 rounded-full" style={{ background: v('primary') }} /></span>
        <span className="mt-1 truncate font-medium underline underline-offset-2" style={{ color: v('link') }}>See them all</span>
      </div>
      <div className="flex flex-col gap-2.5 p-3" style={card}>
        <span className="truncate border px-2 py-1.5" style={{ borderColor: v('line-strong'), borderRadius: v('radius-md'), color: v('ink-quiet') }}>name@example.com</span>
        <span className="flex items-center justify-between gap-2">Every week<span className="flex h-4.5 w-7.5 flex-none justify-end rounded-full p-0.5" style={{ background: v('primary') }}><Bar className="aspect-square h-full rounded-full" style={{ background: v('on-primary') }} /></span></span>
        <span className="flex flex-wrap gap-1.5 font-medium">
          <span className="px-2.5 py-1.5" style={{ background: v('primary'), color: v('on-primary'), borderRadius: v('radius-md') }}>Send</span>
          <span className="px-2.5 py-1.5" style={{ background: v('fill'), borderRadius: v('radius-md') }}>Cancel</span>
        </span>
      </div>
      <span className="flex flex-wrap gap-1">
        {['success', 'warning', 'danger'].map((s) => <span key={s} className="px-1.5 py-0.5" style={{ background: v(`${s}-soft`), color: v(`on-${s}-soft`), borderRadius: v('radius-sm') }}>{s}</span>)}
      </span>
    </div>
  );
}

const CORNERS = [{ id: '0', label: 'Square' }, { id: '6', label: 'Small' }, { id: '10', label: 'Medium' }, { id: '18', label: 'Round' }];

/** Where the colour is typed, over what it does. */
export function KitPreview() {
  const { made: { light, dark, of }, radius, failed, change } = useKit(), main = of.colour ?? light['--primary'];
  const [value, setValue] = useState(() => readColour(main)!);
  const ready = () => { maker().catch(() => {}); };
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4" onFocusCapture={ready} onPointerEnter={ready}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span aria-hidden="true" className="text-sm font-medium">Your brand color</span>
          <ColourInput label="Your brand color, in any format" value={value} swatch pick={false} onColour={(c) => { setValue(c); change({ colour: toHex({ ...c, a: 1 }) }); }} />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span aria-hidden="true" className="text-sm font-medium">Corners</span>
          <span className="flex min-h-11 items-center"><Chips label="Corners" value={`${radius}`} options={CORNERS} onChange={(id) => change({ radius: Number(id) })} /></span>
        </div>
      </div>
      <p role="status" className="text-xs text-muted-foreground"><span className="block">{failed || buttonNote(main, light, dark)}</span></p>
      <div role="img" aria-label="A small interface in this color, in light and in dark" className="overflow-clip rounded-xl border border-border">
        <div aria-hidden="true" className="grid grid-cols-2"><Small vars={light} title="Light" /><Small vars={dark} title="Dark" /></div>
      </div>
    </div>
  );
}

/** To the tool, with what was chosen here. */
export function KitLink({ className, children }: { className: string; children: ReactNode }) {
  const { slug, look, colour, radius } = useKit();
  // A plain link: the tool starts in the browser and reads the address then.
  return <a className={className} href={`/tools/design-kit?template=${slug}${colour ? `&colour=${colour.slice(1)}` : ''}${radius === look.radius ? '' : `&corners=${radius}`}`}>{children}</a>;
}

/** The colors of the file by their names there, light beside dark, each under the text that goes on it. */
export function KitNames({ names }: { names: [name: string, text: string][] }) {
  const { code } = useKit().made;
  /**
   * In light and in dark. What is the same in both is in the file once, and a role may stand for the step of a scale.
   * In a theme that is an object, primary.main is `primary: { main: '#…' }`.
   */
  const both = (name: string): string[] => {
    const [group, key] = name.split('.');
    const all = [...code.matchAll(new RegExp(key ? `\\b${group}: {[^}]*\\b${key}: '([^']+)'` : `(?:--${name}: ([^;]+);|\\b${name}: '([^']+)')`, 'g'))]
      .map((m) => { const value = m[1] ?? m[2], step = /^var\(--([\w-]+)\)$/.exec(value); return step ? both(step[1])[0] : value; });
    return [all[0], all[1] ?? all[0]];
  };
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-4 min-[22rem]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6">
      {names.map(([name, text]) => {
        const back = both(name), on = text && both(text);
        return (
          <li key={name} className="flex min-w-0 flex-col gap-1.5">
            <span aria-hidden="true" className="grid h-14 grid-cols-2 overflow-clip rounded-xl border border-border text-sm font-medium">
              {[0, 1].map((i) => <span key={i} className="grid place-items-center" style={{ background: back[i], color: on ? on[i] : undefined }}>{on && 'Aa'}</span>)}
            </span>
            <span translate="no" className="truncate font-mono text-xs">{name.replace(/^(bs|color)-/, '')}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** For a file of scales, ten shades each. One that this color does not need is left out. */
export function KitScales({ scales }: { scales: [name: string, label: string][] }) {
  const { code } = useKit().made;
  return (
    <ul className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
      {scales.map(([name, label]) => {
        const shades = new RegExp(`\\b${name}(?:: | = colorsTuple\\()\\[([^\\]]+)`).exec(code)?.[1].match(/#\w{6}/g);
        return shades && (
          <li key={name} className="flex min-w-0 flex-col gap-1.5">
            <span aria-hidden="true" className="grid h-12 grid-cols-10 overflow-clip rounded-xl border border-border">{shades.map((c, i) => <Bar key={i} style={{ background: c }} />)}</span>
            <span translate="no" className="truncate font-mono text-xs">{label}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function KitFile() {
  const { file, mime, made: { code, of }, colour, radius } = useKit(), [said, setSaid] = useState<{ of: string; text: string } | null>(null);
  // Not the file of a color that has just been typed, on a slow connection.
  const old = of.colour !== colour || of.radius !== radius;
  const copy = () => navigator.clipboard.writeText(code).then(() => setSaid({ of: code, text: 'Copied' }), () => setSaid({ of: code, text: 'Copy failed. Your browser blocked the clipboard.' }));
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" className={btn} {...off(old)} onClick={copy}><Icon name="copy" />Copy</button>
        <button type="button" className={btn} {...off(old)} onClick={() => { saveBlob(new Blob([code], { type: mime }), file); setSaid({ of: code, text: `Downloaded ${file}` }); }}><Icon name="download" />{file}</button>
        <span role="status" className="text-sm text-muted-foreground">{said?.of === code && said.text}</span>
      </div>
      <pre translate="no" tabIndex={0} role="region" aria-label={file} className={`max-h-[28rem] overflow-auto rounded-xl bg-muted p-4 font-mono text-[0.8125rem] leading-relaxed ${focusRing}`}>{code}</pre>
    </>
  );
}
