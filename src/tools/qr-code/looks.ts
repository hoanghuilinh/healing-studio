// The ready looks and colors of the tool.
import { INK, SOFT, type Paint, type Shape } from './settings';

export const LOOKS: { name: string; set: Shape }[] = [
  { name: 'Classic', set: { body: 'joined', round: 0, size: 1, frame: 'square', middle: 'square' } },
  { name: 'Soft', set: SOFT },
  { name: 'Liquid', set: { body: 'liquid', round: 1, size: 1, frame: 'round', middle: 'circle' } },
  { name: 'Dots', set: { body: 'single', round: 1, size: 0.9, frame: 'round', middle: 'circle' } },
  { name: 'Fine dots', set: { body: 'single', round: 1, size: 0.74, frame: 'soft', middle: 'circle' } },
  { name: 'Rings', set: { body: 'single', round: 1, size: 0.96, frame: 'circle', middle: 'circle' } },
  { name: 'Tiles', set: { body: 'single', round: 0.4, size: 0.88, frame: 'soft', middle: 'soft' } },
  { name: 'Rows', set: { body: 'rows', round: 1, size: 0.82, frame: 'round', middle: 'round' } },
  { name: 'Columns', set: { body: 'columns', round: 1, size: 0.82, frame: 'round', middle: 'round' } },
  { name: 'Leaf', set: { body: 'joined', round: 1, size: 1, frame: 'leaf', middle: 'leaf' } },
  { name: 'Diamonds', set: { body: 'diamond', round: 0, size: 1.16, frame: 'square', middle: 'square' } },
  { name: 'Stars', set: { body: 'star', round: 0, size: 1.12, frame: 'soft', middle: 'soft' } },
];
/** All dark enough on their ground for any reader. */
export const COLOURINGS: { name: string; set: Paint }[] = [
  { name: 'Ink', set: { second: undefined, ...INK } }, { name: 'Cobalt', set: { ink: '#1D3FD8', second: undefined, ground: '#FFFFFF' } }, { name: 'Forest', set: { ink: '#14532D', second: undefined, ground: '#F3FAF1' } },
  { name: 'Berry', set: { ink: '#9D174D', second: undefined, ground: '#FFF5F8' } }, { name: 'Espresso', set: { ink: '#3F2415', second: undefined, ground: '#FFF6E9' } }, { name: 'Night', set: { ink: '#111827', second: '#4338CA', ground: '#FFFFFF' } },
  { name: 'Aurora', set: { ink: '#4F2BD9', second: '#0E9F8E', ground: '#FFFFFF' } }, { name: 'Sunset', set: { ink: '#B4145A', second: '#EE6A1F', ground: '#FFF8F1' } }, { name: 'Ocean', set: { ink: '#0A2A66', second: '#0B86C9', ground: '#FFFFFF' } },
  { name: 'Grape', set: { ink: '#3B0F70', second: '#B5179E', ground: '#FFFFFF' } }, { name: 'Ember', set: { ink: '#7A0C2E', second: '#E4572E', ground: '#FFFFFF' } }, { name: 'Meadow', set: { ink: '#0F5132', second: '#5B9A0A', ground: '#FFFFFF' } },
];
