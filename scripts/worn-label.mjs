// A label that has been through something: one corner of it is gone, a cup stood on it, somebody tried out a pen. As an SVG, seen from
// straight above, in squares of the code that is on it, for the page about damaged codes. The same every time.

/** Numbers from 0 to 1, always the same ones for a seed. */
const chance = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const at = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('');

export function wornLabel({ size, dark }, side) {
  const all = size + 8, end = size + 4, r = chance(11);
  // From the left edge up to the top one: how paper tears, in small bites and a few long ones.
  const tear = Array.from({ length: 61 }, (_, i) => { const t = i / 60, x = -4 + 14.2 * t, y = 12.6 - 16.6 * t, off = Math.sin(t * 9 + 1) * 0.55 + Math.sin(t * 23) * 0.3 + (r() - 0.5) * 0.45, long = Math.hypot(14.2, 16.6); return [x + (off * 16.6) / long, y + (off * 14.2) / long]; });
  const fiber = tear.map(([x, y]) => [x - 0.35 - r() * 0.45, y - 0.3 - r() * 0.4]);
  const sheet = (edge) => `${at(edge)}L${end} -4V${end}H-4z`, squares = Array.from(dark, (on, i) => (on ? `M${i % size} ${Math.floor(i / size)}h1v1h-1z` : '')).join('');
  const scratches = [[-4, 21.5, 33, 17.2], [7, -4, 21, 33], [18, 33, 33, 9]].map(([x, y, X, Y]) => `M${x} ${y}Q${(x + X) / 2 + (r() - 0.5) * 3} ${(y + Y) / 2 + (r() - 0.5) * 3} ${X} ${Y}`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${all} ${all}" width="${side}" height="${side}">
<defs>
<linearGradient id="table" x2="1" y2="1"><stop stop-color="#7A5636"/><stop offset="1" stop-color="#4E3420"/></linearGradient>
<linearGradient id="light" x2="1" y2="1"><stop stop-color="#FFF" stop-opacity=".35"/><stop offset=".5" stop-color="#FFF" stop-opacity="0"/><stop offset="1" stop-color="#3A2A14" stop-opacity=".16"/></linearGradient>
<radialGradient id="cup"><stop offset=".8" stop-color="#7A4A1E" stop-opacity=".1"/><stop offset=".87" stop-color="#7A4A1E" stop-opacity=".16"/><stop offset=".9" stop-color="#6A3A12" stop-opacity=".62"/><stop offset=".945" stop-color="#6A3A12" stop-opacity=".4"/><stop offset=".975" stop-color="#6A3A12" stop-opacity=".55"/><stop offset="1" stop-color="#6A3A12" stop-opacity="0"/></radialGradient>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .27  0 0 0 0 .16  0 0 0 .5 -.17"/><feComposite in2="SourceAlpha" operator="in"/><feBlend in2="SourceGraphic" mode="multiply"/></filter>
<filter id="wood" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".008 .12" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .09  0 0 0 0 .04  0 0 0 1.5 -.45"/><feBlend in2="SourceGraphic" mode="multiply"/></filter>
<filter id="wear" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="7" seed="1" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -16 9.4" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
<filter id="shade" x="-.1" y="-.1" width="1.2" height="1.2"><feDropShadow dx=".2" dy=".3" stdDeviation=".35" flood-color="#000" flood-opacity=".6"/></filter>
<clipPath id="sheet"><path d="${sheet(tear)}"/></clipPath>
</defs>
<rect x="-4" y="-4" width="${all}" height="${all}" fill="url(#table)" filter="url(#wood)"/>
<g filter="url(#shade)"><path d="${sheet(fiber)}" fill="#FFFDF6"/><path d="${sheet(tear)}" fill="#F1EADB" filter="url(#grain)"/></g>
<g clip-path="url(#sheet)">
<path d="${squares}" fill="#1E1A1A" filter="url(#wear)"/>
<path d="${scratches}" fill="none" stroke="#EFE8DA" stroke-width=".28"/>
<g style="mix-blend-mode:multiply"><circle cx="8.6" cy="23.4" r="8.2" fill="url(#cup)"/><circle cx="19.5" cy="30.2" r=".7" fill="#7A4A1E" fill-opacity=".45"/><circle cx="17.8" cy="27.9" r=".35" fill="#7A4A1E" fill-opacity=".5"/></g>
<path d="M17.4 11.2c1.6-2.6 3-2.4 2.2.2s-1 3.4.6 1.2 3-3.2 2.4-.6-.8 3 .8.8 2.6-2.4 2.2-.2.4 2 2 .4" fill="none" stroke="#223E9E" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".92"/>
<path d="M-4 15.6L${end} 13.9" stroke="#FFF" stroke-width=".5" stroke-opacity=".5"/><path d="M-4 16L${end} 14.3" stroke="#6B5A3C" stroke-width=".35" stroke-opacity=".5"/>
<rect x="-4" y="-4" width="${all}" height="${all}" fill="url(#light)"/>
</g>
</svg>`;
}
