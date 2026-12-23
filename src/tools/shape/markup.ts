// What the writers of code share: code-divider.ts, code-picture.ts and code-blob.ts.
import { asClass, asUtility, type Rule } from '../../lib/css-rule';
import type { Layer } from './layers';

export type Format = 'html' | 'css' | 'tailwind' | 'react' | 'svg' | 'png' | 'guide';
export const LABELS: Record<Format, string> = { html: 'HTML', css: 'CSS', tailwind: 'Tailwind', react: 'React', svg: 'SVG', png: 'PNG', guide: 'AI guide' };
/** Without code for a picture, which is drawn when it is asked for. */
export interface Output { code?: string; file: string; mime: string; note: string }

export const round = (v: number) => String(Math.round(v * 100) / 100);
export const pathTag = (attributes: string, d: string) => `<path ${attributes} d="${d}"/>`;
export const attributes = (l: Layer) => `fill="${l.colour}"${l.opacity < 1 ? ` fill-opacity="${round(l.opacity)}"` : ''}`;
export const viewBox = (w: number, h: number) => `viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"`;
export const STILL = 'It stands still for people who ask for less motion.';

/** One class, for a CSS file or for Tailwind. `where` it goes. */
export const classOutput = (made: { name: string; rule: Rule; after?: string }, format: Format, where: string): Output => ({
  code: (format === 'css' ? asClass : asUtility)(made.name, made.rule) + (made.after ?? ''), file: `${made.name}.css`, mime: 'text/css',
  note: format === 'css' ? where : `${where} In your CSS file it is a class of Tailwind 4, so md:${made.name} works too.`,
});
