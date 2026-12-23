// What happens to codes, ready to be tried. Places as in harm.ts: parts of the picture, 0 to 1.
import type { Cover, Spot } from './harm';

export const INK_SPOT = '#1E2F7D', WORN = '#FFFFFF';
const line = (wide: number, ...points: Spot[]): Cover => ({ points, wide, color: WORN });
const drop = (x: number, y: number, wide: number): Cover => ({ points: [[x, y]], wide, color: INK_SPOT });
export const HARMS = [
  { id: 'none', label: 'Nothing', covers: [] },
  { id: 'ink', label: 'Ink', covers: [drop(0.63, 0.47, 0.2), drop(0.77, 0.6, 0.07), drop(0.5, 0.64, 0.05), drop(0.8, 0.4, 0.035)] },
  { id: 'scratch', label: 'Scratches', covers: [line(0.011, [0.4, 0.24], [0.5, 0.5], [0.56, 0.9]), line(0.008, [0.46, 0.16], [0.58, 0.44], [0.66, 0.84]), line(0.012, [0.9, 0.42], [0.68, 0.53], [0.5, 0.57])] },
  { id: 'fold', label: 'A fold', covers: [line(0.018, [-0.02, 0.44], [1.02, 0.54])] },
  { id: 'sticker', label: 'A sticker', covers: [{ color: '#FACC15', points: [[0.392, 0.414], [0.59, 0.39], [0.614, 0.588], [0.416, 0.612]] }] },
  { id: 'torn', label: 'A torn corner', covers: [{ color: '#D4D4D8', points: [[1.05, 0.62], [0.96, 0.66], [0.9, 0.7], [0.86, 0.77], [0.79, 0.82], [0.75, 0.9], [0.7, 0.95], [0.67, 1.05], [1.05, 1.05]] }] },
  { id: 'mark', label: 'A covered mark', covers: [{ color: '#F472B6', points: [[-0.05, -0.05], [0.25, -0.05], [0.24, 0.19], [0.21, 0.24], [-0.05, 0.25]] }] },
] as const satisfies { id: string; label: string; covers: readonly Cover[] }[];
export type HarmId = (typeof HARMS)[number]['id'];
