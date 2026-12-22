// Backgrounds: one per gradient style (one of the examples on its style page, so the picture
// already exists in public/gradients), plus the gradient last edited in the gradient tool.
import { STYLE_EXAMPLES, paletteName } from '@/data/style-examples';
import { designFor } from '@/lib/design-for';
import { loadDraft, type Design } from '@/state/design';

export interface Background {
  id: string;
  name: string;
  /** Small picture for the list; null for the draft, which is drawn when shown. */
  thumb: string | null;
  design: () => Design;
}

export const DRAFT_BG = 'draft';

export const BACKGROUNDS: Background[] = STYLE_EXAMPLES.map((p, i) => {
  // Take a different example in turn, so neighbours in the list do not share a palette.
  const v = p.variants[i % p.variants.length];
  return {
    id: p.slug,
    name: `${p.style.name}, ${paletteName(v.palette)}`,
    thumb: `/gradients/${p.slug}-${v.key}.webp`,
    design: () => {
      const d = designFor(p.style.id, v.palette);
      return v.soften ? { ...d, finish: { soften: v.soften } } : d;
    },
  };
});

/** The gradient from the gradient tool, if there is one on this device. */
export function draftBackground(): Background | null {
  const d = loadDraft();
  return d ? { id: DRAFT_BG, name: 'Your gradient', thumb: null, design: () => d } : null;
}
