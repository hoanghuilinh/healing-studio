import { finishOf, type Design } from '@/state/design';
import { Slider as UiSlider } from '@/components/ui/slider';
import { Section } from './inspector';

/** The original Finish group for Rang, Melt and Kasane: Soften for all three, Noise for Melt. */
export function FinishSection({ design, className, onFinish }: {
  design: Design;
  className?: string;
  onFinish: (patch: { soften?: number; noise?: number }) => void;
}) {
  const f = finishOf(design);
  const dials = [
    { key: 'soften' as const, label: 'Soften', hint: 'blurs the whole picture', max: 80, unit: 'px' },
    // Rang and Kasane have their own grain dials, so the original offers Noise for Melt only.
    ...(design.style === 'melt' ? [{ key: 'noise' as const, label: 'Noise', hint: 'a film grain over the picture', max: 100, unit: '%' }] : []),
  ];
  return (
    <Section title="Finish" className={className}>
      <div className="flex flex-col gap-3.5">
        {dials.map((it) => {
          const v = f[it.key];
          const text = `${v}${it.unit}`;
          return (
            <div key={it.key} className="flex flex-col gap-2.5" title={`${it.label}, ${it.hint}. Double-click to reset.`} onDoubleClick={() => onFinish({ [it.key]: 0 })}>
              <span className="flex justify-between text-[0.8125rem]">
                <span>{it.label}</span>
                <span className="text-muted-foreground tabular-nums">{text}</span>
              </span>
              <UiSlider
                min={0}
                max={it.max}
                step={1}
                largeStep={10}
                value={[v]}
                thumbLabel={`${it.label}, ${it.hint}`}
                valueText={text}
                onValueChange={(val) => onFinish({ [it.key]: Array.isArray(val) ? val[0] : (val as number) })}
              />
            </div>
          );
        })}
      </div>
    </Section>
  );
}
