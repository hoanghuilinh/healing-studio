// The printed line under a signature, dotted or not, the box around it, the rules of the paper: long, straight and of one thickness. Where
// a stroke crosses one, the stroke goes on as it comes in above and goes out below.
/** A line that runs from left to right (`flat`) or from top to bottom. */
export interface Line { flat: boolean; from: number; to: number; /** Where its middle is, from place to place. */ at: Float32Array; /** Half of how thick it is, with its soft rims. */ half: number; thick: number; /** It runs along the border: the edge of a scan. */ rim: boolean }

const FAINT = 24;
/** What was followed so far: where, how thick there, and how many places were hidden under a stroke. */
interface Track { s: number[]; y: number[]; thick: number[]; long: number[]; slope: number; hidden: number }

/** The curve through a track, and which of its places lie on it: a stroke that comes in flat may have led it astray for a while. */
function curveOf({ s, y }: Track, L: number) {
  const n = s.length, from = s[0], span = Math.max(1, s[n - 1] - from), near = 0.8 + span * 0.002, off = new Float64Array(n), on: number[] = [];
  let c0 = 0, c1 = 0, c2 = 0; const at = (s: number) => { const p = ((s - from) / span) * 2 - 1; return c0 + (c1 + c2 * p) * p; };
  for (let turn = 0; turn < 5; turn++) {
    // The best c0 + c1 p + c2 p², with p from -1 to 1: what lies far from it counts less each time.
    let a0 = 1e-6 * n, a1 = 0, a2 = 0, a3 = 0, a4 = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) { const p = ((s[i] - from) / span) * 2 - 1, u = 1 / (1 + (off[i] / near) ** 4), v = u * p, w = v * p; a0 += u; a1 += v; a2 += w; a3 += w * p; a4 += w * p * p; b0 += u * y[i]; b1 += v * y[i]; b2 += w * y[i]; }
    const k = a1 / a0, l = a2 / a0, m = a2 + 1e-6 * n - k * a1, o = a3 - k * a2, q = o / m; b1 -= k * b0;
    c2 = (b2 - l * b0 - q * b1) / (a4 + 1e-6 * n - l * a2 - q * o); c1 = (b1 - o * c2) / m; c0 = (b0 - a1 * c1 - a2 * c2) / a0;
    for (let i = 0; i < n; i++) off[i] = y[i] - at(s[i]);
  }
  let sum = 0; for (let i = 0; i < n; i++) if (Math.abs(off[i]) <= near) { on.push(i); sum += off[i] ** 2; }
  return { at, near, on, span, straight: on.length >= n * 0.75 && Math.sqrt(sum / Math.max(1, on.length)) <= 0.5 + span * 0.0012 && Math.abs(c2) / span <= Math.min(0.012, (0.02 * span) / L) };
}

/** Two tracks as one. */
function joined(a: Track, b: Track): Track {
  const all: Track = { s: [], y: [], thick: [], long: [], slope: 0, hidden: a.hidden + b.hidden };
  for (let i = 0, j = 0; i < a.s.length || j < b.s.length; ) { const first = j >= b.s.length || a.s[i] <= b.s[j], t = first ? a : b, at = first ? i++ : j++; all.s.push(t.s[at]); all.y.push(t.y[at]); all.thick.push(t.thick[at]); all.long.push(t.long[at]); }
  return all;
}

