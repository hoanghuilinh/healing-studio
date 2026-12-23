// What the makers on the pages about CSS gradients start with, and the ready gradients they offer.
import { SHADES, made, type Ready } from '../tools/css-gradient/ready';
import { DEFAULTS, type Settings } from '../tools/css-gradient/settings';
import { enough } from '../tools/css-gradient/gradient';
import type { Named } from '../tools/css-gradient/tailwind';

/** Colors that reach 3:1 on a white and on a dark page, as large words need. */
export const TEXT_LOOKS: Ready[] = [
  { name: 'Grape soda', set: made('#7E2AF7 #DA1191', { angle: 90 }) },
  { name: 'Papaya', set: made('#FD5B0B #FF508C', { angle: 90 }) },
  { name: 'Lagoon', set: made('#0D7DD4 #0BA884', { angle: 90 }) },
  { name: 'Signal', set: made('#2F5CFA #DF34C6 #CE850D', { angle: 90 }) },
];
export const BORDER_LOOKS: Ready[] = [
  { name: 'Signal', set: made('#2F5CFA #DF34C6 #FEA92F') },
  { name: 'Lagoon', set: made('#0D7DD4 #38E3B5') },
  { name: 'Ember', set: made('#F12848 #FCB52C') },
  { name: 'Silver', set: made('#D4D7DD #7C818B #E1E5EA', { blend: 'oklab' }) },
];
/** Where the words are, as the overlay page asks for it. The shade comes from that side. */
const shadeOf = (name: string) => enough(SHADES[0].list.find((r) => r.name === name)!.set, 4.5);
export const OVERLAY_LOOKS: Ready[] = [
  { name: 'At the bottom', set: shadeOf('From below') }, { name: 'At the top', set: shadeOf('From above') }, { name: 'On the left', set: shadeOf('From the left') }, { name: 'Anywhere', set: enough(made('#000000/50@0 #000000/50@100', { blend: 'oklab', angle: 180 }), 4.5) },
];
/** Colors that white words reach 4.5:1 on. */
export const BUTTON_LOOKS: Ready[] = [
  { name: 'Grape soda', set: made('#7920F1 #DA1191') },
  { name: 'Papaya', set: made('#CE4A0C #DC2A70') },
  { name: 'Lagoon', set: made('#0973C5 #048064') },
  { name: 'Midnight', set: made('#141030 #3F2D8D', { blend: 'oklab' }) },
];
export const MOTION_LOOKS: Ready[] = [
  { name: 'Dusk', set: made('#1D1B4E #83297E #EC6D3D') },
  { name: 'Northern', set: made('#15133E #004B83 #009874') },
  { name: 'Signal', set: made('#2F5CFA #DF34C6 #FEA92F') },
  { name: 'Shell', set: made('#FCEFE5 #FBDAE8 #D7DBFF', { blend: 'oklab' }) },
];
export const STEP_LOOK = made('#0D7DD4 #FEA92F', { angle: 90, blend: 'oklab' });

const named = (name: string, colours: string): { name: string; set: Named } => ({ name, set: { shape: 'linear', side: 'r', colours: colours.split(' '), mode: '', text: false } });
export const TAILWIND_LOOKS = [
  named('Violet to pink', 'violet-600 pink-500'), named('Blue to violet', 'blue-600 violet-600'), named('Cyan to blue', 'cyan-500 blue-600'), named('Emerald to teal', 'emerald-500 teal-600'),
  named('Rose to amber', 'rose-500 amber-400'), named('Indigo, fuchsia and orange', 'indigo-500 fuchsia-500 orange-400'), named('Slate', 'slate-900 slate-600'), named('Deep indigo', 'indigo-950 violet-800'),
  named('Lime to emerald', 'lime-300 emerald-500'), named('Soft amber to rose', 'amber-100 rose-200'), named('Soft sky to violet', 'sky-100 violet-200'), named('Sky, white and sky', 'sky-200 white sky-200'),
];

/** The CSS that the page about Tailwind starts with. */
export const CSS_TO_CONVERT = 'background: linear-gradient(90deg, #7c3aed 0%, #ec4899 50%, #f59e0b 100%);';

const start = (patch: Partial<Settings>): Settings => ({ ...DEFAULTS, ...patch });
export const STARTS: Record<string, Settings> = {
  'gradient-text': start({ use: 'text', main: TEXT_LOOKS[0].set, words: 'Make it glow' }),
  'gradient-border': start({ use: 'border', main: BORDER_LOOKS[0].set }),
  'image-overlay': start({ use: 'overlay', shade: OVERLAY_LOOKS[0].set, words: 'A quiet morning' }),
  'gradient-button': start({ use: 'background', main: BUTTON_LOOKS[0].set, words: 'Get started' }),
  'animated-gradient': start({ use: 'background', main: MOTION_LOOKS[0].set, words: 'It moves by itself' }),
  'color-steps': start({ use: 'background', main: STEP_LOOK, words: '' }),
};
