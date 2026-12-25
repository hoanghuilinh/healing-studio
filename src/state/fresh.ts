// For a tool that stops with an error: a way in when the work it opens with is what stops it.
// Written without the tools' own code, which may be what failed.
import { readStored, writeStored } from '@/lib/storage';

const isList = (v: unknown): v is unknown[] => Array.isArray(v);
const isAnything = (v: unknown): v is NonNullable<unknown> => v !== null && v !== undefined;

/** The key a tool keeps its work under, from the last part of its address. The gradient tool and Showcase video have keys older than their addresses. */
export const draftKey = (slug: string) => (slug === 'gradient' ? 'gs-draft-v1' : `gs-${slug === 'showcase-video' ? 'showcase' : slug}-draft-v1`);

export const hasDraft = (slug: string) => readStored(draftKey(slug), isAnything) !== null;

/** Moves the work of a tool to its kept versions, so the tool opens as new. False when there was no room: nothing has changed then. */
export function startFresh(slug: string): boolean {
  const key = draftKey(slug), work = readStored(key, isAnything);
  if (work === null) return true;
  const at = Date.now(), id = crypto.randomUUID();
  const name = `Before ${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
  const saved = key.replace('draft', 'saved');
  const list = [slug === 'gradient' ? { id, name, design: work, thumb: '', savedAt: at } : { id, name, at, value: work }, ...(readStored(saved, isList) ?? [])];
  try {
    if (!writeStored(saved, list)) {
      // Full: the work leaves its place first, which makes the room it needs.
      const raw = localStorage.getItem(key)!;
      localStorage.removeItem(key);
      if (!writeStored(saved, list)) { localStorage.setItem(key, raw); return false; }
    }
    localStorage.removeItem(key);
    localStorage.removeItem(key.replace('draft', 'format')); // it may be the kind of file picked last that stops the tool
    return true;
  } catch {
    return false;
  }
}
