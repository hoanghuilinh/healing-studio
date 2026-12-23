// Gradients to start from. Colours were chosen in OKLCH: one step of lightness, a strong but even chroma.
import { shown, type Gradient } from './gradient';

/** "#000000/80@20" is black, 80% solid, at 20%. Without a place the colours stand evenly. */
export function made(colours: string, patch: Partial<Gradient> = {}): Gradient {
  const all = colours.split(' ');
  return {
    shape: 'linear', angle: 135, x: 50, y: 50, circle: false, blend: 'oklch', soft: false, ...patch,
    stops: all.map((c, i) => {
      const [, hex, alpha, at] = /^(#\w{6})(?:\/([\d.]+))?(?:@([\d.]+))?$/.exec(c)!;
      return { hex, alpha: Number(alpha ?? 100), at: Number(at ?? Math.round((i * 1000) / (all.length - 1)) / 10) };
    }),
  };
}

export interface Ready { name: string; set: Gradient }
const even = { blend: 'oklab' } as const, round = { shape: 'radial', blend: 'oklab' } as const, sweep = { shape: 'conic', blend: 'oklab' } as const;

export const READY: { title: string; list: Ready[] }[] = [
  { title: 'Vivid', list: [
    { name: 'Grape soda', set: made('#7920F1 #DA1191') },
    { name: 'Ember', set: made('#F12848 #FCB52C') },
    { name: 'Lagoon', set: made('#0D7DD4 #38E3B5') },
    { name: 'Signal', set: made('#2F5CFA #DF34C6 #FEA92F') },
    { name: 'Lime fizz', set: made('#00AF61 #DEEF3B') },
    { name: 'Berry', set: made('#A20F9D #FF5160') },
    { name: 'High noon', set: made('#12B2F4 #5BF9F9') },
    { name: 'Papaya', set: made('#FD5B0B #FF508C') },
  ] },
  { title: 'Soft, for dark words', list: [
    { name: 'Morning', set: made('#FCF1D4 #FFC0BA') },
    { name: 'Cotton', set: made('#FCD3F1 #C1E2FF') },
    { name: 'Sage', set: made('#E6F4D9 #A5DED6') },
    { name: 'Lilac', set: made('#F6E9F9 #CBBCFC', even) },
    { name: 'Apricot', set: made('#FBF5DF #FFCFA6 #FFBDBB', even) },
    { name: 'Glacier', set: made('#F0FBFE #AEE1F6', even) },
    { name: 'Pistachio', set: made('#F7F9D2 #BEEAA7') },
    { name: 'Shell', set: made('#FCEFE5 #FBDAE8 #D7DBFF', even) },
  ] },
  { title: 'Deep, for white words', list: [
    { name: 'Midnight', set: made('#141030 #3F2D8D', even) },
    { name: 'Aubergine', set: made('#2A0C2C #841C58') },
    { name: 'Pine', set: made('#00271C #1A6444') },
    { name: 'Deep sea', set: made('#001F37 #00657B') },
    { name: 'Garnet', set: made('#3D0813 #9E141E') },
    { name: 'Coal', set: made('#131317 #3C3C45', even) },
    { name: 'Northern', set: made('#15133E #004B83 #009874') },
    { name: 'Dusk', set: made('#1D1B4E #83297E #EC6D3D') },
  ] },
  { title: 'Round', list: [
    { name: 'Spotlight', set: made('#634CD4 #121029', { ...round, y: 0 }) },
    { name: 'Sunrise', set: made('#FFD667 #FF643D #811968', { ...round, y: 100, blend: 'oklch' }) },
    { name: 'Halo', set: made('#FEFCF4 #E0CBFF', round) },
    { name: 'Lamp', set: made('#FDE89A #F9F5E6', { ...round, x: 25, y: 20 }) },
    { name: 'Colour wheel', set: made('#FF715D #D6BF1F #2FCF8D #24ABE8 #9C5EEF #FF715D', { ...sweep, angle: 0, blend: 'oklch' }) },
    { name: 'Steel', set: made('#E1E5EA #8D939C #ECEFF3 #81868F #E1E5EA', { ...sweep, angle: 45 }) },
    { name: 'Gold', set: made('#F3DE90 #BD8630 #FCF0B2 #B47825 #F3DE90', { ...sweep, angle: 30 }) },
    { name: 'Radar', set: made('#003928 #00CE88', { ...sweep, angle: 0, blend: 'oklch' }) },
  ] },
];

const shade = { blend: 'oklab', soft: true } as const;
/** To lay over a photo, so that words on it read. */
export const SHADES: { title: string; list: Ready[] }[] = [
  { title: 'Under words', list: [
    { name: 'From below', set: made('#000000/80@0 #000000/0@70', { ...shade, angle: 0 }) },
    { name: 'From above', set: made('#000000/80@0 #000000/0@70', { ...shade, angle: 180 }) },
    { name: 'From the left', set: made('#000000/80@0 #000000/0@75', { ...shade, angle: 90 }) },
    { name: 'Above and below', set: made('#000000/60@0 #000000/0@30 #000000/0@50 #000000/80@100', { ...shade, angle: 180 }) },
    { name: 'From a corner', set: made('#000000/85@0 #000000/0@65', { ...shade, angle: 45 }) },
    { name: 'All over', set: made('#000000/55@0 #000000/75@100', { ...shade, angle: 180, soft: false }) },
  ] },
  { title: 'A mood', list: [
    { name: 'Night', set: made('#0B1030/90@0 #1C2C6B/35@100', { ...shade, angle: 0 }) },
    { name: 'Late sun', set: made('#4A0E2C/85@0 #FF7A3D/30@100', { ...shade, angle: 0, soft: false }) },
    { name: 'Grape', set: made('#4B1BB5/85@0 #F45FB0/45@100', { ...shade, angle: 45, soft: false }) },
    { name: 'Forest', set: made('#00271C/88@0 #2FA36B/25@100', { ...shade, angle: 0 }) },
    { name: 'Reef', set: made('#00304A/88@0 #1FB6C9/25@100', { ...shade, angle: 0 }) },
    { name: 'Edges', set: made('#000000/0@35 #000000/70@100', { ...shade, shape: 'radial' }) },
  ] },
];

/** Where a screen shows each hue at its strongest: hue, lightness. Darker than that, orange is brown and yellow is olive. */
const STRONGEST = [[-32, 0.7], [29, 0.63], [110, 0.95], [142, 0.86], [195, 0.9], [264, 0.47], [328, 0.7], [389, 0.63]];
function lightOf(hue: number): number {
  const h = ((hue % 360) + 360) % 360, i = STRONGEST.findIndex(([at]) => at > h), [a, l] = STRONGEST[i - 1], [b, m] = STRONGEST[i];
  return l + ((m - l) * (h - a)) / (b - a);
}
/** Two or three colours that go together, in the shape and direction somebody already chose. `rnd` gives 0 to 1. */
export function surprise(g: Gradient, rnd: () => number = Math.random): Gradient {
  const start = rnd() * 360, way = rnd() < 0.5 ? -1 : 1, places = rnd() < 0.4 ? [0, 50, 100] : [0, 100];
  const turn = 40 + rnd() * (places.length > 2 ? 100 : 60), strong = 0.15 + rnd() * 0.09;
  const colour = (at: number) => {
    const h = start + (way * turn * at) / 100, a = (h * Math.PI) / 180, l = Math.min(0.9, Math.max(0.5, lightOf(h) + (rnd() - 0.5) * 0.1));
    return { hex: shown(l, strong * Math.cos(a), strong * Math.sin(a)), alpha: 100, at };
  };
  return { ...g, blend: 'oklch', soft: false, stops: places.map(colour) };
}
