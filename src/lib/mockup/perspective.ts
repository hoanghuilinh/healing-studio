// Tilts a flat picture (a device from devices.ts) in real perspective with WebGL: one textured
// quad, rotated in 3D and projected by a camera. Canvas 2D cannot do perspective, and one quad
// does not need a 3D library.

export interface Placement {
  /** Centre of the device on the output, in px. */
  cx: number;
  cy: number;
  /** Width of the device when flat, in px. */
  width: number;
  /** Degrees: tilt back (around the horizontal axis), turn (around the vertical axis), spin (in the plane). */
  tilt: number;
  turn: number;
  spin: number;
  /** 0 (flat, far camera) to 1 (strong perspective). */
  depth: number;
}

const VS = `
attribute vec2 a_pos;      // corner, -0.5..0.5
uniform vec2 u_size;       // device size in px
uniform mat3 u_rot;
uniform vec2 u_center;     // px
uniform vec2 u_out;        // output size in px
uniform float u_dist;      // camera distance in px
varying vec2 v_uv;
void main() {
  vec3 p = u_rot * vec3(a_pos * u_size, 0.0);
  float z = u_dist - p.z;               // distance from the camera
  vec2 s = u_center + p.xy * (u_dist / z);
  vec2 ndc = vec2(s.x / u_out.x * 2.0 - 1.0, 1.0 - s.y / u_out.y * 2.0);
  gl_Position = vec4(ndc * z, 0.0, z);  // w = z: perspective-correct texture
  v_uv = a_pos + 0.5;
}`;
const FS = `
precision mediump float;
uniform sampler2D u_tex;
uniform float u_shade;     // darkens the side turned away from the light
varying vec2 v_uv;
void main() {
  vec4 c = texture2D(u_tex, v_uv);
  gl_FragColor = vec4(c.rgb * u_shade, c.a);
}`;

function rotation(tilt: number, turn: number, spin: number) {
  const [a, b, g] = [tilt, turn, spin].map((d) => (d * Math.PI) / 180);
  const cx = Math.cos(a), sx = Math.sin(a), cy = Math.cos(b), sy = Math.sin(b), cz = Math.cos(g), sz = Math.sin(g);
  // R = Ry(turn) * Rx(tilt) * Rz(spin), column-major for WebGL. Screen y points down.
  const rz = [cz, sz, 0, -sz, cz, 0, 0, 0, 1];
  const rx = [1, 0, 0, 0, cx, -sx, 0, sx, cx];
  const ry = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
  const mul = (m: number[], n: number[]) => {
    const o = new Array(9).fill(0);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) o[c * 3 + r] += m[k * 3 + r] * n[c * 3 + k];
    return o;
  };
  return mul(ry, mul(rx, rz));
}

/** How far the camera is, in px: it follows the size of the device, so a scene looks the same at any size. */
const distance = (w: number, h: number, depth: number) => Math.max(w, h) * (6 - 4.5 * depth);

/** How far a placed device of a height reaches to the left (below 0) and to the right of its centre, in px. */
export function reach(at: Omit<Placement, 'cx' | 'cy'>, height: number): [number, number] {
  const r = rotation(at.tilt, at.turn, at.spin), far = distance(at.width, height, at.depth);
  const xs = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([a, b]) => {
    const x = a * at.width, y = b * height;
    return (r[0] * x + r[3] * y) * (far / (far - r[2] * x - r[5] * y));
  });
  return [Math.min(...xs), Math.max(...xs)];
}

export class Perspective {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private tex: WebGLTexture;
  private isGl2: boolean;

  constructor() {
    this.canvas = document.createElement('canvas');
    const opts = { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true, alpha: true };
    const gl2 = this.canvas.getContext('webgl2', opts);
    this.isGl2 = !!gl2;
    const gl = (gl2 ?? this.canvas.getContext('webgl', opts)) as WebGLRenderingContext | null;
    if (!gl) throw new Error('WebGL is not available');
    this.gl = gl;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    this.prog = p;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    this.tex = gl.createTexture()!;
  }

  /** Clears the output to transparent at a size. */
  begin(w: number, h: number) {
    this.canvas.width = w;
    this.canvas.height = h;
    const gl = this.gl;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** Draws a flat picture tilted into place on the output (call begin first). */
  draw(picture: HTMLCanvasElement, at: Placement) {
    const gl = this.gl;
    gl.useProgram(this.prog);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.isGl2) {
      // Mipmaps keep a large picture smooth when it is drawn small and at an angle.
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    const loc = gl.getAttribLocation(this.prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const h = at.width * (picture.height / picture.width);
    const u = (n: string) => gl.getUniformLocation(this.prog, n);
    gl.uniform2f(u('u_size'), at.width, h);
    gl.uniformMatrix3fv(u('u_rot'), false, rotation(at.tilt, at.turn, at.spin));
    gl.uniform2f(u('u_center'), at.cx, at.cy);
    gl.uniform2f(u('u_out'), this.canvas.width, this.canvas.height);
    gl.uniform1f(u('u_dist'), distance(at.width, h, at.depth));
    // Light from the upper left: a device turned or tilted away gets a little darker.
    gl.uniform1f(u('u_shade'), 1 - 0.18 * Math.max(0, Math.sin((at.turn * Math.PI) / 180)) - 0.1 * Math.max(0, Math.sin((-at.tilt * Math.PI) / 180)));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** The browser took WebGL away: nothing draws until a new one is made (src/lib/context-loss.ts). */
  get lost(): boolean {
    return this.gl.isContextLost();
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
