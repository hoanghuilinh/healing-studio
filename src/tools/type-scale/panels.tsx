// The panels beside the preview: the sizes, the fonts, and what to watch.
import { useId, useMemo, useRef } from 'react';
import { Icon } from '@/components/icon';
import { Slider } from '@/components/slider-row';
import { Check, Chips, Group } from '@/components/tool-controls';
import { btn, focusRing } from '@/lib/ui';
import { FONT_ACCEPT, isFaked, onDevice, type OpenedFont } from './font-file';
import { LIMITS, RATIOS, nameOf, ratioName, type Advice, type Screen } from './scale';
import { FONTS, NAME_MAX, PRESETS, WORDS_MAX, cleanName, fontOf, scaleOf, type FontId, type Kind, type Settings } from './settings';

export const HEADING = 'text-[0.8125rem] font-semibold tracking-[0.02em]';
export const FIELD = `h-9 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm ${focusRing}`;

/** Where the slider for a ratio stops: every hundredth, and the ratios that have a name. */
const STOPS = (() => {
  const named = RATIOS.map((r) => r.ratio), out: number[] = [...named];
  for (let i = Math.round(LIMITS.ratio[0] * 100); i <= Math.round(LIMITS.ratio[1] * 100); i++) if (!named.some((r) => Math.abs(r - i / 100) < 0.0049)) out.push(i / 100);
  return out.sort((a, b) => a - b);
})();
const stopOf = (ratio: number) => STOPS.reduce((best, r, i) => (Math.abs(r - ratio) < Math.abs(STOPS[best] - ratio) ? i : best), 0);

/** A slider over a range of its own. */
function Range({ label, value, range: [from, to], step, format, onChange }: { label: string; value: number; range: readonly [number, number]; step: number; format: (v: number) => string; onChange: (v: number) => void }) {
  const steps = Math.round((to - from) / step);
  return <Slider label={label} steps={steps} value={(value - from) / (to - from)} format={() => format(value)} onChange={(v) => onChange(+(from + Math.round(v * steps) * step).toFixed(4))} />;
}

function ScreenSliders({ screen, onChange }: { screen: Screen; onChange: (patch: Partial<Screen>) => void }) {
  const name = ratioName(screen.ratio);
  return (
    <>
      <Range label="Text" value={screen.base} range={LIMITS.base} step={0.5} format={(v) => `${v} px`} onChange={(base) => onChange({ base })} />
      <Slider label="Ratio" steps={STOPS.length - 1} value={stopOf(screen.ratio) / (STOPS.length - 1)} format={() => `${name ? `${name}, ` : ''}${screen.ratio}`} onChange={(v) => onChange({ ratio: STOPS[Math.round(v * (STOPS.length - 1))] })} />
    </>
  );
}

export function ScalePanel({ set, onSet }: { set: Settings; onSet: (patch: Partial<Settings>) => void }) {
  const mine = JSON.stringify(scaleOf(set)), preset = PRESETS.find((p) => JSON.stringify(p.set) === mine);
  const small = (patch: Partial<Screen>) => onSet({ small: { ...set.small, ...patch } }), large = (patch: Partial<Screen>) => onSet({ large: { ...set.large, ...patch } });
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Scale</h2>
      <Group title="Start from"><Chips label="Start from" value={preset?.id ?? null} options={PRESETS} onChange={(id) => onSet(PRESETS.find((p) => p.id === id)!.set)} /></Group>
      <Check checked={set.fluid} onChange={(fluid) => onSet({ fluid })} title="Grow with the screen">One set of sizes for a phone and one for a large screen, and everything between them.</Check>
      <Group title={set.fluid ? 'On a phone' : 'On every screen'}><ScreenSliders screen={set.small} onChange={small} /></Group>
      {set.fluid && <Group title="On a large screen"><ScreenSliders screen={set.large} onChange={large} /></Group>}
      <Group title="How many sizes">
        <Range label="Larger than the text" value={set.up} range={LIMITS.up} step={1} format={(v) => `${v}, to ${nameOf(v)}`} onChange={(up) => onSet({ up })} />
        <Range label="Smaller" value={set.down} range={LIMITS.down} step={1} format={(v) => (v ? `${v}, to ${nameOf(-v)}` : 'None')} onChange={(down) => onSet({ down })} />
      </Group>
      <Check checked={set.whole} onChange={(whole) => onSet({ whole })} title="Whole pixels">The same round numbers in Figma and in code.</Check>
      {set.fluid && (
        <Group title="Grow between">
          <Range label="Phone" value={set.small.width} range={LIMITS.smallWidth} step={5} format={(v) => `${v} px wide`} onChange={(width) => small({ width })} />
          <Range label="Large screen" value={set.large.width} range={LIMITS.largeWidth} step={10} format={(v) => `${v} px wide`} onChange={(width) => large({ width })} />
          <Check checked={set.by === 'container'} onChange={(on) => onSet({ by: on ? 'container' : 'screen' })} title="Follow the box, not the screen">For cards and sidebars: sizes grow with the container the text is in.</Check>
        </Group>
      )}
    </div>
  );
}

