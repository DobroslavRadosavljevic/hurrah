import { atlas, atlasCell } from "./atlas.ts";
import type { Cell } from "./atlas.ts";
import type { Painter, Renderer } from "./render.ts";

/** The most particles a WebGL canvas holds: ten times the 2D canvas, for snowstorms and galaxies. */
const LIMIT = 50_000;

/** Particles sent per draw call: a batch fills, draws, and starts again. */
const BATCH = 4096;

/** Floats per particle: matrix (4), center (2), box in its own units (4), cell in texture px (4), alpha (1). */
const FLOATS = 15;

const VERTEX = `#version 300 es
in vec2 corner;
in vec4 matrix;
in vec2 place;
in vec4 box;
in vec4 cell;
in float alpha;
uniform vec2 size;
uniform vec2 texel;
out vec2 spot;
out float fade;
void main() {
  vec2 local = box.xy + corner * box.zw;
  vec2 world = place + vec2(matrix.x * local.x + matrix.z * local.y, matrix.y * local.x + matrix.w * local.y);
  gl_Position = vec4(world.x / size.x * 2.0 - 1.0, 1.0 - world.y / size.y * 2.0, 0.0, 1.0);
  spot = (cell.xy + corner * cell.zw) * texel;
  fade = alpha;
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
uniform sampler2D picture;
in vec2 spot;
in float fade;
out vec4 color;
void main() {
  color = texture(picture, spot) * fade;
}`;

/**
 * Draws particles with WebGL2: each particle is one textured quad, and up to 4,096 go to the GPU
 * in one instanced draw call, so a canvas holds 50,000 at once (the 2D canvas: 5,000). Shapes are
 * drawn once per color and size into the shared atlas, which is the texture; `image` and
 * `sprite` pictures are their own textures (with mipmaps, so a big logo drawn small stays clean).
 *
 * What it does not do, by design: behaviors' `under` hooks (`trail`, `ribbon`) need a 2D context
 * and are skipped; a shape that changes as it ages shows its first look (it is cached); blends
 * other than `lighter` (`glow`) draw as normal. Use the 2D renderer for those effects.
 * ```ts
 * import { burst, webgl } from "hurrah";
 * burst({ count: 20000, renderer: webgl });
 * ```
 * When the browser has no WebGL2, the canvas gets no painter and bursts on it draw nothing, as on a
 * server. A lost GPU context (a driver reset) stops drawing until the browser restores it.
 * @see https://developer.mozilla.org/docs/Web/API/WebGL2RenderingContext/drawArraysInstanced
 */
