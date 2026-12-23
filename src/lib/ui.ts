// Shared class lists for the hand-made controls. Step 3 of docs/ke-hoach-v2.md swaps
// several of these for shadcn components.

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Secondary action (Save, Share). */
export const btn = `inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-3.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50 ${focus}`;

/** The one primary action per screen (Export). Its icon goes when there is no room (see `layout` below). */
export const btnPrimary = `inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap max-[20rem]:px-3 max-[22.5rem]:[&>svg]:hidden rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:brightness-95 disabled:opacity-60 ${focus}`;

/**
 * For the bar at the bottom of a phone (`layout.actions`), which holds up to four buttons in one row.
 * `barWords`: an icon and a <span> of words, without the icon on a narrow phone, and the icon alone on
 * the narrowest. `barIcon`: the icon alone on every phone; its words, max-sm:sr-only, show from 640px.
 * Each width leaves some 8px over: text is a few pixels wider in one browser than in another.
 */
export const barWords = `${btn} max-[20rem]:w-9 max-[20rem]:justify-center max-[20rem]:px-0 max-[20rem]:[&>span]:sr-only min-[20rem]:max-[24rem]:[&>svg]:hidden`;
export const barIcon = `${btn} max-sm:w-11 max-sm:justify-center max-sm:px-0 max-[20rem]:w-9`;

/** Icon-only button; always give it an aria-label. */
export const iconBtn = `inline-grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 ${focus}`;

/** Filter chip; pair with aria-pressed. */
export const chip = (on: boolean) =>
  `h-8 rounded-full px-3 text-xs font-medium ${on ? 'bg-foreground text-background' : 'bg-muted text-foreground hover:bg-accent'} ${focus}`;

/** A checkbox, for input[type=checkbox]. */
export const checkbox = `size-4 flex-none accent-foreground ${focus}`;

export const focusRing = focus;

/**
 * A light and a dark sample in the canvas of a tool. On a phone they are swiped, with the edge of the
 * next one in view: under each other, the second would be out of sight. From 768px both fit beside
 * each other. On a large screen they stand under each other, unless the tool says `lg:grid-cols-2`.
 * A grid, so that both are as tall as the canvas and as what is in them.
 */
export const samplePair = `grid min-h-0 flex-1 gap-3 overflow-auto rounded-xl max-lg:snap-x max-lg:snap-mandatory max-lg:auto-cols-[88%] max-lg:grid-flow-col max-lg:*:snap-center md:max-lg:auto-cols-fr side:auto-cols-[88%] ${focus}`;

/**
 * The tool layout below 1024px, shared by ToolLayout and the gradient tool. A phone held upright:
 * the picture sticks to the top, the tabs under it, then the open panel. A phone on its side
 * (`side`, defined in globals.css): the picture on the left, the tabs and the panel on the right.
 *
 * Narrow, `max-[20rem]`: a small phone, or any phone with a large text size set in the browser
 * (24px instead of 16 makes a 375px screen 15.6rem wide).
 */
export const layout = {
  main: 'flex flex-1 flex-col pb-20 side:grid side:grid-cols-2 side:grid-rows-[auto_1fr] lg:grid lg:min-h-0 lg:grid-cols-[16.5rem_minmax(0,1fr)_20rem] lg:grid-rows-[minmax(0,1fr)] lg:pb-0',
  canvas: 'z-20 flex flex-col gap-3 bg-background p-3 max-lg:overflow-x-clip max-lg:sticky max-lg:top-0 max-lg:h-[46svh] side:col-start-1 side:row-span-2 side:h-[calc(100svh-7.25rem)] side:gap-2 lg:col-start-2 lg:row-start-1 lg:px-5 lg:py-4',
  actions: 'fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 overflow-x-auto border-t border-border bg-card/95 px-3 py-2.5 backdrop-blur [scrollbar-width:none] max-[22.5rem]:gap-1.5 max-[20.5rem]:gap-1 max-[20.5rem]:px-2 lg:hidden',
  tabs: 'sticky top-[46svh] z-20 flex gap-1 overflow-x-auto border-y border-border bg-background px-3 py-2.5 [scrollbar-width:none] side:top-0 side:col-start-2 side:row-start-1 side:border-l side:border-t-0 lg:hidden',
  left: 'tool-panel bg-card p-4 side:col-start-2 side:row-start-2 side:border-l side:border-border lg:col-start-1 lg:row-start-1 lg:overflow-y-auto lg:border-r lg:border-border',
  right: 'tool-panel bg-card side:col-start-2 side:row-start-2 side:border-l side:border-border lg:col-start-3 lg:row-start-1 lg:overflow-y-auto lg:border-l lg:border-border',
};
