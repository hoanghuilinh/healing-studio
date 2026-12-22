import { useEffect, useRef } from 'react';

/**
 * Writes a value down when it changes. A page that comes back with the Back button runs its effects
 * again with the state it had: it must not write that over what another tab has saved since.
 */
export function useKept<T>(value: T, write: (v: T) => void) {
  const last = useRef<{ v: T } | null>(null);
  useEffect(() => {
    if (last.current && Object.is(last.current.v, value)) return;
    last.current = { v: value };
    write(value);
  }, [value, write]);
}
