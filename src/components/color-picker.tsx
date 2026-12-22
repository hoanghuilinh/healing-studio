import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { hexToHsv, hsvToHex, normaliseHex, type Hsv } from '@/engine/color';
import { Slider } from '@/components/ui/slider';
import { focusRing, iconBtn } from '@/lib/ui';
import { Icon } from './icon';

// Chrome and Edge only; other browsers hide the button.
interface EyeDropperApi { open(): Promise<{ sRGBHex: string }> }
const EyeDropperCtor = typeof window !== 'undefined'
  ? (window as unknown as { EyeDropper?: new () => EyeDropperApi }).EyeDropper
  : undefined;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface Props {
  name: string;
  hex: string;
  recent: string[];
  onChange: (hex: string) => void;
}

/** Saturation/brightness square, hue bar, hex field, eyedropper and recent colours. */
export function ColorPicker({ name, hex, recent, onChange }: Props) {
  // Hue is kept here so it survives greys, where the hex alone has no hue.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(hex));
  const [text, setText] = useState(hex);
  const [lastHex, setLastHex] = useState(hex);
  const areaRef = useRef<HTMLDivElement>(null);

  // The colour changed from outside (undo, a ring on the canvas): follow it.
  if (hex !== lastHex) {
    setLastHex(hex);
    if (hsvToHex(hsv) !== hex) setHsv(hexToHsv(hex));
    setText(hex);
  }

  const apply = (next: Hsv) => {
    setHsv(next);
    const out = hsvToHex(next);
    setText(out);
    setLastHex(out);
    onChange(out);
  };

  const setFromHex = (value: string) => {
    const h = normaliseHex(value);
    if (!h) return false;
    const next = hexToHsv(h);
    setHsv(next.s === 0 ? { ...next, h: hsv.h } : next);
    setText(h);
    setLastHex(h);
    onChange(h);
    return true;
  };

  const pointArea = (e: PointerEvent) => {
    const r = areaRef.current!.getBoundingClientRect();
    apply({ ...hsv, s: clamp01((e.clientX - r.left) / r.width), v: clamp01(1 - (e.clientY - r.top) / r.height) });
  };

  const keyArea = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.01;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!d) return;
    e.preventDefault();
    apply({ ...hsv, s: clamp01(hsv.s + d[0]), v: clamp01(hsv.v + d[1]) });
  };

  const pure = hsvToHex({ h: hsv.h, s: 1, v: 1 });

  return (
    <div className="flex w-64 max-w-[calc(100vw-3.5rem)] flex-col gap-3">
      <div
        ref={areaRef}
        className="relative h-36 cursor-crosshair touch-none rounded-xl"
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pure})` }}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          pointArea(e);
          areaRef.current?.querySelector<HTMLElement>('button')?.focus();
        }}
        onPointerMove={(e) => e.buttons === 1 && pointArea(e)}
      >
        <button
          type="button"
          className="absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hex }}
          aria-label={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%. Arrow keys change it.`}
          onKeyDown={keyArea}
        />
      </div>

      <Slider
        className="hue [&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-track]]:h-3! [&_[data-slot=slider-track]]:bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]"
        min={0}
        max={360}
        step={1}
        largeStep={15}
        value={[hsv.h]}
        thumbLabel="Hue"
        valueText={`${Math.round(hsv.h)}°`}
        onValueChange={(v) => apply({ ...hsv, h: Array.isArray(v) ? v[0] : (v as number) })}
      />

      <div className="flex gap-2">
        <label className="flex h-9 flex-1 items-center gap-2 rounded-full bg-muted px-3 text-[0.8125rem]">
          <span className="text-muted-foreground">Hex</span>
          <input
            className="w-full bg-transparent font-mono text-[0.8125rem] uppercase outline-none"
            value={text}
            spellCheck={false}
            aria-label={`Hex code of ${name}`}
            onChange={(e) => {
              setText(e.target.value);
              if (/^#?([0-9a-f]{6})$/i.test(e.target.value.trim())) setFromHex(e.target.value);
            }}
            onBlur={() => { if (!setFromHex(text)) setText(hex); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !setFromHex(text)) setText(hex); }}
          />
        </label>
        {EyeDropperCtor && (
          <button
            type="button"
            className={`${iconBtn} border border-border`}
            aria-label="Pick a colour from the screen"
            title="Pick a colour from the screen"
            onClick={async () => {
              try {
                const { sRGBHex } = await new EyeDropperCtor().open();
                setFromHex(sRGBHex);
              } catch { /* closed with Esc */ }
            }}
          >
            <Icon name="eyedropper" />
          </button>
        )}
      </div>

      {recent.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">Recent</span>
          <div className="flex flex-wrap gap-1.5">
            {recent.map((h) => (
              <button
                key={h}
                type="button"
                className={`size-6 rounded-full border border-border ${focusRing}`}
                style={{ background: h }}
                aria-label={`Use ${h}`}
                title={h}
                onClick={() => setFromHex(h)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