/** The straight lines in a picture of ink, which says for each pixel how much ink there is. */
export function linesIn(see: Uint8Array, w: number, h: number): Line[] {
  let much = 0; for (let i = 0; i < see.length; i++) if (see[i] > FAINT) much++;
  // Ink all over is no page somebody wrote on.
  if (much > see.length * 0.4) return [];
  const found: Line[] = [], thin = Math.max(5, Math.ceil(Math.max(w, h) / 150));
  for (const flat of [true, false]) {
    const L = flat ? w : h, D = flat ? h : w, along = flat ? 1 : w, over = flat ? w : 1, blank = Math.max(6, L * 0.015), under = Math.max(10, L * 0.06);
    let open: Track[] = []; const done: Track[] = [];
    for (let s = 0; s < L; s++) {
      const runs: { y: number; thick: number; long: number; used: boolean }[] = [];
      for (let t = 0; t < D; t++) {
        let at = s * along + t * over; if (see[at] <= FAINT) continue;
        const from = t; let sum = 0, middle = 0;
        for (; t < D && see[at] > FAINT; t++, at += over) { sum += see[at]; middle += see[at] * t; }
        if (t - from <= thin) runs.push({ y: middle / sum, thick: sum / 255, long: t - from, used: false });
      }
      open = open.filter((t) => {
        const last = t.s.length - 1, y = t.y[last] + t.slope * (s - t.s[last]), off = Math.max(1.2, thin * 0.35);
        let best: (typeof runs)[number] | null = null, a = 0, b = runs.length;
        while (a < b) { const m = (a + b) >> 1; if (runs[m].y < y - off) a = m + 1; else b = m; }
        for (; a < runs.length && runs[a].y <= y + off; a++) if (!runs[a].used && (!best || Math.abs(runs[a].y - y) < Math.abs(best.y - y))) best = runs[a];
        if (best) {
          best.used = true; t.s.push(s); t.y.push(best.y); t.thick.push(best.thick); t.long.push(best.long);
          const back = Math.max(0, t.s.length - 60); if (t.s.length > 12) t.slope = (best.y - t.y[back]) / (s - t.s[back]);
          return true;
        }
        const Y = Math.round(y), hidden = Y >= 0 && Y < D && see[s * along + Y * over] > FAINT; if (hidden) t.hidden++;
        if (s - t.s[last] <= (hidden ? under : blank)) return true;
        done.push(t); return false;
      });
      for (const r of runs) if (!r.used) open.push({ s: [s], y: [r.y], thick: [r.thick], long: [r.long], slope: 0, hidden: 0 });
    }
    // One line that was broken by a wide stroke, or by a gap, goes on in another.
    const parts = [...done, ...open].filter((t) => t.s.length >= Math.max(12, L * 0.03)).sort((a, b) => b.s.length - a.s.length).slice(0, 200), used = new Set<Track>(), ends = new Map<Track, [number, number]>();
    /** Whether one part may go on in the other: neither lies far from where the other one leads to. */
    const leads = (a: Track, b: Track) => {
      const m = b.s.length, from = a.s[0], to = a.s[a.s.length - 1], long = Math.max(1, to - from); let y = ends.get(a);
      if (!y) { const { at } = curveOf(a, L); ends.set(a, (y = [at(from), at(to)])); }
      const [y0, y1] = y;
      return [0, m >> 1, m - 1].some((i) => { const s = b.s[i], past = Math.max(0, from - s, s - to); return Math.abs(b.y[i] - y0 - ((y1 - y0) * (s - from)) / long) <= 3 + long * 0.02 + past * (0.03 + 4 / long); });
    };
    for (const t of parts) {
      if (used.has(t)) continue;
      let all = t;
      for (const q of parts) {
        if (q === t || used.has(q) || !leads(all, q)) continue;
        const both = joined(all, q), c = curveOf(both, L), lies = (t: Track) => t.s.filter((s, i) => Math.abs(t.y[i] - c.at(s)) <= c.near).length > t.s.length * 0.7; if (c.straight && lies(q) && lies(all)) { all = both; used.add(q); }
      }
      const { at, on, span, straight } = curveOf(all, L), many = on.length; if (!straight || many < L * 0.2) continue;
      // A pen's stroke swells and thins out; a printed line does not, unless it is made of dots.
      const thick = on.map((i) => all.thick[i]).sort((a, b) => a - b), mean = thick.reduce((a, b) => a + b, 0) / many, swell = thick[Math.floor(many * 0.8)] - thick[Math.floor(many * 0.2)], holes = on.map((i, k) => (k ? all.s[i] - all.s[on[k - 1]] : 1)).filter((n) => n > 1);
      const dots = 1 - (many + all.hidden) / span > 0.2 && holes.length > 7 && Math.max(...holes) < L * 0.06;
      if (many < span * (dots ? 0.25 : 0.5) || (many < span * 0.5 && all.hidden > span * 0.15) || swell > (dots ? Math.max(1.2, mean) : Math.max(0.8, mean * 0.3))) continue;
      used.add(t);
      // Its middle at each place: between those that were seen it goes straight on, and small steps are evened out.
      const S = on.map((i) => all.s[i]), Y = on.map((i) => all.y[i]), from = S[0], to = S[many - 1], raw = new Float32Array(to - from + 1), line = new Float32Array(to - from + 1), k = Math.max(2, Math.round(span * 0.008));
      for (let i = 0; i < many; i++) { const a = S[i], b = S[i + 1] ?? a + 1; for (let s = a; s < b && s <= to; s++) raw[s - from] = Y[i] + ((Y[i + 1] ?? Y[i]) - Y[i]) * ((s - a) / (b - a)); }
      for (let i = 0; i < raw.length; i++) { let sum = 0, all = 0; for (let j = Math.max(0, i - k); j <= Math.min(raw.length - 1, i + k); j++) { sum += raw[j] - at(j + from); all++; } line[i] = at(i + from) + sum / all; }
      const long = on.map((i) => all.long[i]).sort((a, b) => a - b)[Math.floor(many * 0.8)];
      found.push({ flat, from, to, at: line, half: long / 2 + 1, thick: thick[many >> 1], rim: line.every((y) => Math.min(y, D - y) < Math.max(3, D * 0.012)) });
    }
  }
  return printed(found, see, w, h);
}

