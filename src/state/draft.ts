import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { fromCode, linkedSettings } from '@/lib/share';
import { readStored, writeStored } from '@/lib/storage';
import { letterOf } from '@/lib/typed';
import { same, useUndoable } from './history';
import { useKeptDraft } from './kept';

/** Whether the keys belong to a text field, a dialog or a popover instead of the tool. Sliders and boxes give them up. */
export const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest('input:not([type=range], [type=checkbox], [type=radio]), textarea, select, [contenteditable], [role=dialog], [data-slot=popover-content]');

const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const UNDO_KEYS = mac ? '⌘Z' : 'Ctrl+Z';
export const SAVE_KEYS = mac ? '⌘S' : 'Ctrl+S';
export const REDO_KEYS = mac ? '⇧⌘Z' : 'Ctrl+Shift+Z';

const day = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const KEPT = 'What you had is under Save and share.';
export const OTHER_TAB = 'Another tab had changed this too.';
/** Said when there is no room to keep it: the draft is then left alone until the next change. */
export const NO_ROOM = 'There is no room to keep what you had. Press Undo to go back to it.';
type Aside = 'nothing' | 'kept' | 'failed';
const tell = (read: boolean, aside: Aside) => toast(!read ? 'That link could not be read. This is your own work.' : `Opened from a link.${aside === 'kept' ? ` ${KEPT}` : aside === 'failed' ? ` ${NO_ROOM}` : ''}`);

/**
 * Whether the draft under `key` is the work of a person, now that `next` opens in its place. What
 * a tool opened with and nobody touched is not; with `note`, `next` is noted down for the same question later.
 */
export function isWork(key: string, work: unknown, next: unknown, accepts: (v: unknown) => boolean, note = true): boolean {
  const openedKey = key.replace('-draft-', '-opened-');
  const untouched = readStored(openedKey, (v): v is unknown => v !== null && accepts(v)); // some checks also fill in what is missing
  if (note) writeStored(openedKey, next);
  return work !== null && !same(work, next) && !same(work, untouched);
}

/**
 * Something else (a link, an example, a template) opens in place of the work of a person: that work
 * goes to their versions, as the undo steps last no longer than the page.
 */
function setAside(key: string, accepts: (v: unknown) => boolean, work: unknown, next: unknown): Aside {
  if (!isWork(key, work, next, accepts)) return 'nothing';
  const list = readSaved({ key, accepts });
  if (list.some((s) => same(s.value, work))) return 'kept';
  const at = Date.now();
  return list.length < MAX_SAVED && writeSaved({ key }, [{ id: crypto.randomUUID(), name: `Before ${day(at)}`, at, value: work }, ...list]) ? 'kept' : 'failed';
}

/**
 * The settings of a tool: useState that is kept on this device under `key`, with undo and redo
 * (also Cmd or Ctrl with Z). When a link or a template sets
 * something else at the start, the first undo brings back what was kept. With `links`, settings in a
 * shared link (#s=...) come first. With `small`, the work is one little thing such as a colour: what
 * was there before is an undo away, and does not fill the list of versions.
 */
export function useDraft<T>(key: string, init: () => T, check: (v: unknown) => v is T, links = false, small = false) {
  const [value, set, hist] = useUndoable<T>(() => (links && linkedSettings(check)) || init(), () => readStored(key, check));
  const holdRef = useRef<T | null>(null);
  // Before the draft is written over.
  const [old] = useState(() => readStored(key, check));
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const linked = links && location.hash.startsWith('#s=');
    const aside = small || same(old, value) ? 'nothing' : setAside(key, check, old, value);
    if (aside === 'failed') holdRef.current = value;
    if (linked) tell(!!linkedSettings(check), aside);
    else if (aside !== 'nothing') toast(aside === 'kept' ? KEPT : NO_ROOM);
  }, [key, check, links, small, old, value]);
  const [slot] = useState(() => crypto.randomUUID());
  useKeptDraft(key, value, holdRef, useCallback((mine: T) => {
    const there = readStored(key, check);
    if (small || !isWork(key, there, mine, check, false)) return;
    // One version for the other tab, however often the two take turns.
    const rest = readSaved({ key, accepts: check }).filter((s) => s.id !== slot), at = Date.now();
    const kept = rest.length < MAX_SAVED && writeSaved({ key }, [{ id: slot, name: `Other tab ${day(at)}`, at, value: there }, ...rest]);
    toast(`${OTHER_TAB} ${kept ? 'Its version is under Save and share.' : 'There is no room to keep its version.'}`);
  }, [key, check, small, slot]));

  const { undo, redo } = hist;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || isTyping(e.target)) return;
      const k = letterOf(e);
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
      const aside = linked && !small && !same(value, linked) ? setAside(key, check, value, linked) : 'nothing';
      if (linked && aside === 'failed') holdRef.current = linked;
      if (linked) set(linked);
      tell(!!linked, aside);
    };
    if (location.hash.startsWith('#s=')) history.replaceState(null, '', location.pathname);
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [links, small, check, set, key, value]);

  const draft: Draft = { ...hist, key, value, links, accepts: check, load: (v) => { if (check(v)) set(v); } };
  return [value, set, draft] as const;
}

/** A tool's settings as its header needs them: undo and redo, versions to keep, a link to send. */
export interface Draft {
  undo: () => void;
  redo: () => void;
  forget: () => void;
  apart: () => void;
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
const savedKey = (d: Pick<Draft, 'key'>) => d.key.replace('-draft-', '-saved-');
const isList = (v: unknown): v is unknown[] => Array.isArray(v);

/** The versions kept of a tool's settings, newest first. Ones the tool can no longer read are left out. */
export function readSaved(d: Pick<Draft, 'key' | 'accepts'>): Saved[] {
  return (readStored(savedKey(d), isList) ?? []).filter((v): v is Saved => {
    const s = v as Partial<Saved> | null;
    return typeof s === 'object' && !!s && typeof s.id === 'string' && typeof s.name === 'string' && typeof s.at === 'number' && d.accepts(s.value);
  });
}
/** False when the browser would not store it. */
export const writeSaved = (d: Pick<Draft, 'key'>, list: Saved[]) => writeStored(savedKey(d), list);
