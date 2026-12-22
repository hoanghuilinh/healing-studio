/** Said when drawing could not be started again. */
export const GRAPHICS_GONE = 'The browser stopped drawing. Reload the page to go on.';

/**
 * Browsers take WebGL away from a page: a phone that shows another app for a while, a computer
 * that wakes up, a graphics driver that restarts. Calls `again` once when the time has come to
 * start afresh on a new canvas: when the browser offers it back, or after two seconds, as some
 * never offer (iOS), and never while the page is hidden. Returns how to stop listening: call it
 * before letting go of the context on purpose.
 */
export function whenLost(canvas: HTMLCanvasElement, again: () => void): () => void {
  let timer = 0;
  const go = () => {
    if (document.hidden) return; // comes back through visibilitychange
    stop();
    again();
  };
  const lost = (e: Event) => {
    e.preventDefault(); // asks the browser to give it back
    timer = window.setTimeout(go, 2000);
    document.addEventListener('visibilitychange', go);
  };
  const stop = () => {
    clearTimeout(timer);
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', go);
    document.removeEventListener('visibilitychange', go);
  };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', go);
  return stop;
}
