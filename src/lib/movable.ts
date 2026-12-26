/**
 * What a thing says of itself that is dragged with a pointer and moved with the arrow keys. As a button it
 * would not get those keys: a screen reader keeps them, to read on with. On a slider it hands them over, and
 * it reads `now` whenever that changes. `at` is how far along it is, 0 to 100; `flat`: it goes up and down too.
 */
export const movable = (name: string, now: string, at: number, flat = false) => ({
  role: 'slider', 'aria-label': name, 'aria-valuetext': now, 'aria-valuenow': Math.round(at), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-roledescription': flat ? '2D slider' : undefined,
} as const);

/**
 * Whether a move says that the thing is held no longer. Where the browser opens its menu with the press (a right click on
 * a Mac or Linux, Control and a click on a Mac), nobody says when the button is up, and the thing would stick to the mouse.
 */
export const letGo = (move: { buttons: number }) => !move.buttons;

/** A place in a picture, each way 0 to 1. */
export const across = (x: number, y: number) => `${Math.round(x * 100)}% across, ${Math.round(y * 100)}% down`;

/** Which way a key moves what lies on a line, and how many steps. */
export const wayOf = (key: string) => ({ ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -Infinity, End: Infinity })[key] ?? 0;
