import type { SyntheticEvent } from 'react';

const stop = (e: SyntheticEvent) => { e.preventDefault(); e.stopPropagation(); };

/**
 * Turns a button off: `<button {...off(busy)}>`. Never `disabled`: browsers take the keyboard away from a button that
 * turns itself off with a press (Undo at the last step, Download while the file is made), and a screen reader begins
 * the page anew. ESLint keeps to it.
 */
export const off = (when?: unknown) => (when ? { 'aria-disabled': true, onClickCapture: stop } as const : {});
