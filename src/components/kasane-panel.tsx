import { KASANE_DIALS, kasaneNorm, type KasaneParams } from '@/engine/pro/kasane';
import type { Design } from '@/state/design';
import { Slider as UiSlider } from '@/components/ui/slider';
import { iconBtn } from '@/lib/ui';
import { Icon } from './icon';
import { Section } from './inspector';

/** The original Kasane Pro panel: Paint and Light dials. */
export function KasanePanel({ design, className, onKasane, onReset }: {
  design: Design;
  className?: string;
  onKasane: (patch: Partial<KasaneParams>) => void;
  onReset: () => void;
}) {
  const k = kasaneNorm(design.kasane ?? {});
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
        {KASANE_DIALS.map((g) => (
          <div key={g.group} className="flex flex-col gap-3.5">
            <h3 className="text-xs font-medium text-muted-foreground">{g.group}</h3>
            {g.items.map((it) => {
              const v = k[it.key];
              const text = `${v}${it.unit}`;
              return (
                <div key={it.key} className="flex flex-col gap-2.5" title={`${it.label}, ${it.hint}. Double-click to reset.`} onDoubleClick={() => onKasane({ [it.key]: undefined })}>
                  <span className="flex justify-between text-[0.8125rem]">
                    <span>{it.label}</span>
                    <span className="text-muted-foreground tabular-nums">{text}</span>
                  </span>
                  <UiSlider
                    min={it.min}
                    max={it.max}
                    step={1}
                    largeStep={10}
                    value={[v]}
                    thumbLabel={`${it.label}, ${it.hint}`}
                    valueText={text}
                    onValueChange={(val) => onKasane({ [it.key]: Array.isArray(val) ? val[0] : (val as number) })}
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
