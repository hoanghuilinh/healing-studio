'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { focusRing, iconBtn, layout } from '@/lib/ui';
import type { Theme } from '@/lib/theme';
import { REDO_KEYS, UNDO_KEYS, type Draft } from '@/state/draft';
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
    <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-2.5 max-sm:gap-2 max-sm:px-3">
      <Brand compact />
      <span aria-hidden="true" className="text-muted-foreground">/</span>
      <h1 className="min-w-0 truncate text-[15px] font-medium">{name}</h1>
      <div className="flex-1" />
      <div className="flex flex-none items-center">
        <button className={iconBtn} onClick={history.undo} disabled={!history.canUndo} aria-label={`Undo (${UNDO_KEYS})`} title={`Undo (${UNDO_KEYS})`}><Icon name="undo" /></button>
        <button className={iconBtn} onClick={history.redo} disabled={!history.canRedo} aria-label={`Redo (${REDO_KEYS})`} title={`Redo (${REDO_KEYS})`}><Icon name="redo" /></button>
        <SavedMenu draft={history} pictures={pictures} />
        {theme}
      </div>
      {children}
    </header>
  );
}

const WIDE = '(min-width: 1024px)';
/** Whether every panel is in view at once. Changes when a tablet is turned. */
export const useWide = () => useSyncExternalStore(
  (changed) => { const m = window.matchMedia(WIDE); m.addEventListener('change', changed); return () => m.removeEventListener('change', changed); },
  () => window.matchMedia(WIDE).matches,
  () => true,
);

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
 */
export function ToolLayout({ canvas, left, right, actions }: { canvas: ReactNode; left: ToolPanel; right: ToolPanel[]; actions: ReactNode }) {
  const panels = [left, ...right];
  const [tab, setTab] = useState(panels[0].id);
  const wide = useWide();
  const shown = (id: string) => (tab === id ? '' : 'max-lg:hidden');
  return (
    <main className={layout.main}>
      <section aria-label="Canvas" className={layout.canvas}>
        {canvas}
      </section>

      <div className={layout.tabs} role="group" aria-label="Panels">
        {panels.map((p) => (
          <button
            key={p.id}
            className={`h-9 flex-auto rounded-full font-medium ${panels.length > 4 ? 'px-1.5 text-[13px]' : 'px-2 text-sm'} ${tab === p.id ? 'bg-foreground text-background' : 'bg-muted text-foreground'} ${focusRing}`}
            onClick={(e) => { setTab(p.id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }}
            aria-pressed={tab === p.id}
          >
            {p.label}
          </button>
        ))}
      </div>

      <aside aria-label={left.label} className={`${layout.left} ${shown(left.id)}`}>
        {left.node}
      </aside>

      {/* Mounted afresh for each tab, so sliders measure themselves while visible (see app.tsx). */}
      <div key={wide ? 'wide' : tab} className={`${layout.right} ${tab === left.id ? 'max-lg:hidden' : ''}`}>
        {right.map((p) => (
          <section key={p.id} aria-label={p.label} className={`border-b border-border p-4 ${shown(p.id)}`}>
            {p.node}
          </section>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border bg-card/95 px-3 py-2.5 backdrop-blur lg:hidden">
        {actions}
      </div>
    </main>
  );
}
