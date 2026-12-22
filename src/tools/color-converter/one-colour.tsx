// The canvas and the panels for one colour.
import { Icon } from '@/components/icon';
import { RecentColours } from '@/components/colour-parts';
import { Slider } from '@/components/slider-row';
import { Check, Chips, Group, copyText } from '@/components/tool-controls';
import { contrast, ratioText } from '@/engine/color';
import { hueWord } from '@/lib/colour-names';
import { btn, focusRing } from '@/lib/ui';
import { grade } from '@/tools/color-scale/scale';
import { Chart, MOST } from './chart';
import { ColourInput } from './colour-input';
import { NOTATIONS, fits, mostChroma, toHex, within, write, type Colour, type Notation } from './convert';
import { nearestName, nearestTailwind } from './nearest';
import { colourOf, readAny, type Settings } from './settings';

const LIMITS = [{ id: 'srgb', label: 'Every screen' }, { id: 'p3', label: 'Wide colour screens' }] as const;
const HEADING = 'text-[0.8125rem] font-semibold tracking-[0.02em]';
const EDGE = 'shadow-[inset_0_0_0_1px_rgb(127_127_127/0.35)]';
const ROW = `flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted ${focusRing}`;
const solid = (c: Colour): Colour => ({ ...c, a: 1 });

interface Props {
  set: Settings;
  /** Another colour altogether. */
  onColour: (c: Colour) => void;
  /** It is settled on. */
  onDone: (c: Colour) => void;
  /** The same one, moved. */
  onMove: (part: Partial<Colour>) => void;
  onSet: (patch: Partial<Settings>) => void;
}

export function ColourCanvas({ set, onColour, onDone, onMove, onFile }: Omit<Props, 'onSet'> & { onFile: (text: string) => boolean }) {
  const colour = colourOf(set), wide = !fits(colour);
  return (
    <>
      <ColourInput label="Colour, in any format" value={set.colour} shown={colour} commas={set.commas} strong="No screen shows a colour this strong, so it became the strongest there is." onColour={onColour} onDone={onDone} onFile={onFile} />
      <div className="grid min-h-0 flex-1 grid-cols-[2fr_3fr] gap-3">
        <div role="img" aria-label={`The colour, a ${hueWord(toHex(solid(colour)))}${wide ? ', and under it what an ordinary screen makes of it' : ''}`}
          className={`flex flex-col overflow-hidden rounded-xl bg-[repeating-conic-gradient(#D4D4D8_0_25%,#FFFFFF_0_50%)] bg-[length:1.25rem_1.25rem] ${EDGE}`}>
          <span className="flex-1" style={{ background: write(colour, 'oklch') }} />
          {wide && <span className="flex h-1/3 items-end p-2" style={{ background: toHex(colour) }}><span className="rounded-full bg-background px-2 py-0.5 text-xs text-foreground">As HEX</span></span>}
        </div>
        <figure className="flex min-h-0 flex-col gap-2 rounded-xl border border-border p-3">
          <Chart colour={colour} limit={set.limit} css={write(solid(colour), 'oklch')} onChange={onMove} />
          <figcaption className="text-xs text-muted-foreground max-lg:sr-only">Up is lighter, right is stronger.{set.limit === 'p3' ? ' The line is where ordinary screens stop.' : ''}</figcaption>
        </figure>
      </div>
    </>
  );
}

