import { useCallback, useState, type SetStateAction } from 'react';

const LIMIT = 100;
/** Changes closer together than this (a drag, a slider) count as one step. */
const GROUP_MS = 400;

interface Stacks<T> { present: T; past: T[]; future: T[]; last: number }

/**
 * useState with undo and redo. Every change made through the returned setter is
 * recorded, so callers keep using it exactly like a state setter.
 */
export function useUndoable<T>(init: () => T) {
  const [s, setS] = useState<Stacks<T>>(() => ({ present: init(), past: [], future: [], last: 0 }));

  const set = useCallback((u: SetStateAction<T>) => {
    const now = Date.now();
    setS((st) => {
      const next = typeof u === 'function' ? (u as (p: T) => T)(st.present) : u;
      if (Object.is(next, st.present)) return st;
      const grouped = now - st.last < GROUP_MS;
      return { present: next, past: grouped ? st.past : [...st.past, st.present].slice(-LIMIT), future: [], last: now };
    });
  }, []);

  const undo = useCallback(() => setS((st) => (st.past.length
    ? { present: st.past[st.past.length - 1], past: st.past.slice(0, -1), future: [st.present, ...st.future], last: 0 }
    : st)), []);
  const redo = useCallback(() => setS((st) => (st.future.length
    ? { present: st.future[0], past: [...st.past, st.present], future: st.future.slice(1), last: 0 }
    : st)), []);

  /** Forgets the steps, for changes that cannot be taken back. */
  const forget = useCallback(() => setS((st) => ({ ...st, past: [], future: [], last: 0 })), []);

  return [s.present, set, { undo, redo, forget, canUndo: s.past.length > 0, canRedo: s.future.length > 0 }] as const;
}
