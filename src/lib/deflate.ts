// Packs bytes as every PNG and ZIP reader expects (RFC 1950 and 1951), but tries harder than browsers do: at each place it knows every
// earlier copy, takes the cheapest way through them, and then once more with what each word turned out to cost.

/** Lengths of the codes by how often each word comes: the shortest whole, and none longer than `most`. */
export function lengthsOf(count: ArrayLike<number>, most: number): Uint8Array {
  const out = new Uint8Array(count.length), used: number[] = [];
  for (let i = 0; i < count.length; i++) if (count[i]) used.push(i);
  if (used.length < 2) { for (const i of used) out[i] = 1; return out; }
  used.sort((a, b) => count[a] - count[b] || a - b);
  // The two rarest are joined, again and again. Both rows are in order, so the rarest stand in front.
  const n = used.length, sum = new Float64Array(n * 2), up = new Int32Array(n * 2), many = new Array<number>(Math.max(n, most) + 2).fill(0);
  used.forEach((i, k) => { sum[k] = count[i]; });
  for (let k = 0, j = n, made = n; made < 2 * n - 1; made++) for (let turn = 0; turn < 2; turn++) { const at = k < n && (j >= made || sum[k] <= sum[j]) ? k++ : j++; sum[made] += sum[at]; up[at] = made; }
  const deep = new Int32Array(n * 2);
  for (let i = 2 * n - 3; i >= 0; i--) { deep[i] = deep[up[i]] + 1; if (i < n) many[Math.min(deep[i], most)]++; }
  // Those that would be too long are cut, and a shorter one gives way for each.
  let full = 0;
  for (let l = 1; l <= most; l++) full += many[l] * 2 ** (most - l);
  for (; full > 2 ** most; full--) { many[most]--; for (let l = most - 1; l; l--) if (many[l]) { many[l]--; many[l + 1] += 2; break; } }
  for (let l = most, k = 0; l; l--) for (let i = 0; i < many[l]; i++) out[used[k++]] = l;
  return out;
}

/* ---------- the words of the format ---------- */

/** Which word says a length (3 to 258) or a distance (1 to 32768), how many bits follow it, and where it begins. */
const LONG = new Uint8Array(259), LONG_MORE = new Uint8Array(29), LONG_FROM = new Uint16Array(29), FAR = new Uint8Array(512), FAR_MORE = new Uint8Array(30), FAR_FROM = new Uint16Array(30);
for (let w = 0, at = 3; w < 28; w++) { LONG_MORE[w] = w < 8 ? 0 : (w >> 2) - 1; LONG_FROM[w] = at; for (let i = 0; i < 1 << LONG_MORE[w]; i++) LONG[at++] = w; }
LONG[258] = 28; LONG_FROM[28] = 258; LONG_MORE[28] = 0;
for (let w = 0, at = 1; w < 30; w++) { FAR_MORE[w] = w < 4 ? 0 : (w >> 1) - 1; FAR_FROM[w] = at; for (let i = 0; i < 1 << FAR_MORE[w]; i++, at++) { if (at <= 256) FAR[at - 1] = w; else FAR[256 + ((at - 1) >> 7)] = w; } }
const farOf = (d: number) => (d <= 256 ? FAR[d - 1] : FAR[256 + ((d - 1) >> 7)]);
/** The order in which the lengths of the codes for lengths of codes stand. */
const ROW = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const END = 256, WINDOW = 32768;

/** Codes as they go into the file: from the last bit to the first. */
function codesOf(long: Uint8Array): Uint16Array {
  const out = new Uint16Array(long.length);
  for (let l = 1, code = 0; l < 16; l++, code <<= 1) for (let i = 0; i < long.length; i++) if (long[i] === l) { let v = code++, back = 0; for (let k = 0; k < l; k++, v >>= 1) back = (back << 1) | (v & 1); out[i] = back; }
  return out;
}
class Bits {
  b: Uint8Array; n = 0; hold = 0; many = 0;
  constructor(room: number) { this.b = new Uint8Array(room); }
  /** At most 16 at a time. */
  put(v: number, many: number) {
    this.hold |= v << this.many; this.many += many;
    if (this.n + 4 > this.b.length) { const more = new Uint8Array(this.b.length * 2 + 64); more.set(this.b); this.b = more; }
    while (this.many >= 8) { this.b[this.n++] = this.hold & 255; this.hold >>>= 8; this.many -= 8; }
  }
  flush() { if (this.many) this.put(0, 8 - this.many); }
}

