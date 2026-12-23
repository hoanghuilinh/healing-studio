// The ready colors on the pages under /tools/qr-code, for a card and for a code by itself.
import type { Card, Paint } from '../tools/qr-code/settings';

export interface CardLook extends Pick<Paint, 'ink' | 'second' | 'ground'> { paint: Card['paint'] }
export const CARD_LOOKS: { name: string; set: CardLook }[] = [
  { name: 'Paper', set: { ink: '#17141F', second: undefined, ground: '#FFFFFF', paint: 'paper' } },
  { name: 'Ink', set: { ink: '#17141F', second: undefined, ground: '#FFFFFF', paint: 'ink' } },
  { name: 'Cobalt', set: { ink: '#1D3FD8', second: undefined, ground: '#FFFFFF', paint: 'ink' } },
  { name: 'Forest', set: { ink: '#14532D', second: undefined, ground: '#F3FAF1', paint: 'ink' } },
  { name: 'Espresso', set: { ink: '#3F2415', second: undefined, ground: '#FFF6E9', paint: 'ink' } },
  { name: 'Aurora', set: { ink: '#4F2BD9', second: '#0E9F8E', ground: '#FFFFFF', paint: 'blend' } },
  { name: 'Sunset', set: { ink: '#B4145A', second: '#EE6A1F', ground: '#FFF8F1', paint: 'blend' } },
  { name: 'Grape', set: { ink: '#3B0F70', second: '#B5179E', ground: '#FFFFFF', paint: 'blend' } },
];
