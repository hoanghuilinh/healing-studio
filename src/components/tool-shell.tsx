'use client';

import { useRef, useState, type ReactNode, type Ref } from 'react';
import { wholeInView } from '@/lib/fields';
import { off } from '@/lib/off';
import { focusRing, iconBtn } from '@/lib/ui';
import { layout } from '@/lib/ui-tool';
import type { Theme } from '@/lib/theme';
import { REDO_KEYS, UNDO_KEYS, type Draft } from '@/state/draft';
import { usePanelPlaces } from '@/state/places';
import { Icon } from './icon';
import { SavedMenu } from './saved-menu';
import { Brand } from './tool-poster';

export function ThemeButton({ theme, onTheme }: { theme: Theme; onTheme: (t: Theme) => void }) {
  return (
    <button
      className={iconBtn}
      onClick={() => onTheme(theme === 'light' ? 'dark' : 'light')}
      aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
      title={theme === 'light' ? 'Dark theme' : 'Light theme'}
    >
      <Icon name={theme === 'light' ? 'moon' : 'sun'} />
    </button>
  );
}

/**
 * Header of a tool: logo, the tool's name (the page's h1), undo and redo, versions and a link
 * (`pictures`: the work has files of the person in it, which are never kept), then the tool's own actions.
 */
export function ToolHeader({ name, history, pictures, theme, children }: { name: string; history: Draft; pictures?: boolean; theme?: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-2.5 max-sm:gap-2 max-sm:px-3 max-[20rem]:flex-wrap">
      <Brand compact />
      <span aria-hidden="true" className="text-muted-foreground max-[23rem]:hidden">/</span>
      <h1 className="min-w-0 truncate text-[0.9375rem] font-medium max-[20rem]:flex-1">{name}</h1>
      <div className="flex-1 max-[20rem]:hidden" />
      <div className="flex flex-none items-center max-[20rem]:w-full max-[20rem]:justify-between">
        <button className={iconBtn} onClick={history.undo} {...off(!history.canUndo)} aria-label={`Undo (${UNDO_KEYS})`} title={`Undo (${UNDO_KEYS})`}><Icon name="undo" /></button>
        <button className={iconBtn} onClick={history.redo} {...off(!history.canRedo)} aria-label={`Redo (${REDO_KEYS})`} title={`Redo (${REDO_KEYS})`}><Icon name="redo" /></button>
        <SavedMenu draft={history} pictures={pictures} />
        {theme}
      </div>
      {children}
    </header>
  );
}

/**
 * Over a preview that waits for a picture of the person's own: a press anywhere on it opens the file
 * picker. It is as tall as the preview, which is `w` by `h` px at most and centred like it, and at least
 * as wide. Its words stand `at` (0 to 1) of the way down; `wordsRef` moves them later.
 */
export function ChoosePicture({ w, h, what, at = 0.5, wordsRef, onChoose }: { w: number; h: number; what: string; at?: number; wordsRef?: Ref<HTMLSpanElement>; onChoose: () => void }) {
  return (
    <button className={`group absolute inset-0 m-auto w-full cursor-pointer rounded-lg ${focusRing}`} style={{ aspectRatio: `${w} / ${h}`, maxWidth: w, maxHeight: `min(100%, ${h}px)` }} onClick={onChoose}>
      <span ref={wordsRef} style={{ top: `${at * 100}%` }}
        className="absolute left-1/2 flex w-max max-w-[calc(100%-1.5rem)] -translate-1/2 items-center gap-2 rounded-full bg-background px-4 py-2 text-sm font-medium text-foreground shadow-lg ring-1 ring-black/10 group-hover:bg-muted">
        <Icon name="image" /><span>Choose<span className="pointer-coarse:hidden">, drop or paste</span> {what}</span>
      </span>
    </button>
  );
}

/**
 * Under the button for a file: the one that is there, or what else there is to know. Dropping and
 * pasting take a mouse and a keyboard: a phone is not told about them.
 */
export function AboutFile({ file, lead, what = 'a file', kinds }: { file: { name: string; width: number; height: number } | null; lead?: string; what?: string; kinds?: string }) {
  return (
    <p className="text-xs text-muted-foreground">
      {file ? `${file.name}, ${file.width}×${file.height}. ` : <>{lead && `${lead} `}<span className="pointer-coarse:hidden">{lead ? 'Drop' : 'Or drop'} {what} anywhere, or paste with Cmd/Ctrl+V. </span>{kinds && `${kinds} `}</>}
      {file ? 'It' : 'Your file'} never leaves your device.
    </p>
  );
}

export interface ToolPanel {
  id: string;
  /** Tab name on phones, and the panel's landmark name. */
  label: string;
  node: ReactNode;
}

/**
 * The tool layout shared with the gradient tool (docs/ui-rules.md). From 1024px: three columns,
 * one screen high, each scrolling on its own; the left panel, the canvas, the other panels stacked
 * on the right. Below 1024px: the canvas sticks to the top, one tab per panel under it, and the
 * actions in a bar fixed to the bottom.
 *
 * Each part has its name from an element and not from an `aria-label`: once Chrome has translated one
 * of those, it never looks into that part again, and all that came into it later stayed in English.
 */
export function ToolLayout({ canvas, left, right, actions, start = left.id }: { canvas: ReactNode; left: ToolPanel; right: ToolPanel[]; actions: ReactNode; /** The tab open at first. */ start?: string }) {
  const panels = [left, ...right];
  const [chosen, setTab] = useState(start);
  // The panels may change with what the canvas shows.
  const tab = panels.some((p) => p.id === chosen) ? chosen : start;
  const shown = (id: string) => (tab === id ? '' : 'max-lg:hidden');
  const mainRef = useRef<HTMLElement>(null);
  usePanelPlaces(tab, mainRef);
  return (
    <main ref={mainRef} className={layout.main} onFocus={wholeInView}>
      <section aria-labelledby="canvas-name" className={layout.canvas}>
        {canvas}
      </section>
      <span id="canvas-name" hidden>Canvas</span>
      <span id="settings-name" hidden>Settings</span>

      <div className={layout.tabs} role="group" aria-label="Panels">
        {panels.map((p) => (
          <button
            key={p.id}
            id={`tab-${p.id}`}
            className={`h-9 flex-auto rounded-full font-medium ${panels.length > 4 ? 'px-1.5 text-[0.8125rem]' : 'px-2 text-sm'} ${tab === p.id ? 'bg-foreground text-background' : 'bg-muted text-foreground'} ${focusRing}`}
            onClick={(e) => { setTab(p.id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }}
            aria-pressed={tab === p.id}
          >
            {p.label}
          </button>
        ))}
      </div>

      <aside aria-labelledby={`tab-${left.id}`} className={`${layout.left} ${shown(left.id)}`}>
        {left.node}
      </aside>

      {/* Firefox stops at a column that scrolls when the Tab key goes through the page. */}
      <div role="group" aria-labelledby="settings-name" className={`${layout.right} ${tab === left.id ? 'max-lg:hidden' : ''}`}>
        {right.map((p) => (
          <section key={p.id} aria-labelledby={`tab-${p.id}`} className={`border-b border-border p-4 ${shown(p.id)}`}>
            {p.node}
          </section>
        ))}
      </div>

      <div className={layout.actions}>
        {actions}
      </div>
    </main>
  );
}
