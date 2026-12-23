// The outline of a shape as an SVG writes it, turned into the four things that a printer knows: go there, a line, a curve, close it.
export type Step = ['M' | 'L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];

/** A part of an ellipse as curves, a quarter each at most (SVG 2, appendix B.2.4). */
function arc(x1: number, y1: number, rx: number, ry: number, turn: number, large: boolean, sweep: boolean, x2: number, y2: number): Step[] {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [['L', x2, y2]];
  const phi = (turn * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, x = cos * dx + sin * dy, y = cos * dy - sin * dx;
  // One that is too small to reach from one end to the other grows until it does.
  const grow = Math.max(1, Math.hypot(x / rx, y / ry)), a = Math.abs(rx) * grow, b = Math.abs(ry) * grow, off = a * a * y * y + b * b * x * x;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (a * a * b * b - off) / off)), cx = (k * a * y) / b, cy = (-k * b * x) / a;
  const mx = cos * cx - sin * cy + (x1 + x2) / 2, my = sin * cx + cos * cy + (y1 + y2) / 2, from = Math.atan2((y - cy) / b, (x - cx) / a);
  let way = Math.atan2((-y - cy) / b, (-x - cx) / a) - from;
  if (sweep && way < 0) way += 2 * Math.PI; else if (!sweep && way > 0) way -= 2 * Math.PI;
  const many = Math.max(1, Math.ceil(Math.abs(way) / (Math.PI / 2) - 1e-6)), t = way / many, h = (4 / 3) * Math.tan(t / 4);
  const at = (u: number, v: number): [number, number] => [mx + cos * a * u - sin * b * v, my + sin * a * u + cos * b * v];
  return Array.from({ length: many }, (_, i) => {
    const p = from + t * i, q = p + t, [c1, s1, c2, s2] = [Math.cos(p), Math.sin(p), Math.cos(q), Math.sin(q)];
    return ['C', ...at(c1 - h * s1, s1 + h * c1), ...at(c2 + h * s2, s2 - h * c2), ...(i === many - 1 ? [x2, y2] : at(c2, s2))] as Step;
  });
}

const TAKES: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const NUMBER = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
/** The numbers after a letter. The two flags of an arc may stand right against each other and against what follows. */
function numbersOf(text: string, arcs: boolean): number[] {
  if (!arcs) return (text.match(NUMBER) ?? []).map(Number);
  const out: number[] = [], next = new RegExp(NUMBER.source, 'iy');
  for (let at = 0; ;) {
    while (/[\s,]/.test(text[at] ?? '')) at++;
    if (at >= text.length) return out;
    next.lastIndex = at;
    const word = [3, 4].includes(out.length % 7) ? text[at] : next.exec(text)?.[0];
    if (!word) return out;
    out.push(Number(word));
    at += word.length;
  }
}

export function stepsOf(path: string): Step[] {
  const out: Step[] = [];
  // Where it is, where this outline began, and the last handle, with the letter it came from.
  let x = 0, y = 0, sx = 0, sy = 0, hx = 0, hy = 0, before = '';
  for (const [, letter, rest] of path.matchAll(/([a-df-z])([^a-df-z]*)/gi)) {
    const big = letter.toUpperCase(), away = letter !== big, many = TAKES[big], n = numbersOf(rest, big === 'A');
    if (big === 'Z') { out.push(['Z']); x = sx; y = sy; before = big; }
    for (let i = 0; many && i + many <= n.length; i += many) {
      const v = n.slice(i, i + many), ox = away ? x : 0, oy = away ? y : 0;
      if (big === 'M' || big === 'L') {
        x = v[0] + ox; y = v[1] + oy;
        // More pairs behind the first one are lines.
        if (big === 'M' && !i) { out.push(['M', x, y]); sx = x; sy = y; } else out.push(['L', x, y]);
      } else if (big === 'H') out.push(['L', x = v[0] + ox, y]);
      else if (big === 'V') out.push(['L', x, y = v[0] + oy]);
      else if (big === 'A') { const ex = v[5] + ox, ey = v[6] + oy; out.push(...arc(x, y, v[0], v[1], v[2], v[3] === 1, v[4] === 1, ex, ey)); x = ex; y = ey; }
      else {
        // One without its first handle goes on as the curve before it ended.
        const goes = big === 'S' ? 'CS' : big === 'T' ? 'QT' : '', first = goes.includes(before) && before ? [2 * x - hx, 2 * y - hy] : [x, y], p = [...(goes ? first : []), ...v.map((w, k) => w + (k % 2 ? oy : ox))], [ex, ey] = p.slice(-2);
        if (p.length === 6) out.push(['C', p[0], p[1], p[2], p[3], ex, ey]);
        else out.push(['C', x + (2 / 3) * (p[0] - x), y + (2 / 3) * (p[1] - y), ex + (2 / 3) * (p[0] - ex), ey + (2 / 3) * (p[1] - ey), ex, ey]);
        [hx, hy] = p.slice(-4, -2);
        x = ex; y = ey;
      }
      before = big;
    }
  }
  return out;
}
