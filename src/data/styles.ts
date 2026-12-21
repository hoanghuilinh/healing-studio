// One flat list of styles. Each style belongs to exactly one family.

export type Family = 'soft' | 'lines' | 'shapes' | 'scenes';

/** How colours are placed: rings on the canvas, stops on the ramp bar, a centre ring + ramp,
 * or bands in list order whose ends are dragged on the bar (Rang). */
export type Placement = 'spots' | 'ramp' | 'center' | 'bands' | 'stack';

export interface Param {
  key: string;
  label: string;
  def: number; // 0..1
  /** Text shown next to the slider. */
  format?: (v: number) => string;
}

export type StyleId =
  | 'flow' | 'mesh' | 'still' | 'retro' | 'ios' | 'watercolor' | 'sky' | 'sunrise' | 'kasane' | 'melt' | 'aurora' | 'silk' | 'haze'
  | 'linear' | 'stripes' | 'waves' | 'bars' | 'columns' | 'prism' | 'lines'
  | 'radial' | 'conic' | 'glow' | 'pixel' | 'glassy' | 'rings' | 'blocks' | 'beehive' | 'balls' | 'forms'
  | 'mist' | 'skyline' | 'glint' | 'rang';

export interface StyleDef {
  id: StyleId;
  name: string;
  family: Family;
  placement: Placement;
  hint: string;
  params: Param[]; // at most 4, mapped to u_p.xyzw
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const deg = (v: number) => `${Math.round(v * 360)}°`;
const int = (min: number, max: number) => (v: number) => `${Math.round(min + v * (max - min))}`;
const P = (key: string, label: string, def: number, format: (v: number) => string = pct): Param => ({ key, label, def, format });

export const FAMILIES: { id: Family; label: string; hint: string }[] = [
  { id: 'soft', label: 'Soft', hint: 'Blurred fields of colour' },
  { id: 'lines', label: 'Lines', hint: 'Bands, stripes and bars' },
  { id: 'shapes', label: 'Shapes', hint: 'Circles, tiles and forms' },
  { id: 'scenes', label: 'Scenes', hint: 'Landscapes and light' },
];

export const STYLES: StyleDef[] = [
  /* Soft */
  { id: 'flow', name: 'Flow', family: 'soft', placement: 'spots', hint: 'Colours drift into each other like smoke.',
    params: [P('warp', 'Warp', 0.55), P('scale', 'Scale', 0.35), P('blend', 'Blend', 0.55)] },
  { id: 'mesh', name: 'Mesh', family: 'soft', placement: 'spots', hint: 'Each ring paints a soft patch of its colour.',
    params: [P('blend', 'Blend', 0.5)] },
  { id: 'still', name: 'Still', family: 'soft', placement: 'spots', hint: 'A mesh with a slow twist through the middle.',
    params: [P('twist', 'Twist', 0.75), P('length', 'Wave length', 0.3), P('waves', 'Waves', 0.5), P('blend', 'Blend', 0.55)] },
  { id: 'retro', name: 'Retro', family: 'soft', placement: 'spots', hint: 'Big soft blobs with a film-like vignette.',
    params: [P('blend', 'Blend', 0.65), P('vignette', 'Vignette', 0.3), P('drift', 'Drift', 0.4)] },
  { id: 'ios', name: 'iOS', family: 'soft', placement: 'ramp', hint: 'Phone wallpaper: a diagonal wash with two large circles.',
    params: [P('size', 'Circle size', 0.5), P('soft', 'Softness', 0.6)] },
  { id: 'watercolor', name: 'Watercolors', family: 'soft', placement: 'spots', hint: 'Washes of pigment on paper. Each ring is one wash.',
    params: [P('size', 'Wash size', 0.5), P('wet', 'Wetness', 0.5), P('detail', 'Detail', 0.4), P('edges', 'Dry edges', 0.6)] },
  { id: 'sky', name: 'Sky', family: 'soft', placement: 'ramp', hint: 'Top to bottom, like a horizon.',
    params: [P('curve', 'Curve', 0.5), P('haze', 'Haze', 0.4)] },
  { id: 'sunrise', name: 'Sunrise', family: 'soft', placement: 'ramp', hint: 'A painted dawn with brushy streaks.',
    params: [P('tilt', 'Tilt', 0.5), P('curve', 'Curve', 0.55), P('brush', 'Brush', 0.5)] },
  // Drawn by the original Gradient Builder code (engine/pro/kasane), with its own dials.
  { id: 'kasane', name: 'Kasane', family: 'soft', placement: 'bands', hint: 'Layers of colour brushed onto paper, each melting into the next like a Japanese bokashi print.',
    params: [] },
  // Drawn by the original Gradient Builder code (engine/pro/melt), with its own dials.
  { id: 'melt', name: 'Melt', family: 'soft', placement: 'stack', hint: 'Liquid bands of colour that swell, hang and fuse, with a glow at every seam.',
    params: [] },
  { id: 'aurora', name: 'Aurora', family: 'soft', placement: 'ramp', hint: 'Glowing curtains over the darkest colour.',
    params: [P('height', 'Height', 0.5), P('wave', 'Wave', 0.5), P('glow', 'Glow', 0.6)] },
  { id: 'silk', name: 'Silk', family: 'soft', placement: 'ramp', hint: 'Folded fabric with a soft sheen.',
    params: [P('folds', 'Folds', 0.4), P('angle', 'Angle', 0.12, deg), P('sheen', 'Sheen', 0.5)] },
  { id: 'haze', name: 'Haze', family: 'soft', placement: 'ramp', hint: 'Cloudy noise mapped to your colours.',
    params: [P('scale', 'Scale', 0.25), P('contrast', 'Contrast', 0.2)] },

  /* Lines */
  { id: 'linear', name: 'Linear', family: 'lines', placement: 'ramp', hint: 'A classic straight gradient. Exports as exact CSS.',
    params: [P('angle', 'Angle', 0.375, deg)] },
  { id: 'stripes', name: 'Stripes', family: 'lines', placement: 'ramp', hint: 'Repeating bands of colour.',
    params: [P('angle', 'Angle', 0.125, deg), P('count', 'Count', 0.3, int(2, 24)), P('soft', 'Softness', 0.5)] },
  { id: 'waves', name: 'Waves', family: 'lines', placement: 'ramp', hint: 'Layered waves stacked down the canvas.',
    params: [P('amp', 'Height', 0.5), P('freq', 'Length', 0.35), P('layers', 'Layers', 0.35, int(3, 16))] },
  { id: 'bars', name: 'Bars', family: 'lines', placement: 'ramp', hint: 'Vertical bars that fade into each other.',
    params: [P('count', 'Count', 0.3, int(4, 40)), P('fade', 'Fade', 0.6), P('gap', 'Gap', 0)] },
  { id: 'columns', name: 'Columns', family: 'lines', placement: 'ramp', hint: 'Columns rising like a bar chart. The first colour is the backdrop.',
    params: [P('envelope', 'Arch', 0.2), P('count', 'Count', 0.35, int(6, 36)), P('spread', 'Spread', 0.4)] },
  { id: 'prism', name: 'Prism', family: 'lines', placement: 'ramp', hint: 'Strips of light peaking in the middle.',
    params: [P('width', 'Across', 0.45), P('height', 'Height', 0.7), P('strips', 'Strips', 0.4, int(6, 32)), P('facets', 'Facets', 0.5)] },
  { id: 'lines', name: 'Lines', family: 'lines', placement: 'ramp', hint: 'Two thick tubes snaking across the lightest colour.',
    params: [P('turns', 'Turns', 0.25), P('amp', 'Amplitude', 0.5), P('thick', 'Thickness', 0.55), P('shadow', 'Shadow', 0.6)] },

  /* Shapes */
  { id: 'radial', name: 'Radial', family: 'shapes', placement: 'center', hint: 'Circles from a centre ring. Exports as exact CSS.',
    params: [P('size', 'Size', 0.45)] },
  { id: 'conic', name: 'Conic', family: 'shapes', placement: 'center', hint: 'Sweeps around a centre ring. Exports as exact CSS.',
    params: [P('angle', 'Start', 0, deg)] },
  { id: 'glow', name: 'Glow', family: 'shapes', placement: 'spots', hint: 'Orbs of light on the darkest colour.',
    params: [P('size', 'Size', 0.45), P('power', 'Brightness', 0.6)] },
  { id: 'pixel', name: 'Pixel', family: 'shapes', placement: 'spots', hint: 'A soft field broken into tiles.',
    params: [P('cell', 'Tile size', 0.35), P('gap', 'Gap', 0.1), P('round', 'Rounding', 0.3)] },
  { id: 'glassy', name: 'Glassy', family: 'shapes', placement: 'spots', hint: 'Frosted glass tiles over a soft field.',
    params: [P('tiles', 'Tiles', 0.35), P('frost', 'Frost', 0.5), P('refract', 'Refract', 0.6)] },
  { id: 'rings', name: 'Rings', family: 'shapes', placement: 'center', hint: 'Ripples spreading from the centre ring.',
    params: [P('count', 'Ripples', 0.35), P('melt', 'Melt', 0.5), P('glow', 'Glow', 0.5)] },
  { id: 'blocks', name: 'Blocks', family: 'shapes', placement: 'center', hint: 'Nested rectangles around the centre ring.',
    params: [P('steps', 'Steps', 0.3, int(2, 12)), P('width', 'Width', 0.4), P('height', 'Height', 0.4), P('edge', 'Edge blur', 0.5)] },
  { id: 'beehive', name: 'Beehive', family: 'shapes', placement: 'ramp', hint: 'Honeycomb cells with a bevelled edge.',
    params: [P('size', 'Cell size', 0.5), P('variety', 'Variety', 0.4), P('bevel', 'Bevel', 0.6)] },
  { id: 'balls', name: 'Balls', family: 'shapes', placement: 'ramp', hint: 'Rows of shiny spheres on the darkest colour.',
    params: [P('count', 'Count', 0.35), P('size', 'Size', 0.7), P('shine', 'Shine', 0.6)] },
  { id: 'forms', name: 'Forms', family: 'shapes', placement: 'center', hint: 'One big shape on the lightest colour.',
    params: [P('shape', 'Shape', 0, (v) => ['Arch', 'Circle', 'Flower', 'Diamond'][Math.min(3, Math.floor(v * 4))]), P('size', 'Size', 0.6), P('fade', 'Edge fade', 0.15)] },

  /* Scenes */
  { id: 'mist', name: 'Mist', family: 'scenes', placement: 'ramp', hint: 'Mountain ranges fading into the haze.',
    params: [P('ranges', 'Ranges', 0.4, int(3, 8)), P('horizon', 'Horizon', 0.5), P('haze', 'Haze', 0.6), P('peaks', 'Peaks', 0.5)] },
  { id: 'skyline', name: 'Skyline', family: 'scenes', placement: 'ramp', hint: 'A city at dusk under your gradient.',
    params: [P('density', 'Density', 0.5), P('height', 'Height', 0.5), P('haze', 'Haze', 0.5)] },
  { id: 'glint', name: 'Glint', family: 'scenes', placement: 'ramp', hint: 'Sunlight sparkling on water.',
    params: [P('amount', 'Sparkles', 0.5), P('size', 'Size', 0.4)] },
  // Rang is drawn by the original Gradient Builder code (src/engine/pro); its dials live in Design.rang.
  { id: 'rang', name: 'Rang', family: 'scenes', placement: 'bands', hint: 'A form of light, lens, drop, wave or aura, glowing over its ground.',
    params: [] },
];

/** Address of the style page: /gradients/<slug>, e.g. mesh-gradient. */
export const styleSlug = (s: Pick<StyleDef, 'name'>) => `${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-gradient`;

export const styleById = (id: StyleId) => STYLES.find((s) => s.id === id) ?? STYLES[0];

export const defaultParams = (id: StyleId) => styleById(id).params.map((p) => p.def);
