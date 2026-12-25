// What each page under /tools/transparent-background opens the tool with. The page of a slug is in src/data/cut-pages.ts.
import type { Kind } from './kind';
import type { Look } from './settings';

export interface Start {
  look: Partial<Look>;
  /** What there is to see until a picture comes. */
  sample: 'logo' | 'signature';
  /** What the picture is taken for. null: whatever it looks like, as a logo can be drawn on paper too. */
  kind: Kind | null;
}
export const STARTS: Record<string, Start> = {
  'remove-white-background': { look: { color: 'own' }, sample: 'logo', kind: null },
  'white-logo': { look: { color: 'white' }, sample: 'logo', kind: null },
  'transparent-signature': { look: { color: 'own' }, sample: 'signature', kind: 'ink' },
};

/** From the end of an address: ?template=<slug>. */
export function startOf(query: string): Start | null {
  const slug = new URLSearchParams(query).get('template') ?? '';
  return Object.hasOwn(STARTS, slug) ? STARTS[slug] : null;
}
