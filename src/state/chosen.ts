import { useState } from 'react';
import { readStored, writeStored } from '@/lib/storage';

/** Whether something is one of these choices. */
export const oneOf = <T extends string>(all: readonly { id: T }[]) => (v: unknown): v is T => all.some((o) => o.id === v);

/**
 * What somebody picked the last time, kept on this device under `key`: for what is no part of the
 * work itself, and so neither undone nor in a link, such as the kind of file. `asked`: a page opens
 * the tool with that one, which is not a choice of theirs.
 */
export function useChosen<T>(key: string, check: (v: unknown) => v is T, first: T, asked?: T) {
  const [value, set] = useState<T>(() => asked ?? readStored(key, check) ?? first);
  const choose = (next: T) => { set(next); writeStored(key, next); };
  return [value, choose] as const;
}