/** Those lines that no pen drew. */
function printed(all: Line[], see: Uint8Array, w: number, h: number): Line[] {
  const slope = ({ at }: Line) => (at[at.length - 1] - at[0]) / at.length, level = all.filter((l) => l.rim || Math.abs(slope(l)) < 0.2), near = Math.max(6, Math.max(w, h) * 0.03);
  // How wide the ink is, and how much of it is above a line that is the only one.
  const columns = new Float64Array(w); let sum = 0, over = 0; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (see[i] > FAINT) { columns[x] += see[i]; sum += see[i]; }
  const edge = (from: number, by: number) => { let x = from, left = sum * 0.02; while (x > 0 && x < w - 1 && (left -= columns[x]) > 0) x += by; return x; }, wide = edge(w - 1, -1) - edge(0, 1);
  // Printed lines are of one thickness.
  const own = level.filter((l) => l.flat && !l.rim && l.to - l.from > wide * 0.3).sort((a, b) => b.to - b.from - a.to + a.from), only = own.filter((l) => Math.abs(l.thick - own[0].thick) <= Math.max(0.8, own[0].thick * 0.5)), flats = [...level.filter((l) => l.flat && l.rim), ...only];
  if (only.length === 1) {
    // The bar of a "T" has all the rest below it.
    const [{ from, to, at, half }] = only; let rest = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (see[i] > FAINT) { const off = y - at[Math.max(0, Math.min(to - from, x - from))]; if (Math.abs(off) > half + 1) { rest += see[i]; if (off < 0) over += see[i]; } }
    if (over < rest * 0.15) flats.splice(flats.indexOf(only[0]), 1);
  }
  // By itself an upright one is a stroke, as in an "l". Printed ones go from border to border, or from one line to the next, as in a box.
  const meets = (x: number, y: number) => y < near || y > h - near || flats.some((l) => x > l.from - near && x < l.to + near && Math.abs(l.at[Math.max(0, Math.min(l.at.length - 1, Math.round(x) - l.from))] - y) < near);
  return [...flats, ...level.filter((l) => !l.flat && (l.rim || (meets(l.at[0], l.from) && meets(l.at[l.at.length - 1], l.to) && only.every((f) => Math.abs(slope(f) + slope(l)) < 0.06))))];
}

