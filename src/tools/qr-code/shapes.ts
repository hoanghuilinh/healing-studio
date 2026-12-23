// The shapes a code is drawn with: its squares in seven ways, and the three corner marks. One square is one unit.

/** `joined`: neighbours run into each other. `liquid`: inner corners are round as well. `single`: each square by itself. */
export type Body = 'joined' | 'liquid' | 'single' | 'rows' | 'columns' | 'diamond' | 'star';
/** The corners of a mark, from its outer corner on, clockwise: 0 is sharp, 1 as round as can be. */
export type Corners = readonly [number, number, number, number];

const say = (v: number) => { const t = String(Math.round(v * 100) / 100); return t.replace(/^(-?)0\./, '$1.'); };
/** Numbers of a path one after another, with a space only where one is needed. */
const all = (...v: number[]) => v.map(say).reduce((t, n) => t + (t && !n.startsWith('-') ? ' ' : '') + n, '');

/** A box with corners of its own each (from the top left on). The other way round it is a hole. */
export function box(x: number, y: number, w: number, h: number, r: readonly number[], hole = false): string {
  const [a, b, c, d] = r, turn = hole ? 0 : 1, arc = (k: number, dx: number, dy: number) => (k ? `a${all(k, k)} 0 0 ${turn} ${all(dx, dy)}` : ''), line = (way: 'h' | 'v', by: number) => (Math.abs(by) > 1e-9 ? way + say(by) : '');
  if (w === h && r.every((k) => Math.abs(k - w / 2) < 1e-9)) return `M${all(x + a, y)}${[w, -w].map((by) => `a${all(a, a)} 0 0 ${turn} ${all(0, by)}`).join('')}z`;
  if (!hole) return `M${all(x + a, y)}${line('h', w - a - b)}${arc(b, b, b)}${line('v', h - b - c)}${arc(c, -c, c)}${line('h', c + d - w)}${arc(d, -d, -d)}${line('v', d + a - h)}${arc(a, a, -a)}z`;
  return `M${all(x + a, y)}${arc(a, -a, a)}${line('v', h - a - d)}${arc(d, d, d)}${line('h', w - d - c)}${arc(c, c, -c)}${line('v', c + b - h)}${arc(b, -b, -b)}z`;
}

/** The outline of what touches, `out` round at its corners and `inn` round where it bends in. Squares that only meet at a corner stay apart. */
function outline(on: (x: number, y: number) => boolean, size: number, out: number, inn: number): string {
  // Edges with the dark side on their right, by where they start: to the right, down, left and up.
  const n = size + 1, edges = new Uint8Array(n * n), step = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (on(x, y)) {
    if (!on(x, y - 1)) edges[y * n + x] |= 1;
    if (!on(x + 1, y)) edges[y * n + x + 1] |= 2;
    if (!on(x, y + 1)) edges[(y + 1) * n + x + 1] |= 4;
    if (!on(x - 1, y)) edges[(y + 1) * n + x] |= 8;
  }
  let path = '';
  for (let start = 0; start < n * n; start++) {
    while (edges[start] & 1) {
      // Every outline has an edge to the right that begins at a corner: the search goes row by row.
      let x = start % n, y = Math.floor(start / n), to = 0;
      const corners: { x: number; y: number; from: number; to: number }[] = [];
      do {
        edges[y * n + x] &= ~(1 << to);
        x += step[to][0]; y += step[to][1];
        const here = edges[y * n + x], next = [1, 0, 3].map((t) => (to + t) % 4).find((t) => here & (1 << t)) ?? 0;
        if (next !== to) corners.push({ x, y, from: to, to: next });
        to = next;
      } while (y * n + x !== start || to !== 0 || edges[start] & 1 && corners.length === 0);
      path += corners.map((c, i) => {
        const right = (c.to - c.from + 4) % 4 === 1, r = right ? out : inn, [ax, ay] = step[c.from], [bx, by] = step[c.to], last = corners[(i + corners.length - 1) % corners.length];
        const before = (last.to - last.from + 4) % 4 === 1 ? out : inn, way = Math.abs(c.x - last.x) + Math.abs(c.y - last.y) - before - r;
        const line = i === 0 ? `M${all(c.x - ax * r, c.y - ay * r)}` : way > 1e-9 ? (ax ? `h${say(ax * way)}` : `v${say(ay * way)}`) : '';
        return line + (r ? `a${all(r, r)} 0 0 ${right ? 1 : 0} ${all((ax + bx) * r, (ay + by) * r)}` : '');
      }).join('') + 'z';
    }
  }
  return path;
}

/** The squares as one path. `round`: how round its corners are, `size`: how much of its square one fills. */
export function bodyPath(on: (x: number, y: number) => boolean, side: number, body: Body, round: number, size: number): string {
  if (body === 'joined' || body === 'liquid') return outline(on, side, round / 2, body === 'liquid' ? round / 2 : 0);
  const gap = (1 - size) / 2, r = (size / 2) * round, parts: string[] = [];
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) if (on(x, y)) {
    if (body === 'rows' || body === 'columns') {
      const [dx, dy] = body === 'rows' ? [1, 0] : [0, 1];
      if (on(x - dx, y - dy)) continue;
      let many = 1;
      while (on(x + dx * many, y + dy * many)) many++;
      parts.push(box(x + gap, y + gap, dx ? many - gap * 2 : size, dy ? many - gap * 2 : size, [r, r, r, r]));
    } else if (body === 'single') parts.push(box(x + gap, y + gap, size, size, [r, r, r, r]));
    else if (body === 'diamond') parts.push(`M${all(x + 0.5, y + 0.5 - 0.5 * size)}l${all(size / 2, size / 2)}l${all(-size / 2, size / 2)}l${all(-size / 2, -size / 2)}z`);
    else {
      const at = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, far = (i % 2 ? 0.27 : 0.56) * size; return [x + 0.5 + Math.sin(a) * far, y + 0.53 - Math.cos(a) * far]; });
      parts.push(`M${at.map(([a, b]) => all(a, b)).join('L')}z`);
    }
  }
  return parts.join('');
}

/** Squares as squares, by their place in the rows: for a code of which only that is shown. */
export const plainPath = (size: number, on: (at: number) => boolean) => bodyPath((x, y) => x >= 0 && y >= 0 && x < size && y < size && on(y * size + x), size, 'joined', 0, 1);

/** How the four corners of a mark lie when it is turned to stand at the top left, the top right and the bottom left. */
const TURNED = [[0, 1, 2, 3], [1, 0, 3, 2], [3, 2, 1, 0]];
/** The frame of a mark, one unit wide, and its middle. `at`: 0 to 2, from the top left on. */
export function markPaths(side: number, at: number, frame: Corners, middle: Corners): { frame: string; middle: string } {
  const x = at === 1 ? side - 7 : 0, y = at === 2 ? side - 7 : 0, turn = (c: Corners, k: number) => TURNED[at].map((i) => c[i] * k), outer = turn(frame, 3.5);
  return {
    frame: box(x, y, 7, 7, outer) + box(x + 1, y + 1, 5, 5, outer.map((r) => Math.max(0, r - 1)), true),
    middle: box(x + 2, y + 2, 3, 3, turn(middle, 1.5)),
  };
}
