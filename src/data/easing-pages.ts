// Pages for one use of Easing, at /tools/easing/<slug>.
// A page opens the tool with ?template=<slug>&look=<n>, which picks one of its looks.
import { PRESETS, bez, spr, type Motion, type MotionSet } from '@/tools/easing/easing';
import type { PageCopy } from './page-copy';

/** Each look's motion is the set's "enter", the one the tool opens on. */
export interface EasingPage extends PageCopy { move: 'slide' | 'dialog'; looks: { set: MotionSet }[] }

const enter = (m: Motion, exit = bez('in', 160)): MotionSet => ({ ...PRESETS[0].set, enter: m, exit });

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
      { q: 'Why does a dialog not animate when it closes?', a: 'It goes to display: none at once. List display and overlay in the transition with allow-discrete, as in this CSS, and it waits for the animation. Chrome and Edge do. Safari and Firefox play the way in; on the way out some versions of Safari wait too, while others, and Firefox for now, still close it at once.' },
      { q: 'What do older browsers do?', a: 'They open and close the dialog straight away. Nothing breaks, so it needs no fallback.' },
    ],
  },
];

export const easingPageBySlug = (slug: string | null) => EASING_PAGES.find((p) => p.slug === slug);
