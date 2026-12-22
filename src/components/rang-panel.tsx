import { RANG_DIALS, RANG_FORMS, rangNorm, type RangParams } from '@/engine/pro/rang';
import { RANG_LOOKS } from '@/engine/pro/sets';
import type { Design } from '@/state/design';
import { Slider as UiSlider } from '@/components/ui/slider';
import { chip, iconBtn } from '@/lib/ui';
import { Icon } from './icon';
import { Section } from './inspector';

/** The original Rang panel: form, a preset per form ("every dial set"), and the dials in three groups. */
export function RangPanel({ design, className, onRang, onReset }: {
  design: Design;
  className?: string;
  onRang: (patch: Partial<RangParams>) => void;
  onReset: () => void;
}) {
  const r = rangNorm(design.rang ?? {});
  const looks = RANG_LOOKS[r.form] ?? [];
  const isLook = (look: Partial<RangParams>) => Object.entries(look).every(([k, v]) => r[k as keyof RangParams] === v);

  return (
    <Section
      title="Adjust"
      className={className}
      actions={
        <button className={iconBtn} onClick={onReset} aria-label="Reset sliders" title="Reset sliders">
          <Icon name="magic-wand" />
        </button>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">Form</h3>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Form">
            {RANG_FORMS.map((f) => (
              // Choosing a form starts from its first preset, as in the original.
              <button key={f.id} className={`${chip(r.form === f.id)} px-0`} aria-pressed={r.form === f.id} onClick={() => onRang({ ...(RANG_LOOKS[f.id]?.[0]?.rang ?? {}), form: f.id })}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {looks.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">Presets <span className="font-normal">for the {r.form}, every dial set</span></h3>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Presets for the ${r.form}`}>
              {looks.map((l) => (
                <button key={l.id} className={chip(isLook(l.rang))} aria-pressed={isLook(l.rang)} onClick={() => onRang(l.rang)}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {RANG_DIALS.map((g) => (
          <div key={g.group} className="flex flex-col gap-3.5">
            <h3 className="text-xs font-medium text-muted-foreground">{g.group}</h3>
            {g.items.map((it) => {
              const min = it.min ?? 0, max = it.max ?? 100;
              const v = r[it.key] as number;
              const text = `${Math.round(v)}${it.unit ?? (min === 0 && max === 100 ? '%' : '')}`;
              return (
                <div key={it.key} className="flex flex-col gap-2.5" title={`${it.label}, ${it.hint}. Double-click to reset.`} onDoubleClick={() => onRang({ [it.key]: (RANG_LOOKS[r.form]?.[0]?.rang?.[it.key] ?? 0) as number })}>
                  <span className="flex justify-between text-[0.8125rem]">
                    <span>{it.label}</span>
                    <span className="text-muted-foreground tabular-nums">{text}</span>
                  </span>
                  <UiSlider
                    min={min}
                    max={max}
                    step={1}
                    largeStep={10}
                    value={[v]}
                    thumbLabel={`${it.label}, ${it.hint}`}
                    valueText={text}
                    onValueChange={(val) => onRang({ [it.key]: Array.isArray(val) ? val[0] : (val as number) })}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Section>
  );
}
