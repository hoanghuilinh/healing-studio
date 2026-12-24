import type { Fact } from './about';
import type { Keep } from './notes';

/** Whether something is meant to stay in the smaller file. In a file by itself: the page asks this too, and what reads a file is only for the worker. */
export const meantToStay = (keep: Keep, { kind }: Fact) => keep === true || (keep === 'date' && (kind === 'date' || kind === 'camera'));
