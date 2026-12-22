// Pages for single loaders, at /tools/loader/<slug>. A page opens the tool with
// ?template=<slug>&look=<n>, which picks the loader and one of its looks.
import { DEFAULTS, countOf, type LoaderId, type Look } from '@/tools/loader/loaders';

export interface LoaderPage {
  slug: string;
  id: LoaderId;
  title: string;
  description: string;
  intro: string;
  uses: string;
  /** Each with the background it is shown on. The first is the large one. */
  looks: { look: Look; ground: string }[];
  tip: { q: string; a: string };
}

type LookData = [colour: string, ground: string, weight: number, ms: number, count?: number];
type Copy = [intro: string, uses: string, question: string, answer: string];
const page = (slug: string, id: LoaderId, name: string, looks: LookData[], [intro, uses, q, a]: Copy): LoaderPage => ({
  slug, id, intro, uses, tip: { q, a }, title: `${name} generator`,
  description: `Free ${name.toLowerCase()} in your own color, size and speed. Copy the HTML and CSS, or download an animated SVG, a React component or a GIF. No JavaScript, no sign-up.`,
  looks: looks.map(([colour, ground, weight, ms, count]) => {
    const look: Look = { ...DEFAULTS, id, colour, weight, ms, count: count ?? DEFAULTS.count };
    return { ground, look: { ...look, count: countOf(look) } };
  }),
});

