import { GALLERY } from '@/data/gallery';
import { PALETTES } from '@/data/palettes';
import { STYLES, type StyleId } from '@/data/styles';
import { defaultDesign, fromKasanePalette, fromMeltPalette, fromPalette, fromRangPalette, type Design } from '@/state/design';
import { MELT_PALETTES } from '@/engine/pro/melt';
import { KASANE_PALETTES } from '@/engine/pro/kasane';
import { RANG_PALETTES } from '@/engine/pro/rang';

/** Rang opens on the original's own default: Ocaso, with its dials (the Petal lens). */
export const RANG_DEFAULT_PALETTE = 'd-rang';
/** Melt opens on the original's own default, Molten. */
export const MELT_DEFAULT_PALETTE = 'd-melt';
/** Kasane opens on the original's own default, January sunrise. */
export const KASANE_DEFAULT_PALETTE = 'd-bokashi';

export const isStyleId = (v: unknown): v is StyleId => typeof v === 'string' && STYLES.some((s) => s.id === v);

/**
 * A ready design for a style and palette: the gallery's tuned sliders when the
 * gallery has this pairing, otherwise the style's defaults.
 */
export function designFor(style: StyleId, paletteId?: string): Design {
  // Rang uses the original Rang colour sets, dark end first, each with its own dials.
  if (style === 'kasane') {
    const kp = KASANE_PALETTES.find((p) => p.id === paletteId) ?? KASANE_PALETTES.find((p) => p.id === KASANE_DEFAULT_PALETTE)!;
    return { ...defaultDesign(), ...fromKasanePalette(kp), style };
  }
  if (style === 'melt') {
    const mp = MELT_PALETTES.find((p) => p.id === paletteId) ?? MELT_PALETTES.find((p) => p.id === MELT_DEFAULT_PALETTE)!;
    return { ...defaultDesign(), ...fromMeltPalette(mp), style };
  }
  if (style === 'rang') {
    const rp = RANG_PALETTES.find((p) => p.id === paletteId) ?? RANG_PALETTES.find((p) => p.id === RANG_DEFAULT_PALETTE)!;
    return { ...defaultDesign(), ...fromRangPalette(rp), style, rang: { ...rp.rang } };
  }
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
