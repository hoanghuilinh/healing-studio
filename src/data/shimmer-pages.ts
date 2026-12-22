// Pages for one use of Shimmer, at /tools/shimmer/<slug>.
// A page opens the tool with ?template=<slug>&look=<n>, which picks one of its looks.
import { kindById, type Kind, type ShimmerSettings } from '@/tools/shimmer/shimmer';
import type { PageCopy } from './page-copy';

export interface ShimmerPage extends PageCopy { kind: Kind; looks: { set: ShimmerSettings; dark: boolean }[] }

const shine = (kind: Kind, patch: Partial<ShimmerSettings> = {}): ShimmerSettings => ({ ...kindById(kind).set, ...patch });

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
      { set: shine('button'), dark: false }, { set: shine('button', { light: '#18181B', dark: '#E4E4E7', strength: 35 }), dark: false },
      { set: shine('button', { dark: '#6D28D9', strength: 18, width: 70 }), dark: true }, { set: shine('button', { light: '#F4C95D', dark: '#F4C95D', strength: 60, lean: 30 }), dark: true },
    ],
    steps: ['Open the button in the tool and give it your brand colour.', 'Keep the wait between passes at 3 seconds or more.', 'Check Words: the label has to read while the light is over it.', 'Copy the CSS and put the class shimmer-button on one button, not on all of them.'],
    faq: [
      { q: 'Does a shining button get more clicks?', a: 'It gets seen, which helps when the button was easy to miss. It does not fix a page that does not say why to click. Try it and measure.' },
      { q: 'Can it shine only under the pointer?', a: 'Yes. Move the animation line out of the class and into a :hover rule of its own. The colour then stays, and the light only comes when someone points at it.' },
    ],
  },
];

export const shimmerPageBySlug = (slug: string | null) => SHIMMER_PAGES.find((p) => p.slug === slug);
