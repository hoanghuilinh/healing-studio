// Pages for one use of Frosted glass, Shimmer, Shadows, Easing, Colour scales or UI sounds, at /tools/<tool>/<slug>.
// A page opens the tool with ?template=<slug>&look=<n>, which picks one of its looks.
import { PRESETS as MOTIONS, bez, spr, type Motion, type MotionSet } from '@/tools/easing/easing';
import { PRESETS, type GlassSettings } from '@/tools/glass/glass';
import { DEFAULTS as SCALE, type Settings } from '@/tools/color-scale/settings';
import { DEFAULTS as SOUND, type CharacterId, type SoundId, type SoundSettings } from '@/tools/ui-sounds/sounds';
import { PRESETS as SHADOWS, type ShadowSettings } from '@/tools/shadow/shadow';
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
/** `level` is the shadow of the set that the page is about; `colour`, that of the surface when it is not plain. */
export interface ShadowPage extends Copy { level: number; className: string; looks: { set: ShadowSettings; dark: boolean; colour?: string }[] }
/** Each look's motion is the set's "enter", the one the tool opens on. */
export interface EasingPage extends Copy { move: 'slide' | 'dialog'; looks: { set: MotionSet }[] }

export interface ScalePage extends Copy { hue: string; looks: { set: Settings }[] }
/** The tool opens with all its sounds, on this one. */
export interface SoundPage extends Copy { sound: SoundId; looks: { set: SoundSettings }[] }

const glass = (id: string, patch: Partial<GlassSettings> = {}): GlassSettings => ({ ...PRESETS.find((p) => p.id === id)!.set, ...patch });
const shine = (kind: Kind, patch: Partial<ShimmerSettings> = {}): ShimmerSettings => ({ ...kindById(kind).set, ...patch });

const shadow = (id: string, patch: Partial<ShadowSettings> = {}): ShadowSettings => ({ ...SHADOWS.find((p) => p.id === id)!.set, ...patch });
const enter = (m: Motion, exit = bez('in', 160)): MotionSet => ({ ...MOTIONS[0].set, enter: m, exit });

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

