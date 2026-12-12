import { atlasCell, atlasUsage, atlasVersion } from "./atlas.ts";
import type { Cell } from "./atlas.ts";
import { toRgba } from "./colors.ts";
import { canvas2d } from "./render.ts";
import type { Painter, Renderer } from "./render.ts";
import type { Shape } from "./types.ts";

const LIMIT = 50_000;
const BATCH = 4096;
// Transform, center, local box, source rectangle, premultiplied tint, blur radius.
const FLOATS = 19;
const VERTEX = `#version 300 es
in vec2 corner;
in vec4 matrix;
in vec2 place;
in vec4 box;
in vec4 cell;
in vec4 tint;
in float blur;
uniform vec2 size;
uniform vec2 texel;
out vec2 spot;
out vec2 uv;
out vec4 colorMultiplier;
out vec2 offset;
flat out vec4 bounds;
void main() {
  vec2 local = box.xy + corner * box.zw;
  vec2 world = place + vec2(matrix.x * local.x + matrix.z * local.y, matrix.y * local.x + matrix.w * local.y);
  gl_Position = vec4(world.x / size.x * 2.0 - 1.0, 1.0 - world.y / size.y * 2.0, 0.0, 1.0);
  spot = (cell.xy + corner * cell.zw) * texel;
  bounds = vec4(cell.xy + .5, cell.xy + cell.zw - .5) * texel.xyxy;
  offset = min(vec2(.5), vec2(blur) / max(vec2(.01), box.zw * vec2(length(matrix.xy), length(matrix.zw)))) * cell.zw * texel;
  colorMultiplier = tint;
  uv = corner;
}`;

const fragmentSource = (fragment: string) => `#version 300 es
precision highp float;
uniform sampler2D picture;
in vec2 spot;
in vec2 uv;
in vec4 colorMultiplier;
in vec2 offset;
flat in vec4 bounds;
out vec4 color;
vec4 sampleCell(vec2 delta) {
  return texture(picture, clamp(spot + delta, bounds.xy, bounds.zw));
}
vec4 customize(vec4 pixel, vec2 point) {
  ${fragment}
}
void main() {
  vec4 pixel = sampleCell(vec2(0));
  if (offset.x > 0.) {
    pixel = (pixel*4. + sampleCell(offset) + sampleCell(-offset)
      + sampleCell(vec2(offset.x,-offset.y)) + sampleCell(vec2(-offset.x,offset.y))) / 8.;
  }
  color = customize(pixel * colorMultiplier, uv);
}`;

// Keep the cache bounded even for continuous color ramps.
const tones = new Map<string, readonly number[]>();
function channels(color: string) {
  let kept = tones.get(color);
  if (!kept) {
    const [r, g, b, a] = toRgba(color);
    kept = [r / 255, g / 255, b / 255, a];
    if (tones.size >= 2048) {
      tones.clear();
    }
    tones.set(color, kept);
  }
  return kept;
}

const white = [1, 1, 1, 1] as const;
const strip: Shape = {
  mask: "hurrah:strip",
  draw(ctx, { w, h }) {
    ctx.fillRect(-w / 2, -h / 2, w, h);
  },
};

export type WebGLOptions = {
  /** GLSL body returning a premultiplied vec4. Inputs: pixel (vec4), point (local vec2 in [0,1]). */
  fragment?: string;
  /** Use Canvas 2D when WebGL2 is unavailable. Default true. */
  fallback?: boolean;
  /** Draw a background layer after clearing and before any foreground particles. */
  background?: (seconds: number) => void;
};

/**
 * Customize the WebGL fragment shader. Only use trusted GLSL.
 * Example: createWebGL({ fragment: "return pixel.bgra;" }) swaps red and blue.
 */
export function createWebGL({
  fragment = "return pixel;",
  fallback = true,
  background,
}: WebGLOptions = {}): Renderer {
  return (canvas) => createPainter(canvas, fragment, fallback, background);
}

/** Draw up to 50,000 particles using WebGL2. Falls back to Canvas 2D with its lower limit. */
export const webgl: Renderer = (canvas) => createPainter(canvas, "return pixel;", true);

