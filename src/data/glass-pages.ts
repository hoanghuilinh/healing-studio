// Pages for one use of Frosted glass, at /tools/glass/<slug>.
// A page opens the tool with ?template=<slug>&look=<n>, which picks one of its looks.
import { PRESETS, type GlassSettings } from '@/tools/glass/glass';
import type { PageCopy } from './page-copy';

export type GlassShape = 'card' | 'navbar' | 'form' | 'player';
export interface GlassPage extends PageCopy { shape: GlassShape; looks: { set: GlassSettings; dark: boolean; behind: string }[] }

const glass = (id: string, patch: Partial<GlassSettings> = {}): GlassSettings => ({ ...PRESETS.find((p) => p.id === id)!.set, ...patch });

export const GLASS_PAGES: GlassPage[] = [
  {
    slug: 'glass-card', name: 'glass card', shape: 'card', title: 'Glass card in CSS',
    description: 'Free glassmorphism card generator. Set blur, fill and edge, check that the text reads on any picture, and copy the CSS or a Tailwind class.',
    intro: 'A panel you can half see through, with the picture behind it blurred. It keeps the mood of the picture and still gives the words a calm place to stand.',
    uses: 'A caption on a photo, a price on a banner, a summary over a map.',
    looks: [
      { set: glass('frosted'), dark: false, behind: 'mesh-gradient-sunset' }, { set: glass('milky'), dark: false, behind: 'flow-gradient-lagoon' },
      { set: glass('vivid'), dark: true, behind: 'aurora-gradient-orchid' }, { set: glass('frosted', { radius: 8, edge: 60 }), dark: true, behind: 'mesh-gradient-lagoon' },
    ],
    steps: ['Open the card in the tool, or start from one of the looks above.', 'Put a picture of your own behind it, the busiest one you have.', 'Check Text on it. If it may not read, one press sets the fill it needs.', 'Copy the CSS and put the class glass on your card, with its own padding.'],
    faq: [
      { q: 'Why does my glass card look grey?', a: 'There is nothing behind it. Glass takes all its colour from what it covers, so on a plain page use an ordinary card with a shadow.' },
      { q: 'How do I keep the text readable?', a: 'Raise the fill, not the blur. Blur softens detail but a bright photo stays bright. White glass with dark text needs a little over half to read on anything.' },
    ],
  },
  {
    slug: 'glass-navbar', name: 'glass navigation bar', shape: 'navbar', title: 'Glass navigation bar in CSS',
    description: 'Free CSS for a frosted glass navbar that stays on top while the page scrolls under it, readable over any content, for light and dark mode.',
    intro: 'A bar that stays at the top while the page passes under it. You keep a sense of where you are, and the links stay readable over text, photos and video.',
    uses: 'Sticky headers, tab bars on phones, toolbars over a canvas.',
    looks: [
      { set: glass('milky', { radius: 16 }), dark: false, behind: 'flow-gradient-lagoon' }, { set: glass('milky', { radius: 0, edge: 10 }), dark: false, behind: 'mesh-gradient-orchid' },
      { set: glass('milky', { radius: 40 }), dark: true, behind: 'mesh-gradient-sunset' }, { set: glass('frosted', { radius: 16 }), dark: true, behind: 'flow-gradient-orchid' },
    ],
    steps: ['Open the bar in the tool. It starts from Milky: much fill, much blur.', 'Try it over Black and white, the hardest thing that can scroll under it.', 'Copy the CSS, and add position: sticky and top: 0 to your header.', 'Set the corners to 0 for a bar from edge to edge, or keep them for one that floats.'],
    faq: [
      { q: 'Why is there no blur on my sticky header?', a: 'Often a parent has a filter, a mask, an opacity below 1 or glass of its own. The blur then only sees inside that parent. Take it off, or move the header out. If the bar does not stick at all, look for overflow: hidden on a parent.' },
      { q: 'Does it slow down scrolling?', a: 'One bar is fine on current phones. Keep the blur under about 32 px and do not put more glass inside the bar.' },
    ],
  },
  {
    slug: 'glass-login-form', name: 'glass login form', shape: 'form', title: 'Glass login form in CSS',
    description: 'Free CSS for a glassmorphism login form: a frosted panel over a gradient or photo, with solid fields that stay easy to read and to find.',
    intro: 'A sign-in panel over a full page picture. The panel is glass, the fields are not: people have to see at once where to type.',
    uses: 'Sign-in and sign-up pages, invitations, waiting lists.',
    looks: [
      { set: glass('vivid', { radius: 24 }), dark: false, behind: 'aurora-gradient-orchid' }, { set: glass('frosted', { radius: 12 }), dark: false, behind: 'flow-gradient-sunset' },
      { set: glass('frosted', { radius: 24 }), dark: true, behind: 'mesh-gradient-orchid' }, { set: glass('milky', { radius: 32 }), dark: true, behind: 'flow-gradient-lagoon' },
    ],
    steps: ['Open the panel in the tool and choose what is behind it.', 'Give the glass enough fill: labels and error messages are small text.', 'Copy the CSS and put the class glass on the form.', 'Give the fields a solid background and a border with a contrast of 3:1 or more.'],
    faq: [
      { q: 'Should the input fields be glass too?', a: 'No. Glass on glass turns muddy, and a field without a clear edge is easy to miss. Use a solid colour inside the panel.' },
      { q: 'What about error messages?', a: 'Red on glass changes with the picture. Put the message in the normal text colour, with an icon, and keep red for the border of the field.' },
    ],
  },
  {
    slug: 'dark-glass-panel', name: 'dark glass panel', shape: 'player', title: 'Dark glass panel in CSS',
    description: 'Free CSS for smoked, dark glassmorphism: a see-through dark panel with white text that reads over any picture. Copy CSS or a Tailwind class.',
    intro: 'Smoked glass with white text. It sits quietly on bright pictures and video, where white glass would glare.',
    uses: 'Media players, controls over video, camera and photo apps.',
    looks: [
      { set: glass('smoked'), dark: true, behind: 'mesh-gradient-sunset' }, { set: glass('smoked', { blur: 32, fill: 74 }), dark: true, behind: 'mesh-gradient-lagoon' },
      { set: glass('smoked', { dark: '#1B1033', edge: 40 }), dark: true, behind: 'aurora-gradient-orchid' }, { set: glass('smoked', { radius: 8, edge: 8 }), dark: true, behind: 'flow-gradient-sunset' },
    ],
    steps: ['Open the panel in the tool. It starts from Smoked.', 'Give the glass a hint of your own colour: a very dark blue or violet still reads.', 'Check both modes under Text on it.', 'Copy the CSS. The class is the same in light and in dark mode.'],
    faq: [
      { q: 'How much fill does dark glass need?', a: 'With white text, a little more than white glass with dark text: about 55 to 60% for black. The tool works it out for your colour.' },
      { q: 'Why does the edge look so faint?', a: 'On purpose. A bright line around dark glass reads as a border drawn on top, so the export uses half the strength there.' },
    ],
  },
];

export const glassPageBySlug = (slug: string | null) => GLASS_PAGES.find((p) => p.slug === slug);
