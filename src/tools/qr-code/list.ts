// Many codes at once: a list, as it is typed or as it comes out of a spreadsheet.
import { linkOf } from './words';

export interface Entry { name: string; /** What goes into the code. */ text: string; link: boolean }
export interface List {
  entries: Entry[];
  /** What was left out, and why, for the person. */
  notes: string[];
}
/** As many as this at once: more takes minutes, and a browser may run out of room. */
export const MOST_CODES = 1000;

/** Something a phone opens: an address with its https:// or one that ends like a domain. */
const isLink = (s: string) => /^[a-z][a-z\d+.-]*:\/\/\S+$/i.test(s) || /^(mailto|tel|sms):\S+$/i.test(s) || /^([a-z\d-]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(s);

/** The cells of a line. A comma in a link is part of it, unless the line comes from a file that puts quotes around such cells. */
function cellsOf(line: string): string[] {
  if (line.includes('\t')) return line.split('\t').map((c) => c.trim().replace(/^"([\s\S]*)"$/, '$1').replace(/""/g, '"'));
  if (/(^|[,;])\s*"/.test(line)) return [...line.matchAll(/(?:^|[,;])\s*(?:"((?:[^"]|"")*)"|([^,;]*))/g)].map((m) => (m[1]?.replace(/""/g, '"') ?? m[2]).trim());
  const last = /^(.*?)\s*[,;]\s*([a-z][a-z\d+.-]*:\/\/\S+)$/i.exec(line), first = /^([a-z][a-z\d+.-]*:\/\/\S+?)\s*[,;]\s+(.+)$/i.exec(line);
  if (last) return [last[1], last[2]];
  if (first) return [first[1], first[2]];
  // Without a link in it a comma is one: "Hello, world" is a text and not a name for one.
  const parts = /^\S+:\/\//.test(line) ? [line] : line.split(/\s*[,;]\s*/);
  return parts.some(isLink) ? parts : [line];
}
const RANGE = /\{(\d{1,9})(?:-|\.\.)(\d{1,9})\}/g;
/** {1-40} stands for forty lines, {001-040} for forty with three digits each. More than one on a line go up together. */
function* spread(line: string, notes: Set<string>): Generator<string> {
  const ranges = [...line.matchAll(RANGE)].map((m) => ({ from: Number(m[1]), count: Number(m[2]) - Number(m[1]) + 1, digits: /^0\d/.test(m[1]) ? m[1].length : 0 }));
  if (!ranges.length) { yield line; return; }
  if (ranges.some((r) => r.count < 1)) { notes.add(`The numbers in ${line.match(RANGE)![0]} go down. Write the smaller one first.`); return; }
  if (new Set(ranges.map((r) => r.count)).size > 1) notes.add('Two groups of numbers on one line have different lengths. The shorter one decides.');
  for (let i = 0; i < Math.min(...ranges.map((r) => r.count)); i++) { let at = 0; yield line.replace(RANGE, () => { const r = ranges[at++]; return String(r.from + i).padStart(r.digits, '0'); }); }
}

/** `text` as typed, pasted or read from a file. */
export function listOf(text: string): List {
  // In a sheet a cell may have lines of its own: between its quotes they begin no new row.
  const rows = text.replace(/^\ufeff/, '').replace(/(?<=^|[,;\t\n])"(?:[^"]|"")*"(?=[,;\t\r\n]|$)/g, (cell) => cell.replace(/\s*\n\s*/g, ' '));
  const lines = rows.split(/\r?\n/).map((l) => l.trim()).filter(Boolean), notes = new Set<string>(), entries: Entry[] = [];
  const read = (line: string) => { const cells = cellsOf(line).filter(Boolean), at = cells.findIndex(isLink); return { cells, at }; };
  // The names of the columns are none of the codes.
  const heads = lines.length > 1 && /[^,;\t][,;\t]./.test(lines[0]) && read(lines[0]).at < 0 && read(lines[1]).at >= 0 && read(lines[1]).cells.length > 1;
  if (heads) notes.add('The first line names the columns, so it is left out.');
  for (const line of heads ? lines.slice(1) : lines) for (const one of spread(line, notes)) {
    if (entries.length === MOST_CODES) { notes.add(`Only the first ${MOST_CODES.toLocaleString('en-US')} are made. Do the rest in a second list.`); break; }
    const { cells, at } = read(one);
    if (!cells.length) continue;
    const link = at >= 0 ? linkOf(cells[at]) : null, name = cells.find((_, i) => i !== at);
    if (link) entries.push({ name: name ?? link.says, text: link.href, link: true });
    else entries.push({ name: cells[0], text: cells[cells.length - 1], link: false });
  }
  return { entries, notes: [...notes] };
}

/** Names for the files: no two alike, and safe on every system. */
export function filesOf(entries: Entry[], slug: (name: string) => string): string[] {
  const used = new Set<string>(), times = new Map<string, number>();
  return entries.map(({ name }) => {
    const base = slug(name).slice(0, 60).replace(/-$/, '') || 'code';
    let n = times.get(base) ?? 1, file = n > 1 ? `${base}-${n}` : base;
    while (used.has(file)) file = `${base}-${++n}`;
    used.add(file);
    times.set(base, n + 1);
    return file;
  });
}
/** The list as a table for a spreadsheet, with the file each code is in. */
export function tableOf(entries: Entry[], files: string[], end: string): string {
  const cell = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return `\ufeff${[['Name', 'Content', 'File'], ...entries.map((e, i) => [e.name, e.text, `${files[i]}.${end}`])].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}