function createPainter(
  canvas: HTMLCanvasElement,
  fragment: string,
  fallback: boolean,
  background?: WebGLOptions["background"]
): Painter | undefined {
  const gl = canvas.getContext("webgl2", {
    premultipliedAlpha: true,
    antialias: false,
    alpha: true,
  });
  if (!gl) {
    return fallback ? canvas2d(canvas) : undefined;
  }
  const data = new Float32Array(BATCH * FLOATS);
  let program: WebGLProgram;
  let instances: WebGLBuffer;
  let corners: WebGLBuffer;
  let array: WebGLVertexArrayObject;
  let size: WebGLUniformLocation | null;
  let texel: WebGLUniformLocation | null;
  let lost = gl.isContextLost();
  let disposed = false;
  let drawCalls = 0;
  let frame = 0;
  const textures = new Map<
    CanvasImageSource,
    { texture: WebGLTexture; version: number; last: number }
  >();
  const blocked = new WeakSet<object>();

  const releaseResources = () => {
    for (const entry of textures.values()) {
      gl.deleteTexture(entry.texture);
    }
    textures.clear();
    gl.deleteBuffer(corners);
    gl.deleteBuffer(instances);
    gl.deleteVertexArray(array);
    gl.useProgram(null);
    gl.deleteProgram(program);
  };

  const attach = (kind: number, source: string) => {
    const shader = gl.createShader(kind)!;
    try {
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true) {
        throw new Error(`hurrah webgl: ${gl.getShaderInfoLog(shader)}`);
      }
      gl.attachShader(program, shader);
    } finally {
      gl.deleteShader(shader);
    }
  };

  const setup = () => {
    program = gl.createProgram()!;
    try {
      attach(gl.VERTEX_SHADER, VERTEX);
      attach(gl.FRAGMENT_SHADER, fragmentSource(fragment));
      gl.linkProgram(program);
      if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
        throw new Error(`hurrah webgl: ${gl.getProgramInfoLog(program)}`);
      }
    } catch (error) {
      gl.deleteProgram(program);
      throw error;
    }
    gl.useProgram(program);
    size = gl.getUniformLocation(program, "size");
    texel = gl.getUniformLocation(program, "texel");
    array = gl.createVertexArray()!;
    gl.bindVertexArray(array);
    corners = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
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
      ["tint", 4],
      ["blur", 1],
    ] as const) {
      const at = gl.getAttribLocation(program, name);
      // A custom fragment may cause the compiler to remove unused inputs.
      if (at >= 0) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, count, gl.FLOAT, false, FLOATS * 4, offset * 4);
        gl.vertexAttribDivisor(at, 1);
      }
      offset += count;
    }
    gl.enable(gl.BLEND);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  };
  if (!lost) {
    setup();
  }
  const onLoss = (event: Event) => {
    event.preventDefault();
    lost = true;
    textures.clear();
  };
  const onRestore = () => {
    setup();
    lost = false;
  };
  canvas.addEventListener("webglcontextlost", onLoss);
  canvas.addEventListener("webglcontextrestored", onRestore);

  // The atlas is immutable between version changes. Other pictures remain cached while
  // in use. A rolling expiry avoids pinning every image ever drawn on a persistent canvas.
  const bind = (image: CanvasImageSource) => {
    const revision = atlasVersion(image);
    const version = revision ?? 0;
    let kept = textures.get(image);
    if (kept) {
      kept.last = frame;
      gl.bindTexture(gl.TEXTURE_2D, kept.texture);
      if (kept.version === version) {
        return true;
      }
    } else {
      const texture = gl.createTexture();
      if (texture === null) {
        return false;
      }
      kept = { texture, version, last: frame };
      textures.set(image, kept);
      gl.bindTexture(gl.TEXTURE_2D, kept.texture);
    }
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image as TexImageSource);
    } catch (error) {
      textures.delete(image);
      gl.deleteTexture(kept.texture);
      if (!(error instanceof DOMException && error.name === "SecurityError")) {
        throw error;
      }
      blocked.add(image);
      console.warn(
        "hurrah webgl: this picture needs CORS headers. Serve it with Access-Control-Allow-Origin or use Canvas 2D.",
        image
      );
      return false;
    }
    kept.version = version;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (revision === undefined) {
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      revision === undefined ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
    );
    return true;
  };

  let count = 0;
  let source: CanvasImageSource | undefined;
  let additive = false;
  const flush = () => {
    if (count === 0 || !source) {
      return;
    }
    if (bind(source)) {
      const image = source as {
        width: number;
        height: number;
        naturalWidth?: number;
        naturalHeight?: number;
        videoWidth?: number;
        videoHeight?: number;
      };
      gl.uniform2f(
        texel,
        1 / (image.naturalWidth ?? image.videoWidth ?? image.width),
        1 / (image.naturalHeight ?? image.videoHeight ?? image.height)
      );
      gl.blendFunc(gl.ONE, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * FLOATS);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      drawCalls++;
    }
    count = 0;
  };

  let glows = false;
  let pixelRatio = 1;
  let alpha = 1;
  let brightness = 1;
  let temperature = 0;
  let blur = 0;
  const emit = (
    cell: Cell,
    a: number,
    b: number,
    c: number,
    d: number,
    x: number,
    y: number,
    w: number,
    h: number,
    tint: readonly number[],
    opacity: number
  ) => {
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
    const opacityScale = Math.min(1, opacity * alpha * tint[3]!);
    const gain = brightness * opacityScale;
    data[at + 14] = tint[0]! * gain * (1 + temperature * 0.35);
    data[at + 15] = tint[1]! * gain;
    data[at + 16] = tint[2]! * gain * (1 - temperature * 0.35);
    data[at + 17] = opacityScale;
    data[at + 18] = blur * pixelRatio;
    if (++count === BATCH) {
      flush();
    }
  };
  let line: Cell | undefined;
  const segment = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
    color: string,
    opacity: number
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    if (length === 0 || width <= 0 || opacity <= 0) {
      return;
    }
    line ??= atlasCell(strip, "#fff", 16);
    if (!line) {
      return;
    }
    const k = pixelRatio / length;
    emit(
      line,
      dx * k,
      dy * k,
      -dy * k,
      dx * k,
      ((x1 + x2) * pixelRatio) / 2,
      ((y1 + y2) * pixelRatio) / 2,
      length + 0.2,
      width,
      channels(color),
      opacity
    );
  };

  return {
    limit: LIMIT,
    get drawCalls() {
      return drawCalls;
    },
    get atlasUsage() {
      return atlasUsage();
    },
    begin(width, height, seconds) {
      drawCalls = 0;
      if (lost || disposed) {
        return;
      }
      frame++;
      line = undefined;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (background && seconds !== undefined) {
        background(seconds);
      }
      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.bindVertexArray(array);
      gl.uniform2f(size, width, height);
      count = 0;
    },
    draw(p, look, a, b, c, d, x, y, ratio) {
      if (lost || disposed) {
        return;
      }
      const { shape, w } = p;
      let { h } = p;
      glows = look.blend === "lighter";
      pixelRatio = ratio;
      ({ alpha } = look);
      brightness = look.brightness ?? 1;
      temperature = look.temperature ?? 0;
      blur = look.blur ?? 0;
      for (const behavior of p.behaviors) {
        behavior.segments?.(segment, p, look);
      }
      const drawn = w * p.scale * look.scale * ratio;
      let cell = shape.picture?.(p, look.color, drawn);
      let tint: readonly number[] = white;
      if (cell) {
        if (shape.aspect === undefined && !cell.padY) {
          h = (w * cell.height) / cell.width;
        }
      } else if (shape.draw) {
        if (shape.mask) {
          tint = channels(look.color);
        }
        cell = atlasCell(shape, shape.mask ? "#fff" : look.color, drawn);
      }
      if (cell) {
        emit(cell, a, b, c, d, x, y, w, h, tint, 1);
      }
    },
    end() {
      if (lost || disposed) {
        return;
      }
      flush();
      source = undefined;
      for (const [image, entry] of textures) {
        if (entry.last + (atlasVersion(image) === undefined ? 60 : 1) < frame) {
          gl.deleteTexture(entry.texture);
          textures.delete(image);
        }
      }
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      canvas.removeEventListener("webglcontextlost", onLoss);
      canvas.removeEventListener("webglcontextrestored", onRestore);
      if (!lost) {
        releaseResources();
      }
      source = undefined;
      line = undefined;
    },
  };
}