/** The name of a font of one's own, and its file. */
function OwnFont({ kind, name, opened, onName, onFiles }: { kind: Kind; name: string; opened: boolean; onName: (name: string) => void; onFiles: (files: File[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null), noteId = useId(), wanted = cleanName(name);
  const here = useMemo(() => onDevice(wanted), [wanted]);
  return (
    <div className="flex flex-col gap-2">
      <input className={FIELD} value={name} maxLength={NAME_MAX} aria-label={`Name of the font for ${kind === 'text' ? 'text' : 'headings'}`} aria-describedby={noteId} placeholder="Name of the font" autoComplete="off" spellCheck={false} onChange={(e) => onName(e.target.value)} />
      <button className={`${btn} self-start`} onClick={() => fileRef.current?.click()}><Icon name="plus" />Open a font file</button>
      <input ref={fileRef} type="file" accept={FONT_ACCEPT} multiple hidden aria-label={`Font files for ${kind === 'text' ? 'text' : 'headings'}`} onChange={(e) => { onFiles([...e.target.files ?? []]); e.target.value = ''; }} />
      <p id={noteId} role="status" className="text-xs text-muted-foreground"><span className="block">{opened ? 'Shown in the file you opened. It stays in this browser.' : !wanted ? 'Type the name of a font on this device, or open its file.' : here ? 'Shown in the font on this device.' : 'This font is not on this device, so another one stands in. Open its file to see it here.'}</span></p>
    </div>
  );
}

const SAME = { id: 'same', label: 'Same as text' } as const;
export function TextPanel({ set, opened, onSet, onName, onFiles }: { set: Settings; opened: ReadonlyMap<string, OpenedFont>; onSet: (patch: Partial<Settings>) => void; onName: (kind: Kind, name: string) => void; onFiles: (kind: Kind, files: File[]) => void }) {
  const heading = fontOf(set, 'heading'), inFile = heading.id === 'own' && opened.get(heading.name);
  const own = (kind: Kind, name: string) => <OwnFont kind={kind} name={name} opened={opened.has(cleanName(name))} onName={(v) => onName(kind, v)} onFiles={(f) => onFiles(kind, f)} />;
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Text</h2>
      <Group title="Font of the text">
        <Chips<FontId> label="Font of the text" value={set.text} options={FONTS} onChange={(text) => onSet({ text })} />
        {set.text === 'own' && own('text', set.textName)}
      </Group>
      <Group title="Font of the headings">
        <Chips<FontId | 'same'> label="Font of the headings" value={set.heading} options={[SAME, ...FONTS]} onChange={(heading) => onSet({ heading })} />
        {set.heading === 'own' && own('heading', set.headingName)}
      </Group>
      <div className="flex flex-col gap-1.5">
        <Range label="Weight of the headings" value={set.weight} range={[100, 900]} step={100} format={String} onChange={(weight) => onSet({ weight })} />
        {inFile && isFaked(inFile, set.weight) && <p role="status" className="text-xs text-muted-foreground"><span className="block">The file you opened has no bold letters, so the browser thickens them. Open the file for weight {set.weight} as well.</span></p>}
      </div>
      <Range label="Line height of the text" value={set.leading} range={LIMITS.leading} step={0.05} format={(v) => v.toFixed(2)} onChange={(leading) => onSet({ leading })} />
      <Range label="Line height of the largest size" value={set.tight} range={LIMITS.tight} step={0.05} format={(v) => v.toFixed(2)} onChange={(tight) => onSet({ tight })} />
      <Range label="Letter spacing of the largest size" value={set.tracking} range={LIMITS.tracking} step={0.005} format={(v) => `${+(v * 100).toFixed(1)}%`} onChange={(tracking) => onSet({ tracking })} />
      <p className="text-xs text-muted-foreground">The sizes between take a little less of each. Small text gets its letters a little further apart.</p>
      {set.view === 'sizes' && (
        <Group title="Words in the list">
          <input className={FIELD} dir="auto" value={set.words} maxLength={WORDS_MAX} aria-label="Words in the list" onChange={(e) => onSet({ words: e.target.value })} />
        </Group>
      )}
    </div>
  );
}

export function WatchPanel({ advice }: { advice: Advice[] }) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className={HEADING}>Check</h2>
      <ul className="flex flex-col gap-4">
        {advice.map((a) => (
          <li key={a.id} className="flex items-start gap-2.5 text-sm">
            <span className={`mt-0.5 ${a.ok ? 'text-muted-foreground' : ''}`}><Icon name={a.ok ? 'check' : 'xmark'} /></span>
            <div className="min-w-0 flex-1"><p className="font-medium">{!a.ok && <span className="sr-only">Look at this: </span>}{a.title}</p><p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{a.text}</p></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
