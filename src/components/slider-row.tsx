import type { CSSProperties } from 'react';
import { Slider as UiSlider } from '@/components/ui/slider';

/** Labelled slider with its value. Double-click to reset; Shift + arrow keys take bigger steps. */
export function Slider({ label, value, onChange, format, defaultValue, steps = 100, track }: {
  label: string;
  value: number; // 0..1
  onChange: (v: number) => void;
  format?: (v: number) => string;
  defaultValue?: number;
  /** How many units the range holds. One arrow key press moves one unit, so it must not be finer than the caller rounds to. */
  steps?: number;
  /** A CSS gradient of what each place on it stands for. */
  track?: string;
}) {
  // Counted in whole units. With a step like 1/370 Firefox rounds the value, no longer finds it on a step,
  // and tells screen readers that it is not valid.
  const text = format ? format(value) : `${Math.round(value * 100)}%`, units = Math.round(steps);
  return (
    <div className="flex flex-col gap-2.5" onDoubleClick={() => defaultValue !== undefined && onChange(defaultValue)} title={defaultValue !== undefined ? "Double-click to reset" : undefined}>
      <span className="flex justify-between text-[0.8125rem]">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">{text}</span>
      </span>
      <UiSlider
        className={track && 'hue [&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-track]]:h-3! [&_[data-slot=slider-track]]:bg-[image:var(--track)]'}
        style={track ? { '--track': track } as CSSProperties : undefined}
        min={0}
        max={units}
        step={1}
        largeStep={Math.max(1, Math.round(units / 10))}
        value={[+(value * units).toFixed(3)]}
        thumbLabel={label}
        valueText={text}
        onValueChange={(v) => onChange((Array.isArray(v) ? v[0] : (v as number)) / units)}
      />
    </div>
  );
}