export const EASING_PAGES: EasingPage[] = [
  {
    slug: 'spring-animation', name: 'spring animation', move: 'slide', title: 'Spring animation in CSS',
    description: 'Free CSS spring generator: a real spring turned into a linear() easing, with no JavaScript. Copy it for CSS, Tailwind 4, Motion or SwiftUI.',
    intro: 'A real spring, worked out ahead of time and written as a CSS linear() easing. It passes the end a little and settles, with no library and no script.',
    uses: 'Switches, menus, cards that snap into place, anything you can grab.',
    looks: [{ set: enter(spr(0.25, 380)) }, { set: enter(spr(0.5, 460)) }, { set: enter(spr(0, 400)) }, { set: enter(spr(0.65, 600)) }],
    steps: ['Open the spring in the tool, or start from one of the looks above.', 'Set Duration, how long it feels, and Bounce, how far it overshoots.', 'Watch it on a menu, a switch and a toast, at full speed and slowly.', 'Copy it as CSS, as a Motion transition or as a SwiftUI animation.'],
    faq: [
      { q: 'Which browsers know linear()?', a: 'Chrome and Edge from 113, Firefox from 112 and Safari from 17.2. For older ones give the variable a cubic-bezier, and the spring only inside @supports (transition-timing-function: linear(0, 1)).' },
      { q: 'What is the difference from a spring in JavaScript?', a: 'A script can start a new spring at the speed the old one had, which matters when people grab and throw things. For opening and closing you will not see a difference.' },
    ],
  },
  {
    slug: 'ease-out', name: 'ease-out curve', move: 'slide', title: 'Ease-out cubic-bezier in CSS',
    description: 'Free ease-out cubic-bezier values, stronger than the ones built into CSS, with a live preview and a duration to go with each. Copy CSS or a Tailwind theme.',
    intro: 'Fast at the start, slow at the end. It answers a click at once and then lands gently, which makes it the first choice for anything that appears.',
    uses: 'Menus, tooltips, toasts, dialogs and pages sliding in.',
    looks: [{ set: enter(bez('out', 260)) }, { set: enter(bez('out-strong', 480)) }, { set: enter(bez('out-strong', 180)) }, { set: enter(bez('out', 600)) }],
    steps: ['Open the curve in the tool and pull its two handles.', 'Keep small things at 150 to 250 ms, large ones at 300 to 500 ms.', 'Use a faster ease-in for the same thing as it leaves.', 'Copy the CSS and use the variables instead of writing numbers again.'],
    faq: [
      { q: 'Why not the ease-out of CSS itself?', a: 'You can. It is quite mild, so at 200 ms it is hard to tell from linear. A stronger curve feels quicker at the same length.' },
      { q: 'When is ease-in-out better?', a: 'For things that are on screen already and move somewhere else, such as the marker under a tab. They start and stop like something with weight.' },
    ],
  },
  {
    slug: 'overshoot', name: 'overshoot easing', move: 'slide', title: 'Overshoot easing in CSS',
    description: 'Free overshoot (back-out) cubic-bezier for CSS: goes a little past the end and comes back. Works in every browser. Adjust it live and copy the CSS.',
    intro: 'It goes a little past the end and comes back, once. One cubic-bezier with a value above 1 does it, in every browser.',
    uses: 'Badges, likes, small icons and things that pop up.',
    looks: [{ set: enter(bez('over', 320)) }, { set: enter({ ...bez('over', 420), curve: [0.3, 1.6, 0.5, 1] }) }, { set: enter({ ...bez('over', 260), curve: [0.34, 1.25, 0.64, 1] }) }, { set: enter({ ...bez('over', 500), curve: [0.5, -0.4, 0.4, 1.4] }) }],
    steps: ['Open the curve in the tool.', 'Raise the progress of the first handle to go further past the end.', 'Keep it for small things: a whole page that overshoots feels loose.', 'Copy the CSS.'],
    faq: [
      { q: 'Overshoot or spring?', a: 'Overshoot passes the end once and works everywhere. A spring can swing several times and needs linear(), which browsers have known since 2023.' },
      { q: 'Why does my width animation look broken with it?', a: 'Going past the end makes the box larger than its place, so the text around it jumps. Animate transform instead, which moves nothing else.' },
    ],
  },
  {
    slug: 'modal-animation', name: 'modal animation', move: 'dialog', title: 'Modal animation in CSS',
    description: 'Free CSS to open and close a dialog with an animation: scale and fade, a faster way out, @starting-style, and a rule for people who prefer less motion.',
    intro: 'A dialog that grows in from 95% while it fades, and leaves faster than it came. With @starting-style the dialog element does it without a line of JavaScript.',
    uses: 'Dialogs, confirmations, command menus.',
    looks: [{ set: enter(bez('out', 260)) }, { set: enter(spr(0.25, 380)) }, { set: enter(bez('out-strong', 480), bez('in', 260)) }, { set: enter(bez('out-strong', 180), bez('in', 110)) }],
    steps: ['Open the motion in the tool and watch the sample menu and toast.', 'Set Enter, then Exit: about two thirds as long.', 'Copy the CSS here for a dialog element, or take the variables from the tool.', 'Open it with showModal(), and close it with close() or a form with method="dialog".'],
    faq: [
      { q: 'Why does a dialog not animate when it closes?', a: 'It goes to display: none at once. List display and overlay in the transition with allow-discrete, as in this CSS, and it waits for the animation.' },
      { q: 'What do older browsers do?', a: 'They open and close the dialog straight away. Nothing breaks, so it needs no fallback.' },
    ],
  },
];

const scale = (name: string, ...hexes: string[]) => hexes.map((hex) => ({ set: { ...SCALE, colours: [{ hex, name }], grey: false } }));
const scaleSteps = (hue: string) => [
  `Open the ${hue} in the tool and type your own hex code in place of it.`,
  'Leave Keep my colour on to have your exact colour in the scale, at the step nearest to it.',
  'Check each step as text on white and on black.',
  'Download CSS, a Tailwind 4 theme or design tokens. Turn on Export roles for names such as page, ink and primary.',
];

