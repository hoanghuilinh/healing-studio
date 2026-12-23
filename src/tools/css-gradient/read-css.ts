// Reads a gradient that somebody pastes: CSS of any age, or the classes of Tailwind. Comes only when something is pasted.
import { readAny } from '../color-converter/settings';
import { toHex, type Colour } from '../color-converter/convert';
import { MAX_STOPS, colourAt, inOrder, type Blend, type Gradient, type Shape, type Stop } from './gradient';

export interface Found { gradient: Gradient; /** What could not be kept, in words. */ notes: string[]; /** It went from corner to corner, at an angle that depends on its box. The gradient has the one of a square. */ corner?: true }
export interface Problem { problem: string }

/** The parts between commas or spaces, leaving what is in brackets whole. */
function parts(text: string, by: ',' | ' '): string[] {
  const out: string[] = [''];
  let deep = 0;
  for (const ch of text) {
    if (ch === '(') deep++;
    if (ch === ')') deep--;
    if (!deep && (by === ',' ? ch === ',' : /\s/.test(ch))) out.push(''); else out[out.length - 1] += ch;
  }
  return out.map((p) => p.trim()).filter(Boolean);
}

const TURN: Record<string, number> = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };
const degrees = (text: string) => { const m = /^([+-]?[\d.]+)(deg|grad|rad|turn)$/.exec(text) ?? (/^[+-]?0$/.test(text) ? ['', '0', 'deg'] : null); return m && Number(m[1]) * TURN[m[2]]; };
const percent = (text: string) => { const m = /^([+-]?[\d.]+)%$/.exec(text); return m ? Number(m[1]) : /^[+-]?0$/.test(text) ? 0 : null; };
const whole = (a: number) => { const v = Math.round((((a % 360) + 360) % 360) * 10) / 10; return v === 360 ? 0 : v; };

const SIDES: Record<string, [number, number]> = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
/** "to bottom right" as degrees, the way it goes in a square. */
function side(words: string[]): number | null {
  if (!words.length || words.length > 2 || !words.every((w) => Object.hasOwn(SIDES, w))) return null;
  const [x, y] = words.reduce(([a, b], w) => [a + SIDES[w][0], b + SIDES[w][1]], [0, 0]);
  return x || y ? whole((Math.atan2(x, -y) * 180) / Math.PI) : null;
}
/** "at 25% top" and the like, in percent; NaN for a length, which depends on the box. */
function centre(words: string[]): [number, number] {
  const of = (w: string): [number | null, number | null] => (w === 'left' ? [0, null] : w === 'right' ? [100, null] : w === 'top' ? [null, 0] : w === 'bottom' ? [null, 100] : [null, null]);
  if (words.length === 1) { const [x, y] = of(words[0]); return x === null && y === null && words[0] !== 'center' ? [percent(words[0]) ?? NaN, 50] : [x ?? 50, y ?? 50]; }
  const [a, b] = words, swapped = of(a)[1] !== null || of(b)[0] !== null, [h, v] = swapped ? [b, a] : [a, b];
  const one = (w: string, i: 0 | 1) => (w === 'center' ? 50 : of(w)[i] ?? percent(w) ?? NaN);
  return [one(h, 0), one(v, 1)];
}

