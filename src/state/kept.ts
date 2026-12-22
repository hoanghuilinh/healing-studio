import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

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

const stored = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

/**
 * useKept for a draft in localStorage, which may hold work this page has not seen.
 * - Another tab wrote a draft since: `other` gets the chance to keep it before it is written over.
 * - `holdRef` is a value that opened over work with no room to keep that elsewhere: the draft stays
 *   as it is until the person changes something. Effects that set it come before this hook.
 */
export function useKeptDraft<T>(key: string, value: T, holdRef: RefObject<T | null>, other: (mine: T) => void) {
  const [raw] = useState(() => stored(key));
  const known = useRef(raw);
  useKept(value, useCallback((v: T) => {
    if (holdRef.current !== null && Object.is(holdRef.current, v)) return;
    holdRef.current = null;
    const there = stored(key), mine = JSON.stringify(v);
    if (there !== null && there !== known.current && there !== mine) other(v);
    try { localStorage.setItem(key, mine); known.current = mine; } catch { /* storage full or blocked */ }
  }, [key, holdRef, other]));
}
