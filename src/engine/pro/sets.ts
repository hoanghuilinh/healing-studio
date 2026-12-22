// The colour sets of Rang and Kasane and the looks of Rang, from the original bundle. Apart from the
// dials (rang.ts, kasane.ts), which are needed to read any design: these are only for choosing one.
import kasane from '@/data/kasane-pro.json';
import rang from '@/data/rang-pro.json';
import type { KasanePalette } from './kasane';
import type { RangForm, RangLook, RangPalette } from './rang';

/** Rang: presets per form ("every dial set"). */
export const RANG_LOOKS = rang.looks as unknown as Record<RangForm, RangLook[]>;
/** Rang: colour sets ("the colours alone, for any form"), 8 to 10 colours each. */
export const RANG_PALETTES = rang.palettes as RangPalette[];
/** Kasane: the original's default (January sunrise) and the 31 Pro colour sets, 5 to 8 colours, each with its own dials. */
export const KASANE_PALETTES = kasane.palettes as KasanePalette[];
