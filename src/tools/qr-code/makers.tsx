'use client';

// The makers of the pages under /tools/qr-code. A page needs one of them, so each is a file of its own
// that comes with its page. The words and samples in it are in the HTML from the start.
import dynamic from 'next/dynamic';

export const CodeMaker = dynamic(() => import('./code-maker').then((m) => m.CodeMaker));
export const LogoMaker = dynamic(() => import('./logo-maker').then((m) => m.LogoMaker));
export const ListMaker = dynamic(() => import('./list-maker').then((m) => m.ListMaker));
