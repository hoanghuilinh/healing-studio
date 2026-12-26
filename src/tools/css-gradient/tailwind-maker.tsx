'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Check, Chips } from '@/components/choices';
import { Output } from '@/components/code-output';
import { Icon } from '@/components/icon';
import { Row, card, ring } from '@/components/maker';
import { ratioText } from '@/engine/color';
import { btn, focusRing } from '@/lib/ui';
import { SHAPES } from './gradient';
import { WORDS, bestWords, textStyle } from './look';
import { useMaking } from './maker-parts';
import { FAMILY_NAMES, MODES, SHADES, SIDES, classesFour, classesThree, cssOfName, cssOfNamed, imageOf, toolGradient, type Named, type Side } from './tailwind';

const SIDE_NAMES: Record<Side, string> = { t: 'To the top', tr: 'To the top right', r: 'To the right', br: 'To the bottom right', b: 'To the bottom', bl: 'To the bottom left', l: 'To the left', tl: 'To the top left' };
const field = `h-9 min-w-0 rounded-lg bg-muted px-2 text-sm ${focusRing}`;

/** One color by its family and its shade. */
function Pick({ label, name, onName, onRemove }: { label: string; name: string; onName: (name: string) => void; onRemove?: () => void }) {
  const [family, shade = ''] = name.split('-'), familyRef = useRef<HTMLSelectElement>(null), shadeRef = useRef<HTMLSelectElement>(null);
  const named = (family: string, shade: string) => (['white', 'black'].includes(family) ? family : `${family}-${shade || 500}`);
  // What somebody chose before the script of the page was there: useEarlyText in fields.ts does this for the other fields.
  const handOver = useEffectEvent(() => { const shown = named(familyRef.current!.value, shadeRef.current!.value); if (shown !== name) onName(shown); });
  useEffect(() => { handOver(); }, []);
  return (
    <div role="group" aria-label={`${label} color`} className="flex items-center gap-2">
      <span translate="no" className="w-9 flex-none font-mono text-xs">{label}</span>
      <span aria-hidden="true" className={`size-7 flex-none rounded-full ${ring}`} style={{ background: cssOfName(name) }} />
      <select ref={familyRef} autoComplete="off" className={`${field} flex-1`} aria-label={`${label}: color`} value={family} onChange={(e) => onName(named(e.target.value, shade))}>{FAMILY_NAMES.map((f) => <option key={f}>{f}</option>)}</select>
      <select ref={shadeRef} autoComplete="off" className={`${field} w-18 flex-none tabular-nums`} aria-label={`${label}: shade`} value={shade} disabled={!shade} onChange={(e) => onName(named(family, e.target.value))}>{!shade && <option value="" />}{SHADES.map((s) => <option key={s}>{s}</option>)}</select>
      {onRemove && <button type="button" className={`grid size-9 flex-none place-items-center rounded-full hover:bg-muted ${focusRing}`} aria-label="Remove the via color" title="Remove the via color" onClick={onRemove}><Icon name="xmark" /></button>}
    </div>
  );
}

export function TailwindMaker({ looks }: { looks: { name: string; set: Named }[] }) {
  const { update } = useMaking();
  const [named, setNamed] = useState(looks[0].set), latestRef = useRef(named);
  /** From the latest there is: several fields may speak up at once. */
  const change = (patch: Partial<Named>) => { const next = latestRef.current = { ...latestRef.current, ...patch }; setNamed(next); update({ use: next.text ? 'text' : 'background', main: toolGradient(next) }); };
  const { shape, side, colours, mode, text } = named, last = colours.length - 1, words = bestWords(toolGradient(named));
  const put = (i: number, name: string) => change({ colours: latestRef.current.colours.map((c, k) => (k === i ? name : c)) });
  return (
    <div className={card}>
      <div className={`relative grid h-36 place-items-center overflow-clip rounded-xl px-4 ${text ? ring : ''}`} style={text ? { background: '#FFFFFF' } : { background: imageOf(named) }}>
        <span className="text-center text-3xl leading-tight font-bold tracking-tight sm:text-4xl"><span data-gradient style={text ? textStyle(imageOf(named)) : { color: words.colour }}>Ship it today</span></span>
        {!text && <span className="absolute right-3 bottom-2 text-xs tabular-nums" style={{ color: words.colour }}>{words.colour === WORDS.white ? 'White' : 'Dark'} text {ratioText(Math.max(words.white, words.dark))}</span>}
      </div>
      <ul className="grid grid-cols-6 gap-2" aria-label="Ready gradients">
        {looks.map((l) => (
          <li key={l.name}><button type="button" aria-label={l.name} title={l.name} aria-pressed={JSON.stringify(l.set.colours) === JSON.stringify(colours)} onClick={() => change({ colours: l.set.colours })} className={`h-9 w-full rounded-lg aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground ${ring} ${focusRing}`} style={{ background: imageOf({ ...l.set, shape: 'linear', side: 'r' }) }} /></li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <Pick label="from" name={colours[0]} onName={(name) => put(0, name)} />
        {last > 1 ? <Pick label="via" name={colours[1]} onName={(name) => put(1, name)} onRemove={() => change({ colours: [colours[0], colours[2]] })} />
          : <button type="button" className={`${btn} self-start`} onClick={() => change({ colours: [colours[0], 'fuchsia-500', colours[1]] })}><Icon name="plus" />Add a via color</button>}
        <Pick label="to" name={colours[last]} onName={(name) => put(last, name)} />
      </div>
      <Row label="Shape"><Chips label="Shape" value={shape} options={SHAPES} onChange={(s) => change({ shape: s })} /></Row>
      {shape === 'linear' && (
        <Row label="Direction">
          <div className="grid max-w-96 grid-cols-8 gap-1" role="group" aria-label="Direction">
            {SIDES.map((s, i) => (
              <button key={s} type="button" aria-label={SIDE_NAMES[s]} title={SIDE_NAMES[s]} aria-pressed={side === s} onClick={() => change({ side: s })} className={`grid aspect-square place-items-center rounded-full ${side === s ? 'bg-foreground text-background' : 'bg-muted hover:bg-accent'} ${focusRing}`}>
                <span style={{ rotate: `${i * 45}deg` }}><Icon name="arrow-up" /></span>
              </button>
            ))}
          </div>
        </Row>
      )}
      <Row label="Blend"><Chips label="Blend" value={mode} options={MODES} onChange={(m) => change({ mode: m })} /></Row>
      <Check checked={text} onChange={(t) => change({ text: t })} title="Gradient text">The letters take the colors, and the background goes.</Check>
      <Output pieces={[
        { id: 'classes', label: 'Version 4', code: classesFour(named), wrap: true },
        { id: 'three', label: 'Version 3', code: classesThree(named), wrap: true, note: mode ? 'Its colors have the same names, and a few are a little less strong than in version 4.' : `Version 3 blends in sRGB, so the middle is a little duller. For the look of version 4, put this in place of the first class: ${classesThree(named, true).split(' ')[0]}` },
        { id: 'css', label: 'CSS', code: cssOfNamed(named), note: 'With the colors of version 4.' },
      ]} />
    </div>
  );
}
