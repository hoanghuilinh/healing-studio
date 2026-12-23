'use client';

// The makers of the pages under /tools/css-gradient. A page needs one of them, so each is a file of
// its own that comes with its page. The words and samples in it are in the HTML from the start.
import dynamic from 'next/dynamic';

export const TextMaker = dynamic(() => import('./text-maker').then((m) => m.TextMaker));
export const BorderMaker = dynamic(() => import('./border-maker').then((m) => m.BorderMaker));
export const TailwindMaker = dynamic(() => import('./tailwind-maker').then((m) => m.TailwindMaker));
export const OverlayMaker = dynamic(() => import('./overlay-maker').then((m) => m.OverlayMaker));
export const ButtonMaker = dynamic(() => import('./button-maker').then((m) => m.ButtonMaker));
export const MotionMaker = dynamic(() => import('./motion-maker').then((m) => m.MotionMaker));
export const ClassConverter = dynamic(() => import('./class-converter').then((m) => m.ClassConverter));
export const StepsMaker = dynamic(() => import('./steps-maker').then((m) => m.StepsMaker));
