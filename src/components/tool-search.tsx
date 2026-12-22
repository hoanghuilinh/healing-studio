'use client';

import { useState, type ReactNode } from 'react';
import { TOOLS, type ToolCard } from '@/data/tools';
import { ToolCards } from './tool-cards';

const plain = (s: string) => s.toLowerCase().replace(/color/g, 'colour');

/** The tools whose name, text or other words hold every word typed; those with it in the name come first. */
function find(query: string): ToolCard[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const inName = (t: ToolCard) => words.every((w) => plain(t.name).includes(w));
  return TOOLS.filter((t) => { const all = plain(`${t.name} ${t.text} ${t.find}`); return words.every((w) => all.includes(w)); })
    .sort((a, b) => Number(inName(b)) - Number(inName(a)));
}

/** A search box over the home page's groups: they make way for the results while there is something in it. */
export function ToolSearch({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState('');
  const found = query.trim() ? find(query) : null;
  return (
    <>
      <form role="search" className="mt-6 max-w-md" onSubmit={(e) => { e.preventDefault(); if (found?.length) location.assign(found[0].href); }}>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find a tool" placeholder="Find a tool: favicon, spinner, palette" autoComplete="off"
          className="h-12 w-full rounded-full border border-border bg-card px-5 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />
        <p role="status" className="sr-only">{found ? `${found.length} ${found.length === 1 ? 'tool' : 'tools'} found` : ''}</p>
      </form>
      {found ? (
        <section aria-labelledby="results" className="mt-10 min-h-[60svh]">
          <h2 id="results" className="mb-4 text-2xl font-semibold tracking-tight">{found.length ? 'Tools found' : 'No tool for that yet'}</h2>
          {found.length ? <ToolCards tools={found} /> : <p className="text-[15px] text-muted-foreground">Try another word, or tell us what you need with Report an issue at the bottom of this page.</p>}
        </section>
      ) : children}
    </>
  );
}
