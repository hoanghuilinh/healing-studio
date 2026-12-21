// The "Draw" logo motion: an SVG logo's outlines drawn on, line by line. Each frame is the logo's
// own SVG with every shape outlined and its dash offset moved on (pathLength 1, so every shape
// draws in the same time), rendered ahead of time so the video can pick frames without waiting.

const SHAPES = 'path, circle, ellipse, rect, line, polyline, polygon';

/** The SVG with every shape as an outline, drawn up to `t` (0 to 1). */
function outlineSvg(svg: string, t: number, colour: string, size: number) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const root = doc.documentElement;
  // Draw at the size it will be used, so a 2 px line stays 2 px.
  const w = parseFloat(root.getAttribute('width') ?? '0') || size;
  const h = parseFloat(root.getAttribute('height') ?? '0') || size;
  const k = size / Math.max(w, h);
  root.setAttribute('width', String(Math.round(w * k)));
  root.setAttribute('height', String(Math.round(h * k)));
  doc.querySelectorAll(SHAPES).forEach((el) => el.setAttribute('pathLength', '1'));
  const style = doc.createElementNS('http://www.w3.org/2000/svg', 'style');
  const offset = (1 - t).toFixed(4);
  style.textContent = `${SHAPES}{fill:none!important;stroke:${colour}!important;stroke-width:${Math.max(2, size / 90)}px!important;`
    + `vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:${offset};opacity:1!important}`
    + 'text{display:none}';
  root.insertBefore(style, root.firstChild);
  return new XMLSerializer().serializeToString(doc);
}

async function toBitmap(svg: string) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return await createImageBitmap(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The draw-on frames of an SVG logo, from nothing (first) to every line drawn (last). */
export async function strokeFrames(svg: string, colour: string, size = 1024, steps = 30): Promise<ImageBitmap[]> {
  const frames: ImageBitmap[] = [];
  for (let i = 0; i <= steps; i++) frames.push(await toBitmap(outlineSvg(svg, i / steps, colour, size)));
  return frames;
}
