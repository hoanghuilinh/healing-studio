import { Slider as UiSlider } from '@/components/ui/slider';

/** Labelled slider with its value. Double-click to reset; Shift + arrow keys take bigger steps. */
export function Slider({ label, value, onChange, format, defaultValue }: {
  label: string;
  value: number; // 0..1
  onChange: (v: number) => void;
  format?: (v: number) => string;
  defaultValue?: number;
}) {
  const text = format ? format(value) : `${Math.round(value * 100)}%`;
  return (
    <div className="flex flex-col gap-2.5" onDoubleClick={() => defaultValue !== undefined && onChange(defaultValue)} title={defaultValue !== undefined ? "Double-click to reset" : undefined}>
      <span className="flex justify-between text-[13px]">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">{text}</span>
      </span>
      <UiSlider
        min={0}
        max={1}
        step={0.005}
        largeStep={0.1}
        value={[value]}
        thumbLabel={label}
        valueText={text}
        onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : (v as number))}
      />
    </div>
  );
}
