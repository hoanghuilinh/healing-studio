import { GALLERY } from '@/data/gallery';
import { PALETTES } from '@/data/palettes';
import { STYLES, type StyleId } from '@/data/styles';
import { defaultDesign, fromPalette, type Design } from '@/state/design';

export const isStyleId = (v: unknown): v is StyleId => typeof v === 'string' && STYLES.some((s) => s.id === v);

/**
 * A ready design for a style and palette: the gallery's tuned sliders when the
 * gallery has this pairing, otherwise the style's defaults.
 */
export function designFor(style: StyleId, paletteId?: string): Design {
  const palette = PALETTES.find((p) => p.id === paletteId)
    ?? PALETTES.find((p) => p.id === GALLERY.find((g) => g.style === style)?.palette)
    ?? PALETTES[0];
  const tuned = GALLERY.find((g) => g.style === style && g.palette === palette.id);
  const base = defaultDesign();
  return {
    ...base,
    ...fromPalette(palette),
    style,
    params: tuned?.params ? { [style]: tuned.params } : {},
    seed: tuned?.seed ?? base.seed,
    grain: tuned?.grain ?? base.grain,
    center: tuned?.center ?? base.center,
  };
}
