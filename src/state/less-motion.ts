import { useSyncExternalStore } from 'react';

const ASKED = '(prefers-reduced-motion: reduce)';
const watch = (tell: () => void) => { const m = matchMedia(ASKED); m.addEventListener('change', tell); return () => m.removeEventListener('change', tell); };

/** Whether the device is set to less motion, also when that changes. In the HTML of a finished page it is not. */
export const useLessMotion = () => useSyncExternalStore(watch, () => matchMedia(ASKED).matches, () => false);
