'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { TOOLS, type ToolCard } from '@/data/tools';
import { useEarlyText } from '@/lib/fields';
import { ToolCards } from './tool-cards';

/** One spelling for words people write in two ways. */
const plain = (s: string) => s.toLowerCase().replace(/color/g, 'colour').replace(/gray/g, 'grey').replace(/navbar/g, 'navigation bar');

const wordsOf = (query: string) => plain(query).split(/\s+/).filter(Boolean);

const inName = (t: ToolCard, words: string[]) => words.every((w) => plain(t.name).includes(w));

/** The tools whose name, text or other words hold every word typed; those with it in the name come first. */
function find(words: string[]): ToolCard[] {
  return TOOLS.filter((t) => { const all = plain(`${t.name} ${t.text} ${t.find}`); return words.every((w) => all.includes(w)); })
    .sort((a, b) => Number(inName(b, words)) - Number(inName(a, words)));
}

const MOST = 18; // examples shown at once

/** A search box over the home page's groups: they make way for the results while there is something in it. */
export function ToolSearch({ examples, children }: { examples: { href: string; title: string; full: string; find: string }[]; children: ReactNode }) {
  const [query, setQuery] = useState(''), fieldRef = useRef<HTMLInputElement>(null);
  useEarlyText(fieldRef, setQuery);
  const [all, setAll] = useState(false);
  const words = wordsOf(query), found = words.length ? find(words) : null;
  const inTitle = (e: { title: string }) => words.every((w) => plain(e.title).includes(w));
  const pages = found ? examples.filter((e) => words.every((w) => plain(`${e.title} ${e.find}`).includes(w)))
    .sort((a, b) => Number(inTitle(b)) - Number(inTitle(a))) : [];
  // Enter opens an example only when it is named in full, and no tool has those words in its name.
  const first = (found?.[0] && inName(found[0], words) ? found[0] : undefined) ?? pages.find((e) => [e.title, e.full].some((t) => plain(t) === words.join(' '))) ?? found?.[0] ?? pages[0], count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
  return (
    <>
      <form role="search" className="mt-6 max-w-md" onSubmit={(e) => { e.preventDefault(); if (first) location.assign(first.href); }}>
        <input ref={fieldRef} type="search" value={query} onChange={(e) => { setQuery(e.target.value); setAll(false); }} aria-label="Find a tool" placeholder="Find a tool: favicon, spinner, palette" autoComplete="off"
          className="h-12 w-full rounded-full border border-border bg-card px-5 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" />
        <p role="status" className="sr-only">{found ? `${count(found.length, 'tool')}${pages.length ? ` and ${count(pages.length, 'example')}` : ''} found` : ''}</p>
      </form>
      {found ? (
        <section aria-labelledby="results" className="mt-10 min-h-[60svh]">
          <h2 id="results" className="mb-4 text-2xl font-semibold tracking-tight">{found.length ? 'Tools found' : pages.length ? 'Examples found' : 'No tool for that yet'}</h2>
          {found.length > 0 && <ToolCards tools={found} />}
          {found.length > 0 && pages.length > 0 && <h3 className="mt-10 mb-4 text-xl font-semibold tracking-tight">Examples to start from</h3>}
          {pages.length > 0 && (
            <ul aria-label="Examples" className="flex flex-wrap gap-2">
              {pages.slice(0, all ? undefined : MOST).map((e) => <li key={e.href}><Link href={e.href} prefetch={false} className="inline-flex min-h-10 items-center rounded-full bg-muted px-4 py-2 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{e.title}</Link></li>)}
              {pages.length > MOST && <li><button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="inline-flex min-h-10 items-center rounded-full px-4 py-2 text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{all ? 'Show fewer' : `Show all ${pages.length}`}</button></li>}
            </ul>
          )}
          {!first && <p className="text-[0.9375rem] text-muted-foreground">Try another word, or tell us what you need with Report an issue at the bottom of this page.</p>}
        </section>
      ) : children}
    </>
  );
}
