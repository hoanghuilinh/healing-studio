// What the file is to be like: how large, how much room is around the logo, and where it stands in it.

/** A part of a picture, as shares of its width and height. */
export interface Frame { x: number; y: number; width: number; height: number }
export interface Size { width: number; height: number }
export interface Shape {
  /** Without the empty rims. */
  trim: boolean;
  /** Room around it, in percent of its longer side. */
  room: number;
  square: boolean;
  /** The longest side in pixels at most; 0 for as large as it is. */
  long: number;
}

/** The pixels of a frame. */
export function pixelsOf({ width, height }: Size, f: Frame | null) {
  if (!f) return { left: 0, top: 0, width, height };
  const left = Math.min(width - 1, Math.max(0, Math.round(f.x * width))), top = Math.min(height - 1, Math.max(0, Math.round(f.y * height)));
  return { left, top, width: Math.max(1, Math.min(width - left, Math.round(f.width * width))), height: Math.max(1, Math.min(height - top, Math.round(f.height * height))) };
}

/** The size of the file, and where in it the picture stands: `part` of it, `left` and `top` pixels from the corner before all is made smaller by `k`. */
export function placed(size: Size, box: Frame | null, { trim, room, square, long }: Shape) {
  const part = pixelsOf(size, trim ? box : null), more = Math.round((Math.max(part.width, part.height) * room) / 100), w = part.width + 2 * more, h = part.height + 2 * more, W = square ? Math.max(w, h) : w, H = square ? Math.max(w, h) : h;
  const k = long ? Math.min(1, long / Math.max(W, H)) : 1;
  return { width: Math.max(1, Math.round(W * k)), height: Math.max(1, Math.round(H * k)), k, part, left: Math.floor((W - part.width) / 2), top: Math.floor((H - part.height) / 2) };
}
