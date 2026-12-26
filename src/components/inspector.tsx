import { useState, type ReactNode } from 'react';
import { PALETTES, colourName } from '@/data/palettes';
import { styleById } from '@/data/styles';
import { MIN_COLOURS, centerOf, maxColours, paramsOf, type Design } from '@/state/design';
import { KASANE_PALETTES, RANG_PALETTES } from '@/engine/pro/sets';
import { MELT_PALETTES } from '@/engine/pro/melt';
import { Icon } from './icon';
import { Slider } from './slider-row';
import { endsOf, withEnd } from './stage';
import { off } from '@/lib/off';
import { focusRing, iconBtn } from '@/lib/ui';

export function Section({ title, actions, className = '', children }: { title: string; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`flex flex-col gap-3 border-border p-4 lg:border-b ${className}`}>
      <div className="flex min-h-9 items-center justify-between gap-2">
        <h2 className="text-[0.8125rem] font-semibold tracking-[0.02em]">{title}</h2>
        {actions && <div className="flex gap-0.5">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/* ---------- Colours ---------- */

interface ColoursProps {
  design: Design;
  className?: string;
  /** Opens the colour picker for colour i, anchored to the swatch. */
  onEdit: (index: number, anchor: HTMLElement) => void;
  /** Index of the colour open in the picker, if any. */
  editing: number | null;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onPreset: (id: string) => void;
  onShuffle: () => void;
  onTidy: () => void;
}

export function ColoursSection({ design, className, onEdit, editing, onAdd, onRemove, onPreset, onShuffle, onTidy }: ColoursProps) {
  const [presetsOpen, setPresetsOpen] = useState(false);
  const { colours } = design;
  return (
    <Section
      title="Colors"
      className={className}
      actions={
        <>
          <button className={iconBtn} onClick={onShuffle} aria-label="Shuffle" title="Shuffle: new ring positions and color order">
            <Icon name="shuffle" />
          </button>
          <button className={iconBtn} onClick={onTidy} aria-label="Tidy layout" title="Tidy layout: rings, stops and sliders back to default">
            <Icon name="magic-wand" />
          </button>
        </>
      }
    >
      <ul className="flex flex-col gap-0.5">
        {colours.map((c, i) => {
          const name = colourName(c.hex) ?? `Color ${i + 1}`;
          return (
            <li key={i} className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 hover:bg-muted">
              <button
                type="button"
                className={`size-7 flex-none rounded-full border-2 shadow-[inset_0_0_0_2px_var(--card)] ${editing === i ? 'border-foreground' : 'border-border'} ${focusRing}`}
                style={{ background: c.hex }}
                onClick={(e) => onEdit(i, e.currentTarget)}
                aria-label={`Edit ${name}, ${c.hex}`}
                aria-haspopup="dialog"
                aria-expanded={editing === i}
                title={`Edit ${name}`}
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{name}</span>
                <span translate="no" className="font-mono text-xs text-muted-foreground">{c.hex}</span>
              </span>
              {colours.length > MIN_COLOURS && (
                <button className={iconBtn} onClick={() => onRemove(i)} aria-label={`Remove ${name}`} title={`Remove ${name}`}>
                  <Icon name="xmark" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2">
        <button
          className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-dashed border-border text-[0.8125rem] font-medium hover:bg-muted aria-disabled:opacity-50 ${focusRing}`}
          onClick={onAdd}
          {...off(colours.length >= maxColours(design))}
        >
          <Icon name="plus" size={14} /> Add color
        </button>
        <button
          className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-muted text-[0.8125rem] font-medium hover:bg-accent ${focusRing}`}
          onClick={() => setPresetsOpen((o) => !o)}
          aria-expanded={presetsOpen}
          aria-controls="colour-presets"
        >
          Palettes <span className={`transition-transform motion-reduce:transition-none ${presetsOpen ? 'rotate-180' : ''}`}><Icon name="chevron-down" size={14} /></span>
        </button>
      </div>
      {presetsOpen && (
        <div id="colour-presets" className="grid grid-cols-2 gap-2" role="group" aria-labelledby="presets-name">
          <span id="presets-name" hidden>Color presets</span>
          {/* Rang shows the original Rang colour sets (8 to 10 colours); the other styles the 12 palettes. */}
          {(design.style === 'rang'
            ? RANG_PALETTES.map((p) => ({ id: p.id, name: p.name, hexes: p.stops }))
            : design.style === 'kasane'
            ? KASANE_PALETTES.map((p) => ({ id: p.id, name: p.name, hexes: p.stops }))
            : design.style === 'melt'
            ? MELT_PALETTES.map((p) => ({ id: p.id, name: p.name, hexes: p.stops }))
            : PALETTES.map((p) => ({ id: p.id, name: p.name, hexes: p.colours.map((c) => c.hex) }))
          ).map((p) => {
            const on = design.paletteName === p.name;
            return (
              <button
                key={p.id}
                className={`flex flex-col gap-1.5 rounded-xl p-1.5 text-left hover:bg-muted ${on ? 'bg-muted' : ''} ${focusRing}`}
                onClick={() => onPreset(p.id)}
                aria-pressed={on}
              >
                <span className={`flex h-6 overflow-hidden rounded-md ${on ? 'ring-2 ring-foreground' : ''}`}>
                  {p.hexes.map((h, k) => <span key={k} className="flex-1" style={{ background: h }} />)}
                </span>
                <span className="truncate text-xs font-medium">{p.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </Section>
  );
}

/** Where colour i sits: what its ring or its handle does when it is dragged, for who cannot drag (WCAG 2.5.7), and exactly. */
export function PlaceSliders({ design, index, onChange }: { design: Design; index: number; onChange: (patch: Partial<Design>) => void }) {
  const { colours, style } = design, { placement } = styleById(style), c = colours[index], ends = endsOf(design);
  const slider = (key: 'x' | 'y' | 'stop', label: string) => <Slider label={label} value={c[key]} onChange={(v) => onChange({ colours: colours.map((o, k) => (k === index ? { ...o, [key]: v } : o)) })} />;
  if (!c) return null;
  if (placement === 'spots') return <div className="grid grid-cols-2 gap-4">{slider('x', 'Across')}{slider('y', 'Down')}</div>;
  if (placement === 'ramp' || placement === 'center') return slider('stop', 'Position');
  return placement === 'bands' && index < ends.length ? <Slider label="Reaches to" value={ends[index]} onChange={(v) => onChange({ divs: withEnd(ends, index, v) })} /> : null;
}

/* ---------- Adjust and Effects ---------- */

interface AdjustProps {
  design: Design;
  className?: string;
  onParam: (index: number, v: number) => void;
  onChange: (patch: Partial<Design>) => void;
  onResetParams: () => void;
}

export function AdjustSection({ design, className, onParam, onChange, onResetParams }: AdjustProps) {
  const style = styleById(design.style);
  const values = paramsOf(design), center = centerOf(design);
  return (
    <Section
      title="Adjust"
      className={className}
      actions={
        <button className={iconBtn} onClick={onResetParams} aria-label="Reset sliders" title="Reset sliders">
          <Icon name="magic-wand" />
        </button>
      }
    >
      <div className="flex flex-col gap-4">
        {style.params.map((p, i) => (
          <Slider steps={200} key={`${style.id}-${p.key}`} label={p.label} value={values[i]} defaultValue={p.def} format={p.format} onChange={(v) => onParam(i, v)} />
        ))}
        {style.placement === 'center' && ([['x', 'Center, across'], ['y', 'Center, down']] as const).map(([side, label]) => (
          <Slider key={side} label={label} value={center[side]} defaultValue={0.5} onChange={(v) => onChange({ center: { ...center, [side]: v } })} />
        ))}
        <Slider steps={200} label="Motion speed" value={design.speed} defaultValue={0.35} onChange={(v) => onChange({ speed: v })} />
      </div>
    </Section>
  );
}

export function EffectsSection({ design, className, onChange }: { design: Design; className?: string; onChange: (patch: Partial<Design>) => void }) {
  return (
    <Section title="Effects" className={className}>
      <Slider steps={200} label="Grain" value={design.grain} defaultValue={0.15} onChange={(v) => onChange({ grain: v })} />
    </Section>
  );
}