export const webgl: Renderer = (canvas) => {
  const gl = canvas.getContext("webgl2", {
    premultipliedAlpha: true,
    antialias: false,
    alpha: true,
  });
  if (!gl) {
    return undefined;
  }
  const data = new Float32Array(BATCH * FLOATS);
  let program: WebGLProgram;
  let instances: WebGLBuffer;
  let size: WebGLUniformLocation | null;
  let texel: WebGLUniformLocation | null;
  // Each source's texture, and the atlas version it was uploaded at.
  let textures = new Map<CanvasImageSource, { texture: WebGLTexture; version: number }>();
  let lost = false;

  const compile = (kind: number, source: string) => {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true) {
      throw new Error(`hurrah webgl: ${gl.getShaderInfoLog(shader)}`);
    }
    return shader;
  };
  const setup = () => {
    program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
      throw new Error(`hurrah webgl: ${gl.getProgramInfoLog(program)}`);
    }
    gl.useProgram(program);
    size = gl.getUniformLocation(program, "size");
    texel = gl.getUniformLocation(program, "texel");
    gl.bindVertexArray(gl.createVertexArray());
    // The quad's four corners, as a triangle strip.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    instances = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    let offset = 0;
    for (const [name, count] of [
      ["matrix", 4],
      ["place", 2],
      ["box", 4],
      ["cell", 4],
      ["alpha", 1],
    ] as const) {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, count, gl.FLOAT, false, FLOATS * 4, offset * 4);
      gl.vertexAttribDivisor(at, 1);
      offset += count;
    }
    gl.enable(gl.BLEND);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    textures = new Map();
  };
  setup();
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    setup();
    lost = false;
  });

  /**
   * Pictures WebGL may not read: an image from another origin served without CORS headers. The
   * browser refuses to upload one (`SecurityError`); thrown inside the frame, that stopped the
   * loop for good and every later burst on the canvas never settled. Such a picture is skipped
   * instead, with one console warning. The 2D renderer draws it fine (it only taints the canvas).
   */
  const blocked = new WeakSet<object>();

  /**
   * Binds `source`'s texture, uploading it when it is new or (the atlas) has grown since. False when
   * the browser refuses the upload (see `blocked`).
   */
  const bind = (source: CanvasImageSource): boolean => {
    const version = source === atlas.canvas ? atlas.version : 0;
    let kept = textures.get(source);
    if (kept && kept.version === version) {
      gl.bindTexture(gl.TEXTURE_2D, kept.texture);
      return true;
    }
    if (!kept) {
      textures.set(source, (kept = { texture: gl.createTexture(), version }));
    }
    kept.version = version;
    gl.bindTexture(gl.TEXTURE_2D, kept.texture);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source as TexImageSource);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "SecurityError")) {
        throw error;
      }
      blocked.add(source);
      textures.delete(source);
      console.warn(
        "hurrah webgl: an image from another origin has no CORS headers, so WebGL cannot draw it; its particles are skipped. Serve it with `Access-Control-Allow-Origin`, or use the 2D renderer.",
        source
      );
      return false;
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // The atlas packs cells side by side, so mipmaps would bleed one into the next; its cells are
    // drawn at most 2x smaller than they are (the size steps), which plain filtering handles.
    if (source === atlas.canvas) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    } else {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    return true;
  };

  let count = 0;
  let source: CanvasImageSource | undefined;
  let additive = false;
  const flush = () => {
    if (count === 0 || !source) {
      return;
    }
    if (!bind(source)) {
      count = 0;
      return;
    }
    const { width, height } = source as { width: number; height: number };
    gl.uniform2f(texel, 1 / width, 1 / height);
    gl.blendFunc(gl.ONE, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * FLOATS);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    count = 0;
  };

  const painter: Painter = {
    limit: LIMIT,
    begin(width, height) {
      if (lost) {
        return;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(size, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      count = 0;
    },
    draw(p, look, a, b, c, d, x, y, ratio) {
      if (lost) {
        return;
      }
      const { shape, w } = p;
      let { h } = p;
      const drawn = w * p.scale * look.scale * ratio;
      let cell: Cell | undefined = shape.picture?.(p, look.color, drawn);
      if (cell) {
        if (shape.aspect === undefined && !cell.padY) {
          h = (w * cell.height) / cell.width;
        }
      } else {
        cell = atlasCell(shape, look.color, drawn);
        if (!cell) {
          return;
        }
      }
      const glows = look.blend === "lighter";
      if (blocked.has(cell.source)) {
        return;
      }
      if (cell.source !== source || glows !== additive) {
        flush();
        ({ source } = cell);
        additive = glows;
      }
      const padX = w * cell.padX;
      const padY = h * cell.padY;
      const at = count * FLOATS;
      data[at] = a;
      data[at + 1] = b;
      data[at + 2] = c;
      data[at + 3] = d;
      data[at + 4] = x;
      data[at + 5] = y;
      data[at + 6] = -w / 2 - padX;
      data[at + 7] = -h / 2 - padY;
      data[at + 8] = w + padX * 2;
      data[at + 9] = h + padY * 2;
      data[at + 10] = cell.x;
      data[at + 11] = cell.y;
      data[at + 12] = cell.width;
      data[at + 13] = cell.height;
      data[at + 14] = Math.min(1, look.alpha);
      if (++count === BATCH) {
        flush();
      }
    },
    end() {
      if (!lost) {
        flush();
      }
      source = undefined;
    },
  };
  return painter;
};
