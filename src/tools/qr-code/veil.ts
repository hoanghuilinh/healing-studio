// What may be said about a background that can be seen through. Only the tool needs it: the page about them looks at what is behind.
import type { Finding } from './check';
import { lightness } from './drawing';
import { VEIL, type Settings } from './settings';

/** How light a veil makes even something black, so that a pattern behind it does no harm, and how much a white one covers for that with something to spare. */
const COVERED = 0.6;
export const CALM = 0.7;
export function thinVeil(set: Settings): Finding[] {
  const ground = lightness(set.ground);
  // A ground that is dark itself is another matter: no veil of it is thick enough.
  if (set.clear || !set.veil || ground < COVERED || ground * set.veil >= COVERED - 1e-6) return [];
  const veil = Math.max(CALM, Math.ceil((COVERED / ground) * 20) / 20);
  return [{ id: 'veil', grade: 1, says: 'Fine on a calm photo. A busy pattern shows through too much.', fix: { label: 'Cover more', set: { veil: veil > VEIL[1] ? undefined : veil } } }];
}
