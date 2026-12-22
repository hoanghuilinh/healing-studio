// The pictures of each style in public/gradients: the main one of its page, and three examples. Kept
// apart from the words of the pages, so that a tool with a list of backgrounds does not load them.
import { PALETTES } from './palettes';
import { GALLERY } from './gallery';
import { STYLES, styleSlug, type StyleDef } from './styles';
import { MELT_PALETTES } from '../engine/pro/melt';
import { KASANE_PALETTES, RANG_PALETTES } from '../engine/pro/sets';

/** Palettes for the three small examples on each page: picked to differ from the hero. */
const VARIANT_PALETTES = ['lagoon', 'sunset', 'orchid', 'mint', 'midnight', 'peach'];
/** Rang uses the original Rang colour sets: Ocaso for the main picture, then three other forms. */
const RANG_HERO = 'd-rang';
const RANG_VARIANTS = ['rg22', 'rg15'];
/** Melt uses the original Melt colour sets: Molten (the original's default), then three more. */
const MELT_HERO = 'd-melt';
const MELT_VARIANTS = ['ml10', 'ml3'];
/** Kasane uses the original Kasane colour sets: January sunrise (the original's default), then three Pro sets. */
const KASANE_HERO = 'd-bokashi';
const KASANE_VARIANTS = ['bk2', 'bk20'];
/** The third example of Rang, Melt and Kasane is the main picture with the original Soften, to show the Finish. */
const PRO_SOFTEN = 24;

export interface Variant { key: string; palette: string; soften?: number }

const plain = (palette: string): Variant => ({ key: palette, palette });

export interface StyleExamples {
  style: StyleDef;
  slug: string;
  /** Palette of the main picture (the gallery pick for this style when there is one). */
  heroPalette: string;
  /** Three examples: a palette, and for Rang, Melt and Kasane one softened (Finish). `key` names the picture. */
  variants: Variant[];
}

function proVariants(id: StyleDef['id']): Variant[] | null {
  const [hero, list] = id === 'rang' ? [RANG_HERO, RANG_VARIANTS] : id === 'melt' ? [MELT_HERO, MELT_VARIANTS] : id === 'kasane' ? [KASANE_HERO, KASANE_VARIANTS] : [null, null];
  if (!hero || !list) return null;
  return [...list.map(plain), { key: `${hero}-soft`, palette: hero, soften: PRO_SOFTEN }];
}

export const STYLE_EXAMPLES: StyleExamples[] = STYLES.map((s) => {
  const fromGallery = GALLERY.find((g) => g.style === s.id)?.palette ?? 'iridescent';
  return {
    style: s,
    slug: styleSlug(s),
    heroPalette: s.id === 'rang' ? RANG_HERO : s.id === 'melt' ? MELT_HERO : s.id === 'kasane' ? KASANE_HERO : fromGallery,
    variants: proVariants(s.id) ?? VARIANT_PALETTES.filter((p) => p !== fromGallery).slice(0, 3).map(plain),
  };
});

export const paletteName = (id: string) => PALETTES.find((p) => p.id === id)?.name ?? RANG_PALETTES.find((p) => p.id === id)?.name ?? MELT_PALETTES.find((p) => p.id === id)?.name ?? KASANE_PALETTES.find((p) => p.id === id)?.name ?? id;