export const SCALE_PAGES: ScalePage[] = [
  {
    slug: 'blue-color-palette', name: 'blue palette', hue: 'blue', title: 'Blue color palette, 50 to 950', looks: scale('blue', '#2563EB', '#0EA5E9', '#1E3A8A', '#3B5BDB'),
    description: 'A blue color palette in eleven steps, 50 to 950, each with its contrast on white. Start from your own blue and copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven blues from almost white to almost black, all of one hue. Blue is the safe choice for links and main buttons, because people already read it as something to press.',
    uses: 'Links, main buttons, focus rings, information messages.', steps: scaleSteps('blue'),
    faq: [
      { q: 'Which blue is right for links?', a: 'Step 600, which is made for 4.5:1 on white, the ratio WCAG AA asks for in normal text. If your own colour took that step and is a little lighter, the tool shows its ratio: use 700 then.' },
      { q: 'Why do my light blues turn purple?', a: 'Mixing blue with white in RGB shifts the hue. These steps keep one hue in OKLCH, so the light ones stay blue.' },
    ],
  },
  {
    slug: 'green-color-palette', name: 'green palette', hue: 'green', title: 'Green color palette, 50 to 950', looks: scale('green', '#16A34A', '#0F766E', '#65A30D', '#34D399'),
    description: 'A green color palette in eleven steps, 50 to 950, with the contrast of each on white. Use your own green, then copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven greens of one hue. Bright greens look strong but are light, so white text on them is often too faint. The scale shows where it starts to read.',
    uses: 'Success messages, money, health and nature brands.', steps: scaleSteps('green'),
    faq: [
      { q: 'Can I put white text on a green button?', a: 'On step 700 or darker, always. On step 600 nearly always: check that the tool shows at least 4.5:1 there. On a brighter green use a very dark green for the text instead.' },
      { q: 'Is green enough to say that something worked?', a: 'No. Many people cannot tell it from red. Add a word or an icon to the colour.' },
    ],
  },
  {
    slug: 'purple-color-palette', name: 'purple palette', hue: 'purple', title: 'Purple color palette, 50 to 950', looks: scale('purple', '#7C3AED', '#A855F7', '#581C87', '#8B7CF6'),
    description: 'A purple color palette in eleven steps, 50 to 950, each made to meet a contrast ratio. Try your own purple and copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven purples of one hue, from a pale lilac to a deep night violet. Purple is dark by nature, so it carries white text well before green or orange do.',
    uses: 'Creative and AI products, music, anything that should not look like a bank.', steps: scaleSteps('purple'),
    faq: [
      { q: 'What goes well with purple?', a: 'A grey with a hint of the same purple, and one warm colour used sparingly. The tool makes the grey for you.' },
      { q: 'Does purple work in dark mode?', a: 'Take the lighter steps for text and links there, 300 or 400, and keep 600 for buttons with white text.' },
    ],
  },
  {
    slug: 'orange-color-palette', name: 'orange palette', hue: 'orange', title: 'Orange color palette, 50 to 950', looks: scale('orange', '#EA580C', '#F59E0B', '#9A3412', '#FB923C'),
    description: 'An orange color palette in eleven steps, 50 to 950, with the contrast of each on white, so text stays readable. Copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven oranges of one hue. The orange people think of is light, and it turns brown as it darkens, so it needs more care with text than any cool colour.',
    uses: 'Food, sport, sales, warnings and small accents.', steps: scaleSteps('orange'),
    faq: [
      { q: 'Why does my dark orange look brown?', a: 'Because brown is dark orange. For text that is fine. To keep the feeling of orange, use a bright step as a surface with dark text on it.' },
      { q: 'White or black text on orange?', a: 'On the bright middle steps, black reads far better. White needs step 600 or darker, at 4.5:1 or more.' },
    ],
  },
  {
    slug: 'gray-color-palette', name: 'gray palette', hue: 'gray', title: 'Gray color palette, 50 to 950', looks: scale('gray', '#6B7280', '#78716C', '#64748B', '#737373'),
    description: 'A gray color palette in eleven steps, 50 to 950: cool, warm or neutral, each with its contrast on white. Copy CSS variables or a Tailwind 4 theme.',
    intro: 'Eleven greys, cool, warm or without any tint. They make up most of an interface: pages, cards, lines and nearly all of the text.',
    uses: 'Backgrounds, borders, body text, disabled controls.', steps: scaleSteps('gray'),
    faq: [
      { q: 'Cool or warm gray?', a: 'Lean the way your main colour leans: cool with blue and purple, warm with orange and red. A hint is enough.' },
      { q: 'What is the lightest gray for text?', a: 'Step 600 on white, as long as it shows 4.5:1 or more. Placeholders need that too, which is where many forms go wrong.' },
    ],
  },
];