export function ColourPanel({ set, recent, onColour, onMove, onSet }: Omit<Props, 'onDone'> & { recent: string[] }) {
  const colour = colourOf(set), { l, c, h } = colour, css = (at: Colour) => write(within(at, set.limit), 'oklch');
  const along = (steps: number, at: (v: number) => Partial<Colour>) =>
    `linear-gradient(to right, ${Array.from({ length: steps + 1 }, (_, i) => css({ ...solid(colour), ...at(i / steps) })).join(', ')})`;
  const most = mostChroma(l, h, set.limit), end = `${((most / MOST) * 100).toFixed(2)}%`;
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>Colour</h2>
      <Slider label="Lightness" steps={200} value={l} track={along(24, (v) => ({ l: v }))} format={(v) => `${+(v * 100).toFixed(1)}%`} onChange={(v) => onMove({ l: v })} />
      {/* Past the strongest colour there is, the track is empty. */}
      <Slider label="Chroma" steps={MOST * 1000} value={c / MOST} track={`linear-gradient(to right, ${css({ l, c: 0, h, a: 1 })}, ${css({ l, c: most, h, a: 1 })} ${end}, transparent ${end})`} format={(v) => (v * MOST).toFixed(3)} onChange={(v) => onMove({ c: v * MOST })} />
      <Slider label="Hue" steps={360} value={h / 360} track={along(36, (v) => ({ h: v * 360 }))} format={(v) => `${Math.round(v * 360)}°`} onChange={(v) => onMove({ h: v * 360 })} />
      <Slider label="Opacity" value={colour.a} track={`linear-gradient(to right, transparent, ${css(solid(colour))})`} onChange={(a) => onMove({ a })} />
      <Group title="Keep it to what shows on">
        <Chips label="Keep it to what shows on" value={set.limit} options={LIMITS} onChange={(limit) => onSet({ limit })} />
        <p className="text-xs text-muted-foreground">{set.limit === 'srgb' ? 'Chroma stops where ordinary screens (sRGB) stop.' : 'Most phones and newer laptops show these stronger colours (Display P3).'}</p>
      </Group>
      <RecentColours recent={recent} onPick={(hex) => onColour(readAny(hex)!.colour)} />
      <a className={`${btn} self-start`} href={`/tools/color-scale#c=${toHex(solid(colour)).slice(1)}`}><Icon name="expand" />Make a colour scale</a>
    </div>
  );
}

export function FormatsPanel({ set, onSet, onCopy }: Pick<Props, 'set' | 'onSet'> & { onCopy: (to: Notation) => void }) {
  const colour = colourOf(set);
  return (
    <div className="flex flex-col gap-3">
      <h2 className={HEADING}>Formats</h2>
      <ul className="-mx-2 flex flex-col" aria-label="This colour in every format">
        {NOTATIONS.map((n) => (
          <li key={n.id}>
            <button className={`${ROW} min-h-10`} title={`Copy ${n.label}`} onClick={() => onCopy(n.id)}>
              <span className="w-[4.5rem] flex-none text-xs text-muted-foreground"><span className="sr-only">Copy </span>{n.label}</span>
              <span className="min-w-0 flex-1 font-mono text-xs break-words">{write(colour, n.id, set.commas)}</span>
              <Icon name="copy" size={14} />
            </button>
          </li>
        ))}
      </ul>
      {!fits(colour) && <p className="text-xs text-muted-foreground">This is stronger than HEX, RGB, HSL, HWB and HSB can say. They hold what an ordinary screen makes of it.</p>}
      <Check checked={!!set.commas} onChange={(commas) => onSet({ commas })} title="Commas in RGB and HSL">rgb(59, 91, 255), for older browsers, email and tools.</Check>
    </div>
  );
}

export function AboutPanel({ set }: Pick<Props, 'set'>) {
  const colour = colourOf(set), hex = toHex(solid(colour));
  return (
    <div className="flex flex-col gap-5">
      <h2 className={HEADING}>About it</h2>
      <Group title="Text on it">
        {colour.a < 1 ? <p className="text-xs text-muted-foreground">It is see-through, so this depends on what is behind it.</p> : (
          <ul className="flex flex-col gap-2 text-sm">
            {[['White', '#FFFFFF'], ['Black', '#000000']].map(([word, ink]) => {
              const ratio = contrast(hex, ink), g = grade(ratio);
              return (
                <li key={word} className="flex items-center gap-3">
                  <span aria-hidden="true" className={`size-7 flex-none rounded-md ${EDGE}`} style={{ background: `radial-gradient(circle, ${ink} 38%, ${hex} 42%)` }} />
                  <span className="flex-1">{word}</span><span className="tabular-nums">{ratioText(ratio)}</span>
                  <span className={`w-20 text-right text-xs ${g.pass ? 'font-medium' : 'text-muted-foreground'}`}>{g.label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Group>
      <Group title="Nearest colours with a name">
        <ul className="-mx-2 flex flex-col">
          {([['Tailwind', nearestTailwind(colour)], ['CSS', nearestName(colour)]] as const).map(([of, it]) => (
            <li key={of}>
              <button className={ROW} title={`Copy ${it.name}`} onClick={() => copyText(it.name, `${it.name} copied`)}>
                <span aria-hidden="true" className={`size-7 flex-none rounded-md ${EDGE}`} style={{ background: it.css }} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium"><span className="sr-only">Copy </span>{it.name}</span>
                  <span className="text-xs text-muted-foreground">{of}. {it.how}.</span>
                </span>
                <Icon name="copy" size={14} />
              </button>
            </li>
          ))}
        </ul>
      </Group>
    </div>
  );
}