const SPACES: Record<string, Blend> = { srgb: 'srgb', 'srgb-linear': 'srgb', 'display-p3': 'srgb', oklab: 'oklab', lab: 'oklab', oklch: 'oklch', lch: 'oklch', hsl: 'oklch', hwb: 'oklch' };
/** Colours of these kinds blend in OKLab when nothing else is said, the ones from before 2020 the classic way. */
const NEWER = /^(?:oklch|oklab|lch|lab|color)\(|^var\(--color-/;
type Raw = { hex: string; alpha: number; at: number | null; /** Not a colour: where the two beside it are half and half. */ half?: true };
const rawOf = (c: Colour, at: number | null): Raw => ({ hex: toHex({ ...c, a: 1 }), alpha: Math.round(c.a * 1000) / 10, at });

/** Places filled in as a browser does, cut to what is in sight, and no more colours than the tool holds. */
function settle(raw: Raw[], blend: Blend, notes: string[]): Stop[] {
  const all = raw.map((r) => ({ ...r }));
  all[0].at ??= 0;
  all[all.length - 1].at ??= 100;
  let most = -Infinity;
  for (const r of all) if (r.at !== null) { r.at = Math.max(r.at, most); most = r.at; }
  all.forEach((r, i) => {
    if (r.at !== null) return;
    const next = all.findIndex((x, k) => k > i && x.at !== null), from = all[i - 1].at!;
    r.at = from + (all[next].at! - from) / (next - i + 1);
  });
  // "transparent" is black that nobody sees: it takes the colour beside it, for when somebody makes it less clear.
  all.forEach((r, i) => { if (!r.alpha && !r.half && r.hex === '#000000') r.hex = (all[i - 1] ?? all[i + 1]).hex; });
  const solid = all.filter((r) => !r.half) as Stop[];
  // CSS bends the blend there; three colours follow the bend closely enough.
  all.forEach((r, i) => {
    if (!r.half) return;
    const [a, b] = [all[i - 1], all[i + 1]] as Stop[], span = b.at - a.at, half = (r.at! - a.at) / span;
    if (half <= 0 || half >= 1) return;
    for (const x of [half / 2, half, (1 + half) / 2]) solid.push({ ...colourAt({ stops: [{ ...a, at: 0 }, { ...b, at: 100 }], blend, soft: false }, 100 * x ** (Math.log(0.5) / Math.log(half))), at: a.at + x * span });
  });
  const set = { stops: inOrder(solid).map(({ hex, alpha, at }) => ({ hex, alpha, at })), blend, soft: false };
  let stops = set.stops.filter((s) => s.at >= 0 && s.at <= 100);
  if (set.stops[0].at < 0) stops.unshift(colourAt(set, 0));
  if (set.stops[set.stops.length - 1].at > 100) stops.push(colourAt(set, 100));
  if (stops.length === 1) stops = [{ ...stops[0], at: 0 }, { ...stops[0], at: 100 }];
  if (stops.length > MAX_STOPS) notes.push(`It had ${stops.length} colours. The ${MAX_STOPS} that shape it most are kept.`);
  while (stops.length > MAX_STOPS) {
    // The one that its neighbours stand in for best goes.
    const lost = stops.slice(1, -1).map((s, i) => {
      const left = colourAt({ stops: [stops[i], stops[i + 2]], blend, soft: false }, s.at), rgb = (x: Stop) => [1, 3, 5].map((k) => (parseInt(x.hex.slice(k, k + 2), 16) * x.alpha) / 100);
      return Math.hypot(...rgb(left).map((v, k) => v - rgb(s)[k]), (left.alpha - s.alpha) * 2.55) * Math.min(20, stops[i + 2].at - stops[i].at);
    });
    stops.splice(lost.indexOf(Math.min(...lost)) + 1, 1);
  }
  return stops.map((s) => ({ ...s, at: Math.round(s.at * 10) / 10 }));
}

const VARIABLE = 'It has a variable in it, such as var(--brand). Put the colour itself in its place.';
function one(shape: Shape, old: boolean, body: string): Found | Problem {
  const args = parts(body, ','), notes: string[] = [];
  const g: Gradient = { shape, angle: shape === 'linear' ? 180 : 0, x: 50, y: 50, circle: false, blend: 'srgb', soft: false, stops: [] };
  let corner = false;
  if (!args.length) return { problem: 'There are no colours in it.' };
  if (args.some((a) => NEWER.test(a))) g.blend = 'oklab';
  const head = parts(args[0], ' ');
  if (!readAny(args[0]) && !readAny(head[0])) {
    if (/var\(/.test(args[0])) return { problem: VARIABLE };
    args.shift();
    const blend = head.indexOf('in');
    if (blend >= 0) {
      const [, space] = head.splice(blend, 2);
      if (/longer|shorter|increasing|decreasing/.test(head[blend] ?? '')) { const [turn] = head.splice(blend, 2); if (turn !== 'shorter') notes.push('It goes the long way round the colour wheel. Here it takes the short way.'); }
      if (!Object.hasOwn(SPACES, space)) return { problem: `The blend "${space}" is not known.` };
      g.blend = SPACES[space];
      if (space !== g.blend) notes.push(`Blended in ${space.toUpperCase()}. The nearest here is ${g.blend === 'srgb' ? 'Classic' : g.blend === 'oklab' ? 'Even' : 'Vivid'}.`);
    }
    if (shape === 'linear') {
      const angle = head.length === 1 ? degrees(head[0]) : null, to = head[0] === 'to' ? side(head.slice(1)) : null, from = old ? side(head) : null;
      if (angle !== null) g.angle = whole(old ? 90 - angle : angle); // before 2013 angles went the other way, from the right
      else if (to !== null || from !== null) {
        g.angle = whole(to ?? from! + 180);
        corner = g.angle % 90 !== 0;
      }
      else if (head.length) return { problem: `"${args.length ? head.join(' ') : body}" is not a direction.` };
    } else {
      const at = head.indexOf('at');
      if (at >= 0) {
        const [x, y] = centre(head.splice(at).slice(1));
        if (Number.isNaN(x) || Number.isNaN(y)) notes.push('Its centre is given in px, which depends on the size of the box. It is in the middle now.');
        else if (x < 0 || x > 100 || y < 0 || y > 100) notes.push('Its centre lies outside the box. It is on the edge now.');
        const near = (v: number) => (Number.isNaN(v) ? 50 : Math.min(100, Math.max(0, Math.round(v * 10) / 10)));
        [g.x, g.y] = [near(x), near(y)];
      }
      if (shape === 'conic') { const i = head.indexOf('from'), a = i < 0 ? 0 : degrees(head[i + 1] ?? ''); if (a === null) return { problem: `"${head.join(' ')}" is not a direction.` }; g.angle = whole(a); }
      else {
        g.circle = head.includes('circle') || (head.length === 1 && /^[\d.]+(px|r?em)$/.test(head[0]));
        if (head.some((w) => !['circle', 'ellipse', 'farthest-corner'].includes(w))) notes.push('A size of its own is not kept: it reaches the farthest corner. Move the last colour to bring it in.');
      }
    }
  }
  const raw: Raw[] = [];
  let lengths = false;
  for (const arg of args) {
    const words = parts(arg, ' '), place = (w: string) => { const a = shape === 'conic' ? degrees(w) : null; return percent(w) ?? (a === null ? null : a / 3.6); };
    const isPlace = (w: string) => place(w) !== null || /^[+-]?[\d.]+(px|r?em|v[wh]|pt|ch)$/.test(w);
    const at = words.filter(isPlace), name = words.filter((w) => !isPlace(w)).join(' ');
    if (at.some((w) => place(w) === null)) lengths = true;
    if (!name && at.length === 1 && raw.length) { raw.push({ hex: '#000000', alpha: 100, at: place(at[0]), half: true }); continue; }
    const colour = readAny(name)?.colour;
    if (!colour) return { problem: /var\(/.test(name) ? VARIABLE : `"${name || arg}" is not a colour that can be read.` };
    raw.push(rawOf(colour, at[0] ? place(at[0]) : null));
    if (at[1]) raw.push(rawOf(colour, place(at[1])));
  }
  if (raw[raw.length - 1]?.half) raw.pop();
  if (!raw.length) return { problem: 'There are no colours in it.' };
  if (lengths) notes.push('Places in px depend on the size of the box. Those colours are spread evenly now.');
  return { gradient: { ...g, stops: settle(raw, g.blend, notes) }, notes, ...(corner && { corner }) };
}

const LETTERS: Record<string, string> = { t: 'top', r: 'right', b: 'bottom', l: 'left' };
/** The class that says which way it goes, as CSS says it: bg-linear-to-r/oklch, bg-conic-180, bg-radial-[at_50%_75%], bg-gradient-to-r of older versions. */
function wayOf(word: string): { shape: Shape; head: string } | null {
  const m = /^(-?)bg-(gradient|linear|radial|conic)(?:-to-([trbl]{1,2})|-(\d+)|-\[(.+?)\])?(?:\/(?:\[(.+)\]|(\w+)))?$/.exec(word);
  if (!m || (m[2] === 'gradient' && !m[3]) || (m[2] === 'linear' && !m[3] && !m[4] && !m[5])) return null;
  const [, minus, kind, to, turn, own, inside, blend] = m, spaced = (text: string) => text.replaceAll('_', ' ');
  if (own) return { shape: kind as Shape, head: spaced(own) };
  const way = to ? `to ${[...to].map((l) => LETTERS[l]).join(' ')}` : turn ? `${kind === 'conic' ? 'from ' : ''}${minus}${turn}deg` : '';
  // Version 3 blended the classic way, version 4 blends in OKLab.
  const how = kind === 'gradient' ? '' : inside ? spaced(inside) : !blend ? 'in oklab' : Object.hasOwn(SPACES, blend) ? `in ${blend}` : `in oklch ${blend} hue`;
  return { shape: kind === 'gradient' ? 'linear' : kind as Shape, head: `${way} ${how}`.trim() };
}

/** The classes of Tailwind: which way it goes, and from, via and to. */
function classes(text: string): Found | Problem | null {
  const all = text.split(/[\s"'`]+/).filter((w) => !w.includes(':')), way = all.map(wayOf).find(Boolean) ?? null;
  const named = (as: string) => all.filter((w) => w.startsWith(`${as}-`)).map((w) => w.slice(as.length + 1));
  if (way?.head.includes(',')) return one(way.shape, false, way.head); // all of it in one class
  if (!way && !(named('from').length && named('to').length)) return null;
  // Black and white stand in for its colours while the rest is read as CSS.
  const got = one(way?.shape ?? 'linear', false, `${way ? way.head && `${way.head}, ` : 'in oklab, '}#000, #fff`);
  if ('problem' in got) return got;
  const raw: Raw[] = [], { gradient: g, notes, corner } = got, own = (w: string) => w.replace(/^\[(.+)\]$/, '$1');
  let newer = false;
  for (const [i, as] of (['from', 'via', 'to'] as const).entries()) {
    const words = named(as), at = words.map((w) => percent(own(w))).find((v) => v !== null) ?? null, name = words.find((w) => percent(own(w)) === null);
    if (!name) { if (as !== 'via' && way) raw.push({ hex: '#FFFFFF', alpha: 0, at: at ?? (i ? 100 : 0) }); continue; }
    if (name.includes('(--')) return { problem: VARIABLE };
    const [, free, share] = /^(?:\[(.+?)\]|[a-z\d-]+)(?:\/\[?([\d.]+)%?\]?)?$/.exec(name) ?? [], said = (free ?? name.split('/')[0]).replaceAll('_', ' '), colour = readAny(said)?.colour;
    if (!colour) return { problem: `"${as}-${name}" is not a colour of Tailwind.` };
    if (share || NEWER.test(said) || /-\d+$/.test(said)) newer = true;
    raw.push(rawOf({ ...colour, a: share ? colour.a * (Number(share) / 100) : colour.a }, at));
  }
  if (raw.length < 2) return { problem: 'There are no colours in it.' };
  if (/\bbg-gradient-to-/.test(text)) { if (/\b(?:from|via|to)-[a-z]+-\d{2,3}\b/.test(text)) notes.push('These are the colours of Tailwind 4, a little stronger than those of version 3.'); }
  else if (newer && !/\bin [a-z]/.test(way?.head ?? 'in oklab')) g.blend = 'oklab'; // as a browser blends them when nothing is said
  return { gradient: { ...g, stops: settle(raw, g.blend, notes) }, notes, ...(corner && { corner }) };
}

/** The gradient in a piece of CSS, a style attribute or a list of Tailwind classes; why not, when there is none. */
export function readGradient(source: string): Found | Problem {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, ' ').toLowerCase().slice(0, 20_000);
  const found: { rank: number; it: Found | Problem; repeats: boolean }[] = [];
  for (const m of text.matchAll(/(-(?:webkit|moz|o|ms)-)?(repeating-)?(linear|radial|conic)-gradient\(/g)) {
    let deep = 1, end = m.index + m[0].length;
    while (end < text.length && deep) { if (text[end] === '(') deep++; if (text[end] === ')') deep--; end++; }
    const body = text.slice(m.index + m[0].length, deep ? end : end - 1).replaceAll('_', ' '); // spaces, in a class of Tailwind
    // The newest way of writing it wins: the others stand there for older browsers.
    found.push({ rank: (m[1] ? 0 : 1) + (/^[^,]*\bin [a-z]/.test(body) ? 2 : 0), it: one(m[3] as Shape, !!m[1], body), repeats: !!m[2] });
  }
  if (!found.length) {
    return classes(source) ?? { problem: 'There is no gradient in that. It looks like linear-gradient(90deg, #7C3AED, #F59E0B), or like bg-linear-to-r from-violet-600 to-amber-500.' };
  }
  const read = found.filter((f): f is typeof f & { it: Found } => 'gradient' in f.it), best = Math.max(...read.map((f) => f.rank));
  const pick = read.filter((f) => f.rank === best);
  if (!pick.length) return found[0].it;
  if (pick.length > 1) pick[0].it.notes.unshift(`There are ${pick.length} gradients in that. This is the first one.`);
  if (pick[0].repeats) pick[0].it.notes.push('It does not repeat here.');
  return pick[0].it;
}

/** All that could not be kept, for those who have no words for a corner either. */
export const lostOf = ({ gradient: { angle }, notes, corner }: Found) => (corner ? [`It went from corner to corner. It is ${angle}° now, which is the same in a square.`, ...notes] : notes);
