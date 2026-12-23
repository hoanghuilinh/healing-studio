let region: HTMLElement | null = null;
let timer = 0;

/**
 * Says what has just changed on the screen to those who cannot see it. For a change that everybody
 * else has right before their eyes: a toast about it would only cover what comes next.
 */
export function say(text: string) {
  if (!region) {
    region = document.createElement('div');
    region.className = 'sr-only';
    region.setAttribute('role', 'status');
    document.body.append(region);
  }
  const words = region;
  words.textContent = '';
  clearTimeout(timer);
  // A screen reader speaks when words come into a region it knows. They go again: nobody is to find them later.
  timer = window.setTimeout(() => { words.textContent = text; timer = window.setTimeout(() => { words.textContent = ''; }, 5000); }, 150);
}