/** Takes a line out, and lets the strokes that cross it stay. */
export function takeLine(see: Uint8Array, w: number, h: number, { flat, from, to, at, half, thick }: Line) {
  const L = flat ? w : h, D = flat ? h : w, along = flat ? 1 : w, over = flat ? w : 1, rows = Math.ceil(half * 2) + 1, more = Math.ceil(half) + 2, s0 = Math.max(0, from - more), s1 = Math.min(L, to + more + 1), many = s1 - s0;
  const first = (s: number) => Math.round(at[Math.max(0, Math.min(at.length - 1, s - from))] - (rows - 1) / 2), value = (s: number, t: number) => (t >= 0 && t < D ? see[s * along + t * over] : 0);
  /** Where strokes come to the line, or leave it. */
  const strokes = (beyond: number) => {
    const all: [number, number][] = [];
    for (let s = s0, a = -1; s <= s1; s++) { const on = s < s1 && value(s, first(s) + beyond) > 70; if (on && a < 0) a = s; if (!on && a >= 0) { all.push([a, s]); a = -1; } }
    return all;
  };
  const above = strokes(-1), below = strokes(rows), kept = new Uint8Array(many * rows), pairs: [number, [number, number], [number, number]][] = [];
  for (const a of above) for (const b of below) { const off = Math.abs(a[0] + a[1] - b[0] - b[1]) / 2; if (off <= rows * 1.6 + Math.max(a[1] - a[0], b[1] - b[0]) * 1.2) pairs.push([off, a, b]); }
  const taken = new Set<[number, number]>();
  for (const [, a, b] of pairs.sort((x, y) => x[0] - y[0])) {
    if (taken.has(a) || taken.has(b)) continue;
    taken.add(a); taken.add(b);
    for (let r = 0; r < rows; r++) {
      const f = (r + 1) / (rows + 1), x0 = a[0] + (b[0] - a[0]) * f, x1 = a[1] + (b[1] - a[1]) * f;
      for (let s = Math.max(s0, Math.floor(x0)); s < Math.min(s1, Math.ceil(x1)); s++) { const cover = Math.min(s + 1, x1) - Math.max(s, x0), i = (s - s0) * rows + r; if (cover > 0) kept[i] = Math.max(kept[i], Math.min(value(s, first(s) + r), 255 * cover)); }
    }
  }
  // A stroke that turns in the line, as the foot of a "u", or ends there: where there is more ink than in the line alone, it stays.
  const left = [...above, ...below].filter((a) => !taken.has(a)), richer = (s: number) => {
    let sum = 0; const middle = first(s) + (rows >> 1);
    for (let t = middle; t > middle - rows * 3 && value(s, t) > FAINT; t--) sum += value(s, t);
    for (let t = middle + 1; t < middle + rows * 3 && value(s, t) > FAINT; t++) sum += value(s, t);
    return sum / 255 > thick + Math.max(0.7, thick * 0.35);
  };
  const crossed = new Uint8Array(many); for (const [, a, b] of pairs) if (taken.has(a) && taken.has(b)) for (let s = Math.max(s0, Math.min(a[0], b[0]) - 1); s < Math.min(s1, Math.max(a[1], b[1]) + 1); s++) crossed[s - s0] = 1;
  for (const [a, b] of left) {
    const all = (s: number) => { if (s < s0 || s >= s1 || crossed[s - s0] || !richer(s)) return false; for (let r = 0; r < rows; r++) kept[(s - s0) * rows + r] = Math.max(kept[(s - s0) * rows + r], value(s, first(s) + r)); return true; };
    for (let s = a; s < b; s++) all(s);
    for (let s = b; all(s); s++); for (let s = a - 1; all(s); s--);
  }
  for (let s = s0; s < s1; s++) for (let r = 0; r < rows; r++) { const t = first(s) + r; if (t >= 0 && t < D) see[s * along + t * over] = kept[(s - s0) * rows + r]; }
}
