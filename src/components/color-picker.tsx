import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { hexToHsv, hsvToHex, normaliseHex, type Hsv } from '@/engine/color';
import { movable } from '@/lib/movable';
import { readColour, toHex } from '@/tools/color-converter/convert';
import { Slider } from '@/components/ui/slider';
import { EyeDropperButton, RecentColours } from './colour-parts';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface Props {
  name: string;
  hex: string;
  recent: string[];
  onChange: (hex: string) => void;
  /** What else there is to set about this colour, above the recent ones. */
  children?: ReactNode;
}

/** Saturation/brightness square, hue bar, hex field, eyedropper and recent colours. */
export function ColorPicker({ name, hex, recent, onChange, children }: Props) {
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

  /** A hex code, or a colour in any other notation, which becomes one. The text of a word that is still being written stays as it is. */
  const setFromHex = (value: string, writing = false) => {
    const other = readColour(value), h = normaliseHex(value) ?? (other && toHex({ ...other, a: 1 }));
    if (!h) return false;
    const next = hexToHsv(h);
    setHsv(next.s === 0 ? { ...next, h: hsv.h } : next);
    if (!writing) setText(h);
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
          if (e.button) return;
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
          {...movable('Saturation and brightness', `Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`, hsv.s * 100, true)}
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
        <label className="flex h-9 flex-1 items-center gap-2 rounded-full bg-muted px-3 text-[0.8125rem] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
          <span className="text-muted-foreground">Hex</span>
          <input
            className="w-full bg-transparent font-mono text-[0.8125rem] uppercase outline-none"
            value={text}
            spellCheck={false}
            aria-label={`Hex code of ${name}`}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value.trim().length > 5 && normaliseHex(e.target.value)) setFromHex(e.target.value, (e.nativeEvent as InputEvent).isComposing);
            }}
            onBlur={() => { if (!setFromHex(text)) setText(hex); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !setFromHex(text)) setText(hex); }}
          />
        </label>
        <EyeDropperButton onPick={setFromHex} />
      </div>

      {children}
      <RecentColours recent={recent} onPick={setFromHex} />
    </div>
  );
}