const sound = (length = 1, ...characters: CharacterId[]) => characters.map((character) => ({ set: { ...SOUND, character, length } }));
const soundSteps = [
  'Press Play. Browsers stay silent until you do.',
  'Open it in the tool and set what it is made of, how high and how long it is.',
  'Hear it with the ten other sounds of the set, so that they belong together.',
  'Download the WAV for an app or a video, or copy the script for a website.',
];

export const SOUND_PAGES: SoundPage[] = [
  {
    slug: 'button-click-sound', name: 'button click sound', sound: 'tap', title: 'Button click sound', looks: sound(1, 'wood', 'soft', 'glass', 'arcade'),
    description: 'Free button click sound in five characters. Play it, download a WAV or copy a small script that makes it in the browser. No credit needed, no sign-up.',
    intro: 'A very short tap, under a tenth of a second. It confirms the press and is gone before anyone thinks about it.',
    uses: 'Games, kiosks, timers, calculators and toys.', steps: soundSteps,
    faq: [
      { q: 'Should every button make a sound?', a: 'On most websites none should. It fits where sound is part of the thing, such as a game, or where the finger covers the button, as on a kiosk.' },
      { q: 'Why does my click sound come late?', a: 'Loading a file on the first press takes time. The script makes the sound on the spot. With a file, load it before the first press.' },
    ],
  },
  {
    slug: 'success-sound', name: 'success sound', sound: 'success', title: 'Success sound effect', looks: sound(1, 'soft', 'glass', 'warm', 'arcade'),
    description: 'Free success sound effect: three rising notes in five characters. Play it, download a WAV or copy a small script for your site or app. No credit needed.',
    intro: 'Three notes going up, a major chord one note at a time. It says that the job is done, in well under a second.',
    uses: 'Payments, finished uploads, completed lessons and goals.', steps: soundSteps,
    faq: [
      { q: 'Why does it sound happy?', a: 'The notes rise and form a major chord, which many listeners hear as bright and complete. The error sound of the same set goes down instead.' },
      { q: 'How often should it play?', a: 'For things that matter to the person, a few times a day at most. For small steps use the tap or nothing.' },
    ],
  },
  {
    slug: 'error-sound', name: 'error sound', sound: 'error', title: 'Error sound effect', looks: sound(1, 'soft', 'wood', 'warm', 'arcade'),
    description: 'Free error sound effect: two low, falling notes that say no without startling anyone. Play it, download a WAV or copy a small script. No credit needed.',
    intro: 'Two low notes going down. It says that something did not work, without the harsh buzz that makes people feel told off.',
    uses: 'Failed payments, wrong codes, scanners and quiz answers.', steps: soundSteps,
    faq: [
      { q: 'Can the sound replace the message?', a: 'No. Many people have the sound off or cannot hear it. Say on screen what went wrong and how to fix it, and let the sound only call attention to it.' },
      { q: 'Should an error be louder than the rest?', a: 'No. Errors come when people are already annoyed, and sometimes several in a row. This one is about as loud as the success sound. Volume in the tool changes the whole set together.' },
    ],
  },
  {
    slug: 'notification-sound', name: 'notification sound', sound: 'notify', title: 'Notification sound', looks: sound(1, 'glass', 'soft', 'warm', 'wood'),
    description: 'Free notification sound: two clear notes that carry across a room. Pick from five characters, download a WAV or copy a small script. No credit needed.',
    intro: 'Two high notes, the second one ringing on. It is made to be noticed from another window, so it is the longest sound of the set.',
    uses: 'Messages, reminders, timers and calls for help.', steps: soundSteps,
    faq: [
      { q: 'Can a website play it in the background?', a: 'Only after the person has clicked something on the page since it opened. Until then browsers block sound.' },
      { q: 'How do I use it in a phone app?', a: 'Take the WAV and add it to the app as its notification sound. Check the format the system asks for, as some want it converted.' },
    ],
  },
];

export const scalePageBySlug = (slug: string | null) => SCALE_PAGES.find((p) => p.slug === slug);
export const soundPageBySlug = (slug: string | null) => SOUND_PAGES.find((p) => p.slug === slug);
export const shadowPageBySlug = (slug: string | null) => SHADOW_PAGES.find((p) => p.slug === slug);
export const easingPageBySlug = (slug: string | null) => EASING_PAGES.find((p) => p.slug === slug);
export const glassPageBySlug = (slug: string | null) => GLASS_PAGES.find((p) => p.slug === slug);
export const shimmerPageBySlug = (slug: string | null) => SHIMMER_PAGES.find((p) => p.slug === slug);
