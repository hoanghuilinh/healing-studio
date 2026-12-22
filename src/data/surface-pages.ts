// Pages for one use of Frosted glass or Shimmer, at /tools/glass/<slug> and /tools/shimmer/<slug>.
// A page opens the tool with ?template=<slug>&look=<n>, which picks one of its looks.
import { PRESETS, type GlassSettings } from '@/tools/glass/glass';
import { kindById, type Kind, type ShimmerSettings } from '@/tools/shimmer/shimmer';

interface Copy {
  slug: string;
  /** What people call it: "glass card". */
  name: string;
  title: string;
  description: string;
  intro: string;
  uses: string;
  steps: string[];
  faq: { q: string; a: string }[];
}
export type GlassShape = 'card' | 'navbar' | 'form' | 'player';
export interface GlassPage extends Copy { shape: GlassShape; looks: { set: GlassSettings; dark: boolean; behind: string }[] }
export interface ShimmerPage extends Copy { kind: Kind; looks: { set: ShimmerSettings; dark: boolean }[] }

const glass = (id: string, patch: Partial<GlassSettings> = {}): GlassSettings => ({ ...PRESETS.find((p) => p.id === id)!.set, ...patch });
const shine = (kind: Kind, patch: Partial<ShimmerSettings> = {}): ShimmerSettings => ({ ...kindById(kind).set, ...patch });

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
    steps: ['Open the card in the tool, or start from one of the looks above.', 'Put a picture of your own behind it, the busiest one you have.', 'Check Text on it. If it may not read, one click sets the fill it needs.', 'Copy the CSS and put the class glass on your card, with its own padding.'],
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
      { q: 'Why is there no blur on my sticky header?', a: 'Often a parent has overflow hidden, a filter or an opacity below 1. The blur then only sees inside that parent. Take it off, or move the header out.' },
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

export const SHIMMER_PAGES: ShimmerPage[] = [
  {
    slug: 'skeleton-loading', name: 'skeleton', kind: 'skeleton', title: 'Skeleton loading in CSS',
    description: 'Free skeleton loading generator: grey shapes with a light passing over them, for light and dark mode. Copy the CSS or a Tailwind class. No JavaScript.',
    intro: 'Grey shapes in the place of what is loading, with a faint light passing over them. People see the page taking shape and wait more calmly than with a blank screen.',
    uses: 'Feeds, lists, cards, tables and profile pages.',
    looks: [
      { set: shine('skeleton'), dark: false }, { set: shine('skeleton'), dark: true },
      { set: shine('skeleton', { light: '#DDE4FF', strength: 70, lean: 0, ms: 1800 }), dark: false }, { set: shine('skeleton', { light: '#EDE3D6', width: 100, ms: 2000 }), dark: false },
    ],
    steps: ['Open the skeleton in the tool and set the two greys, one for light and one for dark mode.', 'Keep it faint: it should be less visible than what replaces it.', 'Copy the CSS and put the class skeleton on empty boxes, each the size of what will come.', 'Take them away when the content is there.'],
    faq: [
      { q: 'Skeleton or spinner?', a: 'A skeleton when you know the shape of what is coming, such as a list of cards. A spinner for short work with no shape, such as saving a form.' },
      { q: 'When should it appear?', a: 'Only when loading takes longer than about 300 ms. For anything faster the shapes flash by and make the page feel slower.' },
      { q: 'How do screen readers handle it?', a: 'Put role="status", aria-busy="true" and the label "Loading" on the area. The empty boxes themselves are not read out.' },
    ],
  },
  {
    slug: 'text-shimmer', name: 'text shimmer', kind: 'text', title: 'Text shimmer effect in CSS',
    description: 'Free CSS text shimmer: a light that runs through words such as Thinking while an answer is on its way. Readable in light and dark mode, no JavaScript.',
    intro: 'A light that runs through a line of text while something is being worked on. AI chat made it familiar: the word Thinking that seems to breathe.',
    uses: 'AI assistants, searches that take a while, status lines.',
    looks: [
      { set: shine('text'), dark: false }, { set: shine('text'), dark: true },
      { set: shine('text', { dark: '#89A8FF', width: 90, ms: 2200 }), dark: true }, { set: shine('text', { light: '#A3440B', strength: 100, lean: 0, ms: 1200, rest: 800 }), dark: false },
    ],
    steps: ['Open the text in the tool and choose its colour in both modes.', 'Check Words: the colour has to read without the light too.', 'Copy the CSS and put the class shimmer-text on the line.', 'Take the class off when the work is done.'],
    faq: [
      { q: 'How does it work?', a: 'The text is see-through and shows a moving gradient behind it, with background-clip: text. For people who turned motion off it becomes plain text in one colour.' },
      { q: 'Can I use it on a heading?', a: 'Better not. Moving text is hard to read past, and this one says that something is still going on.' },
    ],
  },
  {
    slug: 'button-shine', name: 'button shine', kind: 'button', title: 'Button shine effect in CSS',
    description: 'Free CSS button shine: one light that sweeps across your main button every few seconds, with text that stays readable. Copy CSS or a Tailwind class.',
    intro: 'One light that crosses a button and then leaves it alone for a few seconds. It draws the eye once in a while without shouting.',
    uses: 'The one main action on a landing page, an upgrade, a gift.',
    looks: [
      { set: shine('button'), dark: false }, { set: shine('button', { light: '#18181B', strength: 35 }), dark: false },
      { set: shine('button', { dark: '#6D28D9', strength: 18, width: 70 }), dark: true }, { set: shine('button', { dark: '#F4C95D', strength: 60, lean: 30 }), dark: true },
    ],
    steps: ['Open the button in the tool and give it your brand colour.', 'Keep the wait between passes at 3 seconds or more.', 'Check Words: the label has to read while the light is over it.', 'Copy the CSS and put the class shimmer-button on one button, not on all of them.'],
    faq: [
      { q: 'Does a shining button get more clicks?', a: 'It gets seen, which helps when the button was easy to miss. It does not fix a page that does not say why to click. Try it and measure.' },
      { q: 'Can it shine only under the pointer?', a: 'Yes. Move the animation line out of the class and into a :hover rule of its own. The colour then stays, and the light only comes when someone points at it.' },
    ],
  },
];

export const glassPageBySlug = (slug: string | null) => GLASS_PAGES.find((p) => p.slug === slug);
export const shimmerPageBySlug = (slug: string | null) => SHIMMER_PAGES.find((p) => p.slug === slug);
