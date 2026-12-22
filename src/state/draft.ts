import { useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { fromCode, linkedSettings } from '@/lib/share';
import { readStored, writeStored } from '@/lib/storage';
import { useUndoable } from './history';
import { useKept } from './kept';

/** Whether the keys belong to a text field, a dialog or a popover instead of the tool. Sliders and boxes give them up. */
export const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest('input:not([type=range], [type=checkbox], [type=radio]), textarea, select, [contenteditable], [role=dialog], [data-slot=popover-content]');

const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const UNDO_KEYS = mac ? '⌘Z' : 'Ctrl+Z';
export const REDO_KEYS = mac ? '⇧⌘Z' : 'Ctrl+Shift+Z';

const tell = (read: boolean) => toast(read ? 'Opened from a link. Undo brings back what you had.' : 'That link could not be read. This is your own work.');

/**
 * The settings of a tool: useState that is kept on this device under `key`, with undo and redo
 * (also Cmd or Ctrl with Z). When a link or a template sets
 * something else at the start, the first undo brings back what was kept. With `links`, settings in a
 * shared link (#s=...) come first.
 */
export function useDraft<T>(key: string, init: () => T, check: (v: unknown) => v is T, links = false) {
  const [value, set, hist] = useUndoable<T>(() => (links && linkedSettings(check)) || init(), () => readStored(key, check));
  useKept(value, useCallback((v: T) => { writeStored(key, v); }, [key]));

  const { undo, redo } = hist;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey)) { e.preventDefault(); redo(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  // The link has done its work: the address goes back to the tool's own. A link pasted into the
  // same tab does not load the page again, so it is read as the address changes.
  useEffect(() => {
    if (!links) return;
    // From the event: by the time it comes, the router may have written its own address over this one.
    const read = (e: HashChangeEvent) => {
      const { hash } = new URL(e.newURL);
      if (!hash.startsWith('#s=')) return;
      const linked = fromCode(hash.slice(3), check);
      history.replaceState(null, '', location.pathname);
      if (linked) set(linked);
      tell(!!linked);
    };
    if (location.hash.startsWith('#s=')) {
      tell(!!linkedSettings(check));
      history.replaceState(null, '', location.pathname);
    }
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [links, check, set]);

  const draft: Draft = { ...hist, key, value, links, accepts: check, load: (v) => { if (check(v)) set(v); } };
  return [value, set, draft] as const;
}

/** A tool's settings as its header needs them: undo and redo, versions to keep, a link to send. */
export interface Draft {
  undo: () => void;
  redo: () => void;
  forget: () => void;
  canUndo: boolean;
  canRedo: boolean;
  key: string;
  value: unknown;
  links: boolean;
  accepts: (v: unknown) => boolean;
  load: (v: unknown) => void;
}

export interface Saved { id: string; name: string; at: number; value: unknown }
export const MAX_SAVED = 30;
/** gs-shadow-draft-v1 keeps its versions under gs-shadow-saved-v1. */
const savedKey = (d: Draft) => d.key.replace('-draft-', '-saved-');
const isList = (v: unknown): v is unknown[] => Array.isArray(v);

/** The versions kept of a tool's settings, newest first. Ones the tool can no longer read are left out. */
export function readSaved(d: Draft): Saved[] {
  return (readStored(savedKey(d), isList) ?? []).filter((v): v is Saved => {
    const s = v as Partial<Saved> | null;
    return typeof s === 'object' && !!s && typeof s.id === 'string' && typeof s.name === 'string' && typeof s.at === 'number' && d.accepts(s.value);
  });
}
/** False when the browser would not store it. */
export const writeSaved = (d: Draft, list: Saved[]) => writeStored(savedKey(d), list);
