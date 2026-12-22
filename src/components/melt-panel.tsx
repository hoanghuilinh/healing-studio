import { MELT_DIALS, MELT_DIRECTIONS, MELT_GROUPS, meltNorm, meltValueText, type MeltParams } from '@/engine/pro/melt';
import type { Design } from '@/state/design';
import { Slider as UiSlider } from '@/components/ui/slider';
import { chip, iconBtn } from '@/lib/ui';
import { Icon } from './icon';
import { Section } from './inspector';

/** The original Melt panel: Bands, Seams, Colour and Motion dials, plus which way the stack faces. */
export function MeltPanel({ design, className, onMelt, onReset }: {
  design: Design;
  className?: string;
  onMelt: (patch: Partial<MeltParams>) => void;
  onReset: () => void;
}) {
  const m = meltNorm(design.melt ?? {});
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
        {MELT_GROUPS.map((g) => (
          <div key={g} className="flex flex-col gap-3.5">
            <h3 className="text-xs font-medium text-muted-foreground">{g}</h3>
            {MELT_DIALS.filter((d) => d.group === g).map((d) => {
              const v = m[d.key];
              const text = meltValueText(d, v);
              return (
                <div key={d.key} className="flex flex-col gap-2.5" title={`${d.hint}. Double-click to reset.`} onDoubleClick={() => onMelt({ [d.key]: d.rest })}>
                  <span className="flex justify-between text-[0.8125rem]">
                    <span>{d.label}</span>
                    <span className="text-muted-foreground tabular-nums">{text}</span>
                  </span>
                  <UiSlider
                    min={d.min}
                    max={d.max}
                    step={1}
                    largeStep={10}
                    value={[v]}
                    thumbLabel={`${d.label}, ${d.hint.toLowerCase()}`}
                    valueText={text}
                    onValueChange={(val) => onMelt({ [d.key]: Array.isArray(val) ? val[0] : (val as number) })}
                  />
                </div>
              );
            })}
            {g === 'Motion' && (
              <div className="flex flex-col gap-2">
                <span className="text-[0.8125rem]">Direction</span>
                <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Which way the bands rise">
                  {MELT_DIRECTIONS.map((label, i) => {
                    const on = ((Math.round(m.dir) % 4) + 4) % 4 === i;
                    return <button key={label} className={`${chip(on)} px-0`} aria-pressed={on} onClick={() => onMelt({ dir: i })}>{label}</button>;
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}
