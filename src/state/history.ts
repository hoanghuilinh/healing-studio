import { useCallback, useState, type SetStateAction } from 'react';
import { say } from '@/lib/say';

const LIMIT = 100;
/** Changes closer together than this (a drag, a slider, typing) count as one step. */
const GROUP_MS = 400;

/** `last`: when the last change came. `press`: which press it came from, 0 for none. */
interface Stacks<T> { present: T; past: T[]; future: T[]; last: number; press: number }

/** Values here are plain data that goes to JSON. */
export const same = (a: unknown, b: unknown) => Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);

/**
 * useState with undo and redo. Every change made through the returned setter is
 * recorded, so callers keep using it exactly like a state setter. Each press of a button is a step
 * of its own, however quickly the next one follows. A change to the same value is not one.
 * `before` is what the first undo goes back to, if it differs from the start.
 */
export function useUndoable<T>(init: () => T, before?: () => T | null) {
  const [s, setS] = useState<Stacks<T>>(() => {
    const present = init(), old = before?.();
    return { present, past: old && !same(old, present) ? [old] : [], future: [], last: 0, press: 0 };
  });

  const set = useCallback((u: SetStateAction<T>) => {
    const now = Date.now(), press = window.event?.type === 'click' ? window.event.timeStamp : 0;
    setS((st) => {
      const next = typeof u === 'function' ? (u as (p: T) => T)(st.present) : u;
      if (same(next, st.present)) return st;
      const soon = now - st.last < GROUP_MS, before = st.past[st.past.length - 1];
      // A drag or a double click that ends where it began is no step.
      if (soon && st.past.length && same(next, before)) return { present: before, past: st.past.slice(0, -1), future: [], last: 0, press: 0 };
      const grouped = soon && (!press || press === st.press);
      return { present: next, past: grouped ? st.past : [...st.past, st.present].slice(-LIMIT), future: [], last: now, press };
    });
  }, []);

  const canUndo = s.past.length > 0, canRedo = s.future.length > 0;
  const undo = useCallback(() => {
    if (canUndo) say('Undone');
    setS((st) => (st.past.length
      ? { present: st.past[st.past.length - 1], past: st.past.slice(0, -1), future: [st.present, ...st.future], last: 0, press: 0 }
      : st));
  }, [canUndo]);
  const redo = useCallback(() => {
    if (canRedo) say('Redone');
    setS((st) => (st.future.length
      ? { present: st.future[0], past: [...st.past, st.present], future: st.future.slice(1), last: 0, press: 0 }
      : st));
  }, [canRedo]);

  /** Forgets the steps, for changes that cannot be taken back. */
  const forget = useCallback(() => setS((st) => ({ ...st, past: [], future: [], last: 0, press: 0 })), []);

  /** What comes next is a step of its own, however soon it comes. For what is no press of a button: a tap on a canvas, a key. */
  const apart = useCallback(() => setS((st) => (st.last ? { ...st, last: 0 } : st)), []);

  return [s.present, set, { undo, redo, forget, apart, canUndo, canRedo }] as const;
}
