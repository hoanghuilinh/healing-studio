import { focusRing, iconBtn } from '@/lib/ui';
import { Icon } from './icon';

// Chrome and Edge only; other browsers hide the button.
interface EyeDropperApi { open(): Promise<{ sRGBHex: string }> }
const EyeDropperCtor = typeof window !== 'undefined'
  ? (window as unknown as { EyeDropper?: new () => EyeDropperApi }).EyeDropper
  : undefined;

/** Takes a colour from anywhere on the screen. */
export function EyeDropperButton({ onPick }: { onPick: (hex: string) => void }) {
  return EyeDropperCtor ? (
    <button
      type="button"
      className={`${iconBtn} border border-border`}
      aria-label="Pick a colour from the screen"
      title="Pick a colour from the screen"
      onClick={async () => {
        try {
          const { sRGBHex } = await new EyeDropperCtor().open();
          onPick(sRGBHex);
        } catch { /* closed with Esc */ }
      }}
    >
      <Icon name="eyedropper" />
    </button>
  ) : null;
}

/** Colours used lately, in any tool. */
export function RecentColours({ recent, onPick }: { recent: string[]; onPick: (hex: string) => void }) {
  return recent.length > 0 ? (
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
            onClick={() => onPick(h)}
          />
        ))}
      </div>
    </div>
  ) : null;
}
