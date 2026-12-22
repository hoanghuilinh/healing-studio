'use client';

import { useState, type ReactNode } from 'react';
import { focusRing, iconBtn } from '@/lib/ui';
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
  const shown = (id: string) => (tab === id ? '' : 'max-lg:hidden');
  return (
    <main className="flex flex-1 flex-col pb-20 lg:grid lg:min-h-0 lg:grid-cols-[264px_minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)] lg:pb-0">
      <section aria-label="Canvas" className="z-20 flex flex-col gap-3 bg-background p-3 max-lg:sticky max-lg:top-0 max-lg:h-[46svh] lg:col-start-2 lg:row-start-1 lg:px-5 lg:py-4">
        {canvas}
      </section>

      <div className="sticky top-[46svh] z-20 flex gap-1 border-y border-border bg-background px-3 py-2.5 lg:hidden" role="group" aria-label="Panels">
        {panels.map((p) => (
          <button
            key={p.id}
            className={`h-9 flex-auto rounded-full px-2 text-sm font-medium ${tab === p.id ? 'bg-foreground text-background' : 'bg-muted text-foreground'} ${focusRing}`}
            onClick={() => setTab(p.id)}
            aria-pressed={tab === p.id}
          >
            {p.label}
          </button>
        ))}
      </div>

      <aside aria-label={left.label} className={`bg-card p-4 lg:col-start-1 lg:row-start-1 lg:overflow-y-auto lg:border-r lg:border-border ${shown(left.id)}`}>
        {left.node}
      </aside>

      {/* Remounted per tab on phones, so sliders measure themselves while visible (see app.tsx). */}
      <div key={tab === left.id ? right[0].id : tab} className={`bg-card lg:col-start-3 lg:row-start-1 lg:overflow-y-auto lg:border-l lg:border-border ${tab === left.id ? 'max-lg:hidden' : ''}`}>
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