/* ---------- what stands in front of a block ---------- */

/** The lengths of both sets of codes in a row, with words for repeats. */
function told(a: Uint8Array, b: Uint8Array) {
  let na = 286, nb = 30;
  while (na > 257 && !a[na - 1]) na--;
  while (nb > 1 && !b[nb - 1]) nb--;
  const all = [...a.subarray(0, na), ...b.subarray(0, nb)], words: [number, number, number][] = [], count = new Uint32Array(19), say = (w: number, v = 0, many = 0) => { words.push([w, v, many]); count[w]++; };
  for (let i = 0, j; i < all.length; i = j) {
    for (j = i + 1; j < all.length && all[j] === all[i];) j++;
    let left = j - i;
    if (!all[i]) { while (left > 10) { const k = Math.min(left, 138); say(18, k - 11, 7); left -= k; } if (left > 2) { say(17, left - 3, 3); left = 0; } } else if (left > 3) { say(all[i]); left--; while (left > 2) { const k = left === 7 || left === 8 ? left - 3 : Math.min(left, 6); say(16, k - 3, 2); left -= k; } }
    while (left-- > 0) say(all[i]);
  }
  const long = lengthsOf(count, 7);
  let n = 19;
  while (n > 4 && !long[ROW[n - 1]]) n--;
  return { na, nb, n, words, long, bits: 14 + n * 3 + words.reduce((s, [w, , many]) => s + long[w] + many, 0) };
}

/* ---------- the way through ---------- */

/** Bits for each word, in sixteenths. */
interface Costs { byte: Uint16Array; long: Uint16Array; far: Uint16Array }
const PART = 16;
function costsOf(words: Uint32Array, far: Uint32Array): Costs {
  const bits = (count: Uint32Array, none: number) => { let sum = 0; for (const c of count) sum += c; return Float64Array.from(count, (c) => (c ? Math.max(0.5, Math.log2(sum / c)) : none)); };
  const w = bits(words, 13), f = bits(far, 9), byte = new Uint16Array(256), long = new Uint16Array(259), away = new Uint16Array(30);
  for (let i = 0; i < 256; i++) byte[i] = w[i] * PART;
  for (let l = 3; l < 259; l++) long[l] = (w[257 + LONG[l]] + LONG_MORE[LONG[l]]) * PART;
  for (let i = 0; i < 30; i++) away[i] = (f[i] + FAR_MORE[i]) * PART;
  return { byte, long, far: away };
}

/** How many bits a block takes with codes of its own, from how often each word comes in it. */
function sizeOf(count: Uint32Array): number {
  let bits = 0, a = 0, b = 0, used = 0;
  for (let i = 0; i < 286; i++) a += count[i];
  for (let i = 286; i < 316; i++) b += count[i];
  for (let i = 0; i < 316; i++) { const c = count[i]; if (c) { used++; bits += c * Math.log2((i < 286 ? a : b) / c); } }
  return bits + used * 3.2 + 90;
}

export interface Effort { /** How many earlier copies are looked at for each place. */ depth?: number; /** How often the way is looked for again. */ turns?: number; /** Bytes in a row of a picture: what stands above is always looked at. */ row?: number; rows?: number }

