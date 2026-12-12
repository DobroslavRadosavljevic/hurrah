import { toRgba } from "./colors.ts";
import type { Painter, Renderer } from "./render.ts";
import { createWebGL } from "./webgl.ts";

/** Motion uses device pixels and seconds. Positive speed goes up and positive gravity pulls down. */
export type GPUCloudOptions = {
  count?: number;
  seed?: number;
  speed?: number;
  wind?: number;
  gravity?: number;
  lifetime?: number;
  size?: number;
  color?: string;
};

export type GPUCloud = {
  /** Draw the exact frame at this simulated time, independent of previous frames. */
  render(seconds: number): void;
  clear(): void;
  destroy(): void;
};

// Analytic motion. One vertex per dot. Its stable ID and seed determine the origin,
// velocity and time offset. No per-particle buffer, CPU integration or readback.
const vertex = `#version 300 es
uniform vec2 viewport;
uniform vec3 velocity;
uniform vec3 clock;
uniform uint seed;
out float opacity;
float random(uint n) {
  n ^= n >> 16;
  n *= 0x7feb352du;
  n ^= n >> 15;
  n *= 0x846ca68bu;
  n ^= n >> 16;
  return float(n) / 4294967296.;
}
void main() {
  uint id = uint(gl_VertexID)*4u + seed;
  float variation = .5 + random(id);
  float phase = fract(clock.x / clock.y + random(id+1u));
  float t = phase * clock.y;
  vec2 origin = vec2(random(id+2u), random(id+3u)) * viewport;
  vec2 drift = vec2(velocity.x, -velocity.y) * variation * t;
  drift.y += .5 * velocity.z * t * t;
  vec2 point = fract((origin + drift) / viewport);
  gl_Position = vec4(point * vec2(2., -2.) + vec2(-1.,1.),0.,1.);
  gl_PointSize = max(1., clock.z * variation);
  opacity = 4. * phase * (1.-phase);
}`;

const fragment = `#version 300 es
precision highp float;
uniform vec4 tint;
in float opacity;
out vec4 color;
void main(){
  float edge = length(gl_PointCoord - .5);
  float alpha = tint.a * opacity * (1. - smoothstep(.34,.5,edge));
  color = vec4(tint.rgb * alpha, alpha);
}`;

function makeLayer(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  {
    count = 10_000,
    seed = 1,
    speed = 70,
    wind = 15,
    gravity = 0,
    lifetime = 5,
    size = 3,
    color = "#ffffff",
  }: GPUCloudOptions
): GPUCloud {
  if (!Number.isInteger(count) || count < 0 || count > 1_000_000) {
    throw new RangeError("hurrah gpu: count must be an integer from 0 to 1,000,000");
  }
  if (
    ![seed, speed, wind, gravity, lifetime, size].every(Number.isFinite) ||
    lifetime <= 0 ||
    size <= 0
  ) {
    throw new RangeError("hurrah gpu: use finite values and positive lifetime and size");
  }
  const [r, g, b, a] = toRgba(color);
  let program: WebGLProgram;
  let array: WebGLVertexArrayObject;
  let viewport: WebGLUniformLocation | null;
  let time: WebGLUniformLocation | null;
  let disposed = false;
  let lost = gl.isContextLost();
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    try {
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true) {
        throw new Error(`hurrah gpu: ${gl.getShaderInfoLog(shader)}`);
      }
      gl.attachShader(program, shader);
    } finally {
      gl.deleteShader(shader);
    }
  };
  const setup = () => {
    program = gl.createProgram()!;
    try {
      attach(gl.VERTEX_SHADER, vertex);
      attach(gl.FRAGMENT_SHADER, fragment);
      gl.linkProgram(program);
      if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
        throw new Error(`hurrah gpu: ${gl.getProgramInfoLog(program)}`);
      }
    } catch (error) {
      gl.deleteProgram(program);
      throw error;
    }
    gl.useProgram(program);
    array = gl.createVertexArray()!;
    viewport = gl.getUniformLocation(program, "viewport");
    time = gl.getUniformLocation(program, "clock");
    gl.uniform4f(gl.getUniformLocation(program, "tint"), r / 255, g / 255, b / 255, a);
    gl.uniform3f(gl.getUniformLocation(program, "velocity"), wind, speed, gravity);
    gl.uniform1ui(gl.getUniformLocation(program, "seed"), seed >>> 0);
  };
  if (!lost) {
    setup();
  }
  const onLoss = (event: Event) => {
    event.preventDefault();
    lost = true;
  };
  const onRestore = () => {
    setup();
    lost = false;
  };
  canvas.addEventListener("webglcontextlost", onLoss);
  canvas.addEventListener("webglcontextrestored", onRestore);
  const clear = () => {
    if (disposed || lost) {
      return;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };
  return {
    render(seconds) {
      if (disposed || lost) {
        return;
      }
      if (!Number.isFinite(seconds)) {
        throw new RangeError("hurrah gpu: expected finite time");
      }
      clear();
      const { width, height } = canvas;
      if (width === 0 || height === 0) {
        return;
      }
      gl.viewport(0, 0, width, height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindVertexArray(array);
      gl.uniform2f(viewport, width, height);
      gl.uniform3f(time, seconds % lifetime, lifetime, size);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    clear,
    destroy() {
      if (disposed) {
        return;
      }
      clear();
      disposed = true;
      canvas.removeEventListener("webglcontextlost", onLoss);
      canvas.removeEventListener("webglcontextrestored", onRestore);
      if (!lost) {
        gl.bindVertexArray(null);
        gl.deleteVertexArray(array);
        gl.useProgram(null);
        gl.deleteProgram(program);
      }
    },
  };
}

/** A stand-alone, seekable GPU particle cloud. Use a dedicated canvas with a sized bitmap. */
export function createGPUCloud({
  canvas,
  ...options
}: GPUCloudOptions & { canvas: HTMLCanvasElement }): GPUCloud | undefined {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  return gl ? makeLayer(canvas, gl, options) : undefined;
}

/**
 * A GPU cloud beneath the scene's normal particles. The cloud advances only while the scene
 * renders. Custom behaviors still run on the CPU for the foreground. With no WebGL2, only
 * the foreground is drawn, using Canvas 2D.
 */
export function gpu(options: GPUCloudOptions = {}): Renderer {
  return (canvas) => {
    let layer: GPUCloud;
    const painter = createWebGL({ background: (seconds) => layer.render(seconds) })(canvas);
    if (!painter) {
      return undefined;
    }
    const gl = canvas.getContext("webgl2");
    if (!gl) {
      return painter;
    }
    try {
      layer = makeLayer(canvas, gl, options);
    } catch (error) {
      painter.dispose?.();
      throw error;
    }
    let draws = 0;
    return {
      get limit() {
        return painter.limit;
      },
      get atlasUsage() {
        return painter.atlasUsage ?? 0;
      },
      get drawCalls() {
        return (painter.drawCalls ?? 0) + draws;
      },
      begin(width, height, seconds) {
        draws = seconds === undefined ? 0 : 1;
        painter.begin(width, height, seconds);
      },
      draw(p, look, a, b, c, d, x, y, ratio) {
        painter.draw(p, look, a, b, c, d, x, y, ratio);
      },
      end() {
        painter.end();
      },
      dispose() {
        layer.destroy();
        painter.dispose?.();
      },
    } satisfies Painter;
  };
}
