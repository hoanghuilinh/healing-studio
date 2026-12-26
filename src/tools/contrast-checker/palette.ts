// Every pair of a palette.
import { nameAll } from '../../lib/colour-names';
import { needOf, scoreOf, scoreText, type Goal, type Rgb } from './contrast';
import type { Named } from './link';

export interface Tone { hex: string; name: string; rgb: Rgb }
export interface Cell { text: number; on: number; score: number; ok: boolean }

const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
/** The colours with a name each: their own, or what they look like. */
export function tonesOf(palette: Named[]): Tone[] {
  const plain = nameAll(palette.filter((c) => !c.name).map((c) => c.hex));
  return palette.map((c) => ({ hex: c.hex, name: c.name ?? plain.shift()!, rgb: rgbOf(c.hex) }));
}

/** One row for each text colour, one cell in it for each background; nothing where the two are one. */
export function pairsOf(tones: Tone[], goal: Goal): (Cell | null)[][] {
  const need = needOf(goal);
  return tones.map((t, text) => tones.map((o, on) => {
    if (text === on) return null;
    const score = scoreOf(t.rgb, o.rgb, goal.rule);
    return { text, on, score, ok: score >= need };
  }));
}

/** Pairs that just miss, the nearest to passing first. A ratio is the same both ways round, so it counts once. */
export function nearMisses(rows: (Cell | null)[][], goal: Goal, most = 5): Cell[] {
  const need = needOf(goal), near = rows.flat().filter((c): c is Cell => !!c && !c.ok && c.score >= need * 0.75);
  return (goal.rule === 'wcag' ? near.filter((c) => c.text > c.on) : near).sort((a, b) => b.score - a.score).slice(0, most);
}

/** A table to paste into a pull request or a document. */
export function asMarkdown(tones: Tone[], rows: (Cell | null)[][], goal: Goal): string {
  const line = (cells: string[]) => `| ${cells.join(' | ')} |`, name = (t: Tone) => `${t.name.replace(/\|/g, '/').replace(/\s+/g, ' ')} ${t.hex}`;
  return [
    line(['Text, on:', ...tones.map(name)]), line(['---', ...tones.map(() => '---')]),
    ...rows.map((row, i) => line([name(tones[i]), ...row.map((c) => (c ? `${scoreText(c.score, goal.rule)} ${c.ok ? 'pass' : 'fail'}` : ''))])),
  ].join('\n');
}

/** One line for each pair, for a spreadsheet. */
export function asCsv(tones: Tone[], goal: Goal): string {
  const quoted = (v: string) => (/[",\n]|^[=+\-@]/.test(v) ? `"${v.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"` : v);
  const down = (v: number, by: number) => (Math.floor(v * by + 1e-9) / by).toString();
  const lines = pairsOf(tones, goal).flat().flatMap((c) => {
    if (!c) return [];
    const t = tones[c.text], o = tones[c.on];
    return [[quoted(t.name), t.hex, quoted(o.name), o.hex, down(scoreOf(t.rgb, o.rgb, 'wcag'), 100), down(scoreOf(t.rgb, o.rgb, 'apca'), 1), c.ok ? 'pass' : 'fail'].join(',')];
  });
  return [`Text,Text HEX,Background,Background HEX,WCAG 2 ratio,APCA Lc,${goal.rule === 'wcag' ? `${needOf(goal)}:1` : `Lc ${needOf(goal)}`}`, ...lines].join('\n');
}
