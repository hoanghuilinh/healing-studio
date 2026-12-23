// What the pages under /tools/shape start with, and the ready shapes of each.
import type { Touch } from '../tools/shape/radius';
import { BLOBS, COLOURINGS, DEFAULTS, DIVIDERS, PICTURES, type BlobLook, type Divider, type Settings } from '../tools/shape/settings';
import { asDivider, type Slant } from '../tools/shape/slant';
import type { EdgeId } from '../tools/shape/wave';

export interface Look<T> { name: string; set: Partial<T> }

const named = <T,>(list: { name: string; set: T }[], ...names: string[]) => names.map((n) => list.find((l) => l.name === n)!);
const bent = (name: string, height: number, edge: EdgeId, count: number, uneven: number, layers: number, seed: number, more: Partial<Divider> = {}): Look<Divider> => ({ name, set: { edge, count, uneven, layers, seed, height, hangs: false, mirror: false, ...more } });

export const WAVE_LOOKS: Look<Divider>[] = [
  ...named(DIVIDERS, 'Calm', 'Swell', 'Choppy', 'Ripples'),
  bent('One long wave', 160, 'waves', 1, 0.6, 1, 1), bent('Uneven', 180, 'waves', 4, 0.8, 1, 10), bent('Deep', 260, 'waves', 2, 0.6, 4, 2), bent('Surf', 280, 'waves', 5, 0.35, 5, 5),
];
export const DIVIDER_LOOKS: Look<Divider>[] = named(DIVIDERS, 'Swell', 'Curve', 'Slant', 'Clouds', 'Mountains', 'Zigzag', 'Paint', 'Torn paper');
export const MOTION_LOOKS: Look<Divider>[] = [...named(DIVIDERS, 'Swell', 'Calm', 'Choppy'), ...WAVE_LOOKS.slice(6), ...named(DIVIDERS, 'Clouds', 'Mountains', 'Ripples')];
/** The paper lies above and is torn at its lower edge; the layer behind is its white inside. */
export const TORN_LOOKS: Look<Divider>[] = [
  ...named(DIVIDERS, 'Torn paper'), bent('Fine', 50, 'torn', 1, 0.15, 2, 3), bent('Rough', 110, 'torn', 8, 0.6, 2, 5), bent('Ripped', 140, 'torn', 1, 0.9, 2, 1),
].map(({ name, set }) => ({ name, set: { ...set, hangs: true } }));
/** Each with the color it is known by. */
const dripping = (name: string, above: string, height: number, count: number, uneven: number, seed: number) => bent(name, height, 'drips', count, uneven, 1, seed, { above, hangs: true });
export const DRIP_LOOKS: Look<Divider>[] = [
  dripping('Paint', '#E11D48', 260, 6, 0.8, 5), dripping('Honey', '#F2A20C', 300, 4, 0.7, 7), dripping('Chocolate', '#4A2314', 260, 6, 0.8, 8), dripping('Slime', '#6CC41B', 240, 10, 0.9, 1),
  dripping('Icing', '#FF9EC4', 140, 14, 0.6, 2), dripping('Ink', '#14122B', 240, 10, 0.9, 9), dripping('Caramel', '#B5651D', 300, 4, 0.7, 3), dripping('Lava', '#FF4B1F', 260, 6, 0.8, 3),
];
export const PICTURE_LOOKS = PICTURES;
export const BLOB_LOOKS: Look<BlobLook>[] = BLOBS;
const touch = (name: string, top: number, right: number, bottom: number, left: number): { name: string; set: Touch } => ({ name, set: { top, right, bottom, left } });
export const RADIUS_LOOKS = [
  touch('Pebble', 30, 30, 30, 30), touch('Stone', 35, 65, 60, 45), touch('Egg', 50, 60, 50, 60), touch('Mango', 67, 35, 30, 60),
  touch('Fig', 33, 40, 70, 66), touch('Shield', 50, 30, 50, 30), touch('Gumdrop', 55, 85, 45, 85), touch('Pick', 50, 50, 50, 20),
  touch('Leaf', 25, 75, 75, 25), touch('Petal', 15, 85, 85, 15), touch('Cushion', 85, 85, 15, 15), touch('Blade', 0, 100, 100, 0),
];
export const SLANT: Slant = { angle: 4, edges: 'both', rises: true, parallel: true, over: false, colour: '#3B5BFF', before: '#FFFFFF', after: '#F3EFE6' };

const divider = (set: Partial<Divider>): Settings => ({ ...DEFAULTS, kind: 'divider', divider: { ...DEFAULTS.divider, ...set } });
const blob = (set: Partial<BlobLook>): Settings => ({ ...DEFAULTS, kind: 'blob', blob: { ...DEFAULTS.blob, ...set } });
export const STARTS: Record<string, Settings> = {
  'svg-wave-generator': divider({ ...WAVE_LOOKS[1].set, clear: true }),
  'section-divider': divider({}),
  'layered-waves': { ...DEFAULTS, kind: 'picture', picture: { ...DEFAULTS.picture, colours: COLOURINGS[0].colours } },
  'wave-animation': divider({ moves: true, above: '#0A1230', below: '#1F8FA8' }),
  'slanted-section': divider(asDivider(SLANT)),
  'torn-paper-edge': divider({ ...TORN_LOOKS[0].set, above: '#E9D9BF', below: '#2F5BD3', behind: '#FFFFFF' }),
  'drip-effect': divider({ ...DRIP_LOOKS[0].set, below: '#FFFFFF', clear: true }),
  'blob-generator': blob({}),
  'blob-image-mask': blob({ ...BLOBS[4].set, fill: 'photo' }),
  'animated-blob': blob({ ...BLOBS[0].set, moves: true, seconds: 12, colour: '#7C5CFF', second: '#19C3B2' }),
  'css-blob': blob({ ...BLOBS[0].set }),
};
