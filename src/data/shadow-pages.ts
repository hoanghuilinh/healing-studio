// Pages for one use of Shadows, at /tools/shadow/<slug>.
// A page opens the tool with ?template=<slug>&look=<n>, which picks one of its looks.
import { PRESETS, type ShadowSettings } from '@/tools/shadow/shadow';
import type { PageCopy } from './page-copy';

/** `level` is the shadow of the set that the page is about; `colour`, that of the surface when it is not plain. */
export interface ShadowPage extends PageCopy { level: number; className: string; looks: { set: ShadowSettings; dark: boolean; colour?: string }[] }

const shadow = (id: string, patch: Partial<ShadowSettings> = {}): ShadowSettings => ({ ...PRESETS.find((p) => p.id === id)!.set, ...patch });

export const SHADOW_PAGES: ShadowPage[] = [
  {
    slug: 'card-shadow', name: 'card shadow', level: 1, className: 'card', title: 'Card shadow in CSS',
    description: 'Free CSS box-shadow for cards: a few thin layers that look like real light, with a hairline edge and a dark mode version. Copy the CSS or a Tailwind 4 theme.',
    intro: 'A card needs just enough shadow to lift off the page. Two or three thin layers do that better than one thick one, and a hairline keeps the edge sharp on any screen.',
    uses: 'Product cards, dashboards, lists of articles, settings.',
    looks: [{ set: shadow('soft'), dark: false }, { set: shadow('crisp'), dark: false }, { set: shadow('airy'), dark: false }, { set: shadow('soft'), dark: true }],
    steps: ['Open the shadow in the tool, or start from one of the looks above.', 'Set how far it falls, how soft and how strong it is. All five heights follow.', 'Look at it on light and on dark, on a card, a menu and a dialog.', 'Copy the CSS and use the small one on cards at rest, the next one up on hover.'],
    faq: [
      { q: 'Why several shadows instead of one?', a: 'A real shadow is dark and sharp where things touch and fades as it spreads. One box-shadow can only do one of the two; two or three layers do both.' },
      { q: 'Border or shadow?', a: 'On a grey page a white card can do with either. This one has a hairline built in as its first layer, so do not add a border on top.' },
    ],
  },
  {
    slug: 'soft-shadow', name: 'soft shadow', level: 3, className: 'floating', title: 'Soft box shadow in CSS',
    description: 'Free soft box-shadow generator: wide, faint layers for menus, popovers and floating panels, with no grey smudge at the sides. CSS and Tailwind 4.',
    intro: 'A wide, faint shadow, as from a window on a cloudy day. It makes a panel float without drawing a dark frame around it.',
    uses: 'Menus, popovers, floating toolbars, pictures on a landing page.',
    looks: [{ set: shadow('airy'), dark: false }, { set: shadow('soft', { softness: 4 }), dark: false }, { set: shadow('airy', { tint: '#7A4B2A', strength: 0.14 }), dark: false }, { set: shadow('side', { softness: 3 }), dark: false }],
    steps: ['Open the shadow in the tool. It starts from Airy: four layers, much blur.', 'Raise Softness for a cloudier light and lower Strength until you barely see it.', 'Give it a dark tone of your page colour instead of black.', 'Copy the CSS, or the Tailwind theme with shadow-xs to shadow-xl.'],
    faq: [
      { q: 'Why does my soft shadow look dirty?', a: 'Pure black at a high opacity does that, most of all on a coloured page. Take a very dark tone of the page colour and stay under about 15%.' },
      { q: 'Are large shadows slow?', a: 'Not when they stand still. Avoid animating the blur itself: fade between two shadows, or fade a second layer in.' },
    ],
  },
  {
    slug: 'colored-shadow', name: 'colored shadow', level: 4, className: 'glow', title: 'Colored box shadow in CSS',
    description: 'Free CSS for a colored box shadow: a glow in the color of the button or card above it, built from thin layers, with a quiet version for dark mode.',
    intro: 'A shadow in the colour of the thing above it, as if light came through. It gives one button or picture a warm glow that a grey shadow cannot.',
    uses: 'The main button, a plan to stand out, album covers.',
    looks: [
      { set: shadow('colour'), dark: false, colour: '#3A5BFF' }, { set: shadow('colour', { tint: '#C2255C' }), dark: false, colour: '#C2255C' },
      { set: shadow('colour', { tint: '#0F6B5C', strength: 0.4 }), dark: false, colour: '#0F6B5C' }, { set: shadow('colour', { tint: '#7C3AED', softness: 4 }), dark: false, colour: '#7C3AED' },
    ],
    steps: ['Open the shadow in the tool and set Shadow to the colour of your button.', 'Keep Strength between 20 and 40%. More looks like a stain.', 'Use it on one thing per screen and a neutral shadow on the rest.', 'Copy the CSS.'],
    faq: [
      { q: 'What happens in dark mode?', a: 'The export turns the shadow black there. A coloured glow on a dark page reads as a lamp, which is a stronger effect than most buttons need.' },
      { q: 'How do I match a picture?', a: 'Take a colour from its lower half with the Image palette tool and use that for the shadow.' },
    ],
  },
  {
    slug: 'dark-mode-shadow', name: 'dark mode shadow', level: 3, className: 'raised', title: 'Dark mode box shadow in CSS',
    description: 'Free CSS box-shadow that works in dark mode: stronger black layers and a light hairline edge, switching by itself with the system setting.',
    intro: 'A shadow made for white pages vanishes on a dark one. This has its own version for the dark: stronger layers, and a thin light edge that does most of the work.',
    uses: 'Menus, dialogs and raised panels in apps with a dark theme.',
    looks: [{ set: shadow('soft'), dark: true }, { set: shadow('deep', { edge: true }), dark: true }, { set: shadow('crisp'), dark: true }, { set: shadow('side'), dark: true }],
    steps: ['Open the shadow in the tool and look at the dark half.', 'Leave Hairline edge on: on dark it becomes a thin light line.', 'Make raised surfaces a little lighter than the page.', 'Copy the CSS. It changes by itself with the prefers-color-scheme setting.'],
    faq: [
      { q: 'Why can nobody see my shadow in dark mode?', a: 'The page is already nearly black, so there is little left to darken. Show height with a lighter surface and an edge, and let the shadow only help.' },
      { q: 'What if my site has a theme button?', a: 'The rule here follows the system. For a class on the page, put the values of the dark block under your own selector, such as .dark.' },
    ],
  },
];

export const shadowPageBySlug = (slug: string | null) => SHADOW_PAGES.find((p) => p.slug === slug);