/** `data` as a zlib stream. */
export function deflate(data: Uint8Array, { depth = 48, turns = 3, row = 0, rows = 1 }: Effort = {}): Uint8Array {
  const size = data.length, out = new Bits((size >> 2) + 256), PIECE = 1 << 20;
  out.put(0x78, 8); out.put(0xda, 8);
  // From each place on, how often its byte is repeated: plain areas are then passed in one step.
  const same = new Uint16Array(size);
  for (let i = size - 1; i >= 0; i--) same[i] = i + 1 < size && data[i] === data[i + 1] ? Math.min(65535, same[i + 1] + 1) : 1;
  // Earlier places by their first bytes: the last one with the same three, and a tree of all with the same four, in the order of what follows.
  const three = new Int32Array(1 << 15).fill(-1), four = new Int32Array(1 << 16).fill(-1), tree = new Int32Array(WINDOW * 2).fill(-1);
  let pool = new Uint32Array(1 << 20), pooled = 0;
  /** How many bytes are the same from two places on, when the first `l` are. */
  const alike = (a: number, b: number, l: number, most: number): number => {
    while (l < most && data[a + l] === data[b + l]) { const r = same[b + l]; if (r < 5) { l++; continue; } const q = same[a + l]; if (q === r) { l += r; continue; } l += q < r ? q : r; break; }
    return l > most ? most : l;
  };
  /** Puts a place into the tree, and into the pool every longer copy that comes by, the nearest of each length. Says the longest. */
  const look = (at: number, most: number, keep: boolean): number => {
    if (most < 3) return 0;
    const a = data[at], b = data[at + 1], c = data[at + 2], k3 = ((a << 10) ^ (b << 5) ^ c) & 32767, first = at - WINDOW + 1, had = three[k3];
    let best = 0;
    if (keep && had >= 0 && had >= first && data[had] === a && data[had + 1] === b && data[had + 2] === c) { best = 3; pool[pooled++] = (3 << 16) | (at - had); }
    three[k3] = at;
    if (most < 4) return best;
    const k4 = Math.imul(a | (b << 8) | (c << 16) | (data[at + 3] << 24), 0x9e3779b1) >>> 16;
    // Two ends wait for the next place: one for those whose bytes come before these, one for those after.
    let node = four[k4], before = (at & 32767) * 2, after = before + 1, short = 0, long = 0, l = 0, left = depth;
    four[k4] = at;
    while (node >= 0 && node >= first && left--) {
      l = alike(node, at, l, most);
      const i = (node & 32767) * 2;
      if (l > best) { best = l; if (keep) pool[pooled++] = (l << 16) | (at - node); }
      if (l >= most) { tree[before] = tree[i]; tree[after] = tree[i + 1]; return best; }
      if (data[node + l] < data[at + l]) { tree[before] = node; before = i + 1; node = tree[before]; short = l; if (long < l) l = long; } else { tree[after] = node; after = i; node = tree[after]; long = l; if (short < l) l = short; }
    }
    tree[before] = tree[after] = -1;
    return best;
  };
  for (let from = 0; from < size || !from;) {
    const to = Math.min(size, from + PIECE), n = to - from, start = new Uint32Array(n + 1);
    pooled = 0;
    for (let at = from; at < to;) {
      if (pooled + 300 > pool.length) { const larger = new Uint32Array(pool.length * 2); larger.set(pool); pool = larger; }
      start[at - from] = pooled;
      const most = Math.min(258, size - at);
      let l = look(at, most, true);
      if (row) for (let r = 1; r <= rows && l < most; r++) {
        const had = at - row * r;
        if (had < 0 || row * r > WINDOW) break;
        const k = alike(had, at, 0, most);
        if (k > l && k > 3) { l = k; pool[pooled++] = (k << 16) | (row * r); }
      }
      at++;
      // Inside a copy that could not be longer, nothing else is looked for.
      if (l >= 258) for (let i = 1; i < l && at < to; i++, at++) { start[at - from] = pooled; look(at, Math.min(258, size - at), false); }
    }
    start[n] = pooled;
    const cost = new Uint32Array(n + 1), take = new Uint32Array(n);
    /** The cheapest way from `a` to `b`, seen from its end. */
    const way = (a: number, b: number, { byte, long, far }: Costs) => {
      cost[b] = 0;
      for (let i = b - 1; i >= a; i--) {
        let best = byte[data[from + i]] + cost[i + 1], is = 0;
        for (let m = start[i], l = 3; m < start[i + 1]; m++) {
          const v = pool[m], d = v & 65535, top = Math.min(v >>> 16, b - i), c = far[d <= 256 ? FAR[d - 1] : FAR[256 + ((d - 1) >> 7)]];
          for (; l <= top; l++) { const all = c + long[l] + cost[i + l]; if (all < best) { best = all; is = (l << 16) | d; } }
        }
        cost[i] = best; take[i] = is;
      }
    };
    const countIn = (a: number, b: number, count: Uint32Array) => { for (let i = a; i < b;) { const t = take[i]; if (!t) { count[data[from + i]]++; i++; } else { const l = t >>> 16; count[257 + LONG[l]]++; count[286 + farOf(t & 65535)]++; i += l; } } };
    // At first the words cost what they do on average, then what they cost here.
    const bytes = new Uint32Array(286);
    for (let i = from; i < to; i++) bytes[data[i]]++;
    for (let i = 257; i < 286; i++) bytes[i] = n / 40 + 1;
    way(0, n, costsOf(bytes, new Uint32Array(30).fill(1)));
    // Small pieces, joined as long as one set of codes for both takes less than two.
    let blocks: { a: number; b: number; count: Uint32Array; bits: number }[] = [];
    for (let i = 0, a = 0; i < n;) { while (i < n && i - a < 6144) i += take[i] ? take[i] >>> 16 : 1; const count = new Uint32Array(316); countIn(a, i, count); count[END] = 1; blocks.push({ a, b: i, count, bits: sizeOf(count) }); a = i; }
    if (!n) blocks.push({ a: 0, b: 0, count: Uint32Array.from({ length: 316 }, (_, i) => +(i === END)), bits: 0 });
    const joined = (x: typeof blocks[0], y: typeof blocks[0]) => { const count = x.count.map((c, i) => c + y.count[i]); count[END] = 1; return { a: x.a, b: y.b, count, bits: sizeOf(count) }; };
    for (let turn = 0; blocks.length > 1; turn++) {
      const pairs = blocks.slice(1).map((y, i) => joined(blocks[i], y)), gain = pairs.map((p, i) => blocks[i].bits + blocks[i + 1].bits - p.bits), best = Math.max(...gain);
      if (best <= 0) break;
      // Several at once, as long as they do not touch.
      const next: typeof blocks = [];
      for (let i = 0; i < blocks.length; i++) { if (i < gain.length && gain[i] > best / 2 && gain[i] >= (gain[i + 1] ?? 0)) { next.push(pairs[i]); i++; } else next.push(blocks[i]); }
      if (next.length === blocks.length) break;
      blocks = next;
    }
    for (const [k, block] of blocks.entries()) {
      const { a, b } = block, count = block.count;
      for (let turn = 0; turn < turns; turn++) { way(a, b, costsOf(count.subarray(0, 286), count.subarray(286))); count.fill(0); countIn(a, b, count); count[END] = 1; }
      const words = count.subarray(0, 286), far = count.subarray(286);
      let long = lengthsOf(words, 15), away = lengthsOf(far, 15);
      const head = told(long, away), last = +(to === size && k === blocks.length - 1);
      let own = head.bits, usual = 0, extra = 0;
      for (let i = 0; i < 286; i++) { own += words[i] * long[i]; usual += words[i] * (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); if (i > 256) extra += words[i] * LONG_MORE[i - 257]; }
      for (let i = 0; i < 30; i++) { own += far[i] * away[i]; usual += far[i] * 5; extra += far[i] * FAR_MORE[i]; }
      const plain = (b - a + 5 * Math.ceil((b - a) / 65535)) * 8 + 8;
      if (plain < Math.min(own, usual) + extra) {
        for (let i = a; i < b; i += 65535) { const e = Math.min(b, i + 65535), m = e - i; out.put(last && e === b ? 1 : 0, 3); out.flush(); out.put(m, 16); out.put(m ^ 65535, 16); for (let j = i; j < e; j++) out.put(data[from + j], 8); }
        continue;
      }
      out.put(last, 1);
      if (usual < own) { out.put(1, 2); long = Uint8Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); away = new Uint8Array(30).fill(5); } else {
        out.put(2, 2); out.put(head.na - 257, 5); out.put(head.nb - 1, 5); out.put(head.n - 4, 4);
        for (let i = 0; i < head.n; i++) out.put(head.long[ROW[i]], 3);
        const codes = codesOf(head.long);
        for (const [w, v, many] of head.words) { out.put(codes[w], head.long[w]); if (many) out.put(v, many); }
      }
      const wordCode = codesOf(long), farCode = codesOf(away);
      for (let i = a; i < b;) {
        const t = take[i];
        if (!t) { const c = data[from + i++]; out.put(wordCode[c], long[c]); continue; }
        const l = t >>> 16, d = t & 65535, w = LONG[l], f = farOf(d);
        out.put(wordCode[257 + w], long[257 + w]); if (LONG_MORE[w]) out.put(l - LONG_FROM[w], LONG_MORE[w]);
        out.put(farCode[f], away[f]); if (FAR_MORE[f]) out.put(d - FAR_FROM[f], FAR_MORE[f]);
        i += l;
      }
      out.put(wordCode[END], long[END]);
    }
    if (!size) break;
    from = to;
  }
  out.flush();
  let x = 1, y = 0;
  for (let i = 0; i < size;) { for (const e = Math.min(size, i + 3800); i < e; i++) { x += data[i]; y += x; } x %= 65521; y %= 65521; }
  for (const v of [y >> 8, y & 255, x >> 8, x & 255]) out.put(v, 8);
  return out.b.slice(0, out.n);
}