export const LOADER_PAGES: LoaderPage[] = [
  page('ring-spinner', 'ring', 'Ring spinner', [['#3A5BFF', '#EEF1FF', 0.4, 1000], ['#F4C95D', '#23213A', 0.15, 800], ['#0F6B5C', '#D9F2EA', 0.9, 1200], ['#FFFFFF', '#18181B', 0.3, 1000]], [
    'A bright arc running around a faint ring. The most familiar loader there is, so people read it at a glance.',
    'Buttons, form fields, small panels and anywhere a loader has to fit in 16 pixels.',
    'How do I put it in a button?', 'Set it to 16 or 18 px beside the label and leave the colour alone: the HTML version takes the text colour of the button. Keep the width of the button fixed, so nothing jumps.']),
  page('circular-progress-spinner', 'stretch', 'Circular progress spinner', [['#C2255C', '#FFF0F6', 0.4, 1400], ['#74C0C4', '#0B3C49', 0.2, 1600], ['#F08C00', '#FFF9DB', 0.8, 1400], ['#9775FA', '#F3F0FF', 0.4, 1200]], [
    'One arc that grows, catches up with itself and turns as it goes. Livelier than a plain ring and well known from Android.',
    'Android style apps, full page loading and media players.',
    'Can it show real progress?', 'Not this one: it loops for waits of unknown length. When you know how far along you are, use a progress element, which screen readers can announce too.']),
  page('orbiting-dots-loader', 'comet', 'Orbiting dots loader', [['#7C3AED', '#F3EEFF', 0.5, 1200, 8], ['#FFD166', '#3A2E5C', 0.3, 1000, 10], ['#E4572E', '#FFF1EC', 0.9, 1400, 6], ['#94A3B8', '#0F172A', 0.5, 1200, 8]], [
    'Dots on a circle, from small and faint to large and solid, so the turn has a head and a tail like a comet.',
    'Splash screens, game menus and empty panels with room to breathe.',
    'How many dots look best?', 'Eight for most sizes. Under 24 pixels take five or six, because the small dots at the tail disappear.']),
  page('spokes-spinner', 'spokes', 'Spokes spinner', [['#52525B', '#F4F4F5', 0.4, 1000, 8], ['#FFFFFF', '#2563EB', 0.3, 800, 12], ['#0CA678', '#E6FCF5', 0.9, 1200, 8], ['#A1A1AA', '#18181B', 0.4, 1000, 10]], [
    'Short lines around a circle that light up one after another. It looks at home on Apple devices.',
    'iOS and macOS style interfaces, lists that refresh and video players.',
    'How do I make it look like the iOS one?', 'Eight parts, a grey colour, a medium weight and a loop of about one second. On iOS itself, use the system spinner instead: it follows the settings of the person.']),
  page('bouncing-dots-loader', 'hop', 'Bouncing dots loader', [['#E64980', '#FFF0F6', 0.6, 1000, 3], ['#C9D3FF', '#2B2D5B', 0.4, 1200, 4], ['#2F9E6E', '#EAF7F0', 0.8, 1000, 3], ['#F2B705', '#22223B', 0.5, 900, 5]], [
    'Dots that jump one after the other and then rest for a moment. Friendly, and easy to notice from the corner of the eye.',
    'Chat windows, playful apps, onboarding and products for children.',
    'Is this good for a chat typing indicator?', 'Yes: three dots, a loop of about one second, in a bubble like the other messages. Give it a label such as “Mai is typing” in place of “Loading”.']),
  page('pulsing-dots-loader', 'glow', 'Pulsing dots loader', [['#1C7ED6', '#E7F5FF', 0.6, 1200, 3], ['#F9D5DC', '#7A1F3D', 0.4, 1400, 4], ['#3F3F46', '#FAFAFA', 0.5, 1000, 3], ['#89A8FF', '#141B33', 0.7, 1600, 5]], [
    'Dots that swell and fade in turn, staying where they are. The calmest of the dot loaders.',
    'Chat assistants, text that is being written, and quiet places beside a heading.',
    'What is the difference from bouncing dots?', 'These stay on their line, so they need no extra height and fit in a row of text. Bouncing dots need room above.']),
  page('bar-loader', 'bars', 'Bar loader', [['#E4572E', '#FFF1EC', 0.5, 1000, 5], ['#7CF5C4', '#0B2E26', 0.3, 900, 7], ['#4C5B8F', '#E9EDFB', 0.9, 1200, 3], ['#FFFFFF', '#7C3AED', 0.5, 1000, 5]], [
    'Upright bars that rise and fall in a wave, like a sound meter.',
    'Music and podcast players, voice input, and charts that are being drawn.',
    'Can I use it to show that sound is playing?', 'It works as a sign for playing: pause the animation when the sound stops. It does not follow the sound itself.']),
  page('ripple-loader', 'ripple', 'Ripple loader', [['#0EA5E9', '#EAF8FE', 0.6, 1800, 3], ['#FF9E7A', '#3B1420', 0.4, 2000, 4], ['#16A34A', '#ECFDF3', 0.9, 1600, 2], ['#C4B5FD', '#1E1B3A', 0.5, 2000, 3]], [
    'Rings that open from the middle and fade away, like a stone dropped in water.',
    'Maps and location search, pairing devices, calls that are ringing.',
    'How do I put an icon in the middle?', 'Place the icon and the loader in one box and centre both. Make the loader about three times as wide as the icon, so the rings come out from behind it.']),
  page('chasing-dots-loader', 'chase', 'Chasing dots loader', [['#DB2777', '#FDF2F8', 0.5, 1400, 5], ['#A3E635', '#1A2E05', 0.6, 1200, 6], ['#0F766E', '#E6FFFA', 0.4, 1600, 4], ['#FDE68A', '#451A03', 0.8, 1400, 5]], [
    'A string of dots races around a circle, bunching up at the top and stretching out below.',
    'Splash screens, transitions between pages and brands with some speed in them.',
    'It feels hurried. How do I calm it?', 'Raise One loop to about 1.8 seconds and lower the number of parts. A slower loader makes the same wait feel less rushed.']),
  page('grid-loader', 'grid', 'Grid loader', [['#4F46E5', '#EEF2FF', 0.5, 1400, 3], ['#FFC76B', '#2A1B4D', 0.3, 1200, 4], ['#334155', '#F1F5F9', 0.8, 1600, 2], ['#5EEAD4', '#042F2E', 0.5, 1400, 3]], [
    'A block of squares that light up from corner to corner.',
    'Dashboards, photo galleries, boards and anything else made of tiles.',
    'Should I use this or a skeleton?', 'A skeleton, when you know the shape of what is coming: grey blocks where the content will be. Use the loader when you do not, or when the wait is short.']),
  page('spinning-square-loader', 'tumble', 'Spinning square loader', [['#B45309', '#FFFBEB', 0.5, 1200], ['#F0ABFC', '#3B0764', 0.3, 1000], ['#2563EB', '#EFF6FF', 0.9, 1400], ['#FAFAFA', '#27272A', 0.5, 1200]], [
    'A rounded square that tucks in, turns over and settles, again and again.',
    'Game and crypto interfaces, installers, and brands with a square logo.',
    'Can I use my logo instead?', 'Yes. Copy the HTML, and put your logo where the rect is. The movement is in the CSS and works on any shape drawn in a 100 by 100 box.']),
  page('loading-bar-animation', 'track', 'Loading bar animation', [['#0F7B53', '#E9F8F1', 0.3, 1600], ['#38BDF8', '#0C1A2B', 0.1, 1400], ['#E11D48', '#FFF1F2', 0.8, 1800], ['#A78BFA', '#F5F3FF', 0.4, 1600]], [
    'A short piece slides back and forth along a faint track.',
    'The top of a card or a page, file uploads that are starting, and narrow places.',
    'Is this a progress bar?', 'It looks like one but only says “working”. As soon as you know the share that is done, switch to a real progress bar that fills.']),
];

export const loaderPageBySlug = (slug: string | null) => LOADER_PAGES.find((p) => p.slug === slug);
