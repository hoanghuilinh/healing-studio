/** The code that writes GIFs, fetched when it is needed. */
export const loadGif = () => import('gifenc');
/** Fetches it ahead of its use, so that a download starts at once, also when the network has gone away since. */
export const warmGif = () => { loadGif().catch(() => undefined); };
