import { useSyncExternalStore } from 'react';
import { hearReads, lastRead, reads } from '@/lib/reads';

/** Whether the browser hands out noise for what the page has drawn. For what is on the screen: it is made anew once the person has allowed it. */
export const useHidden = () => useSyncExternalStore(hearReads, () => (lastRead() ?? reads()) === 'noise', () => false);
