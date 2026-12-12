import type { Scene } from "./scene.ts";
import type { Area } from "./types.ts";

export type DebugOptions = {
  /** Limit outlines for dense scenes. Metrics always include all particles. */
  limit?: number;
  /** Canvas-local origin, target or obstacle rectangles to highlight. */
  regions?: readonly Area[];
  /** Override the color of particle bounds and velocity lines. */
  color?: string;
};

/** Draw bounds, velocities and resource counts on a separate overlay. Call the return value to remove it. */
export function debugScene(
  scene: Scene,
  { limit = 120, regions = [], color = "#0cb7ad" }: DebugOptions = {}
): () => void {
  const { canvas } = scene;
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  const overlay = doc.createElement("canvas");
  const ctx = overlay.getContext("2d");
  if (!view || !ctx) {
    throw new Error("hurrah: debug overlay requires a browser canvas");
  }
  overlay.setAttribute("aria-hidden", "true");
  overlay.style.cssText = "position:fixed;pointer-events:none;z-index:2147483647";
  doc.body.append(overlay);
  let frame = 0;
  const stop = () => {
    view.cancelAnimationFrame(frame);
    overlay.remove();
  };
  const draw = () => {
    if (scene.destroyed || !canvas.isConnected) {
      stop();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (overlay.width !== width) {
      overlay.width = width;
    }
    if (overlay.height !== height) {
      overlay.height = height;
    }
    overlay.style.left = `${rect.left}px`;
    overlay.style.top = `${rect.top}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = "#ff5c00";
    for (const region of regions) {
      if (region.width !== undefined || region.height !== undefined) {
        ctx.strokeRect(region.x, region.y, region.width ?? 0, region.height ?? 0);
      } else {
        ctx.strokeRect(region.x - 4, region.y - 4, 8, 8);
      }
    }
    ctx.strokeStyle = color;
    ctx.beginPath();
    let shown = 0;
    for (const p of scene.inspect()) {
      if (p.age < 0) {
        continue;
      }
      if (shown++ >= limit) {
        break;
      }
      const r = (Math.max(p.w, p.h) * p.scale) / 2;
      ctx.moveTo(p.x + r, p.y);
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 5 * p.vx, p.y + 5 * p.vy);
    }
    ctx.stroke();
    const stats = scene.stats();
    const lines = [
      [
        `${stats.particles} live`,
        `${stats.droppedParticles} dropped`,
        `${Math.round(stats.fps)} fps`,
      ],
      [`${stats.updateMs.toFixed(1)} ms step`, `${stats.renderMs.toFixed(1)} ms draw`],
      [`${stats.drawCalls} draws`, `${Math.round(stats.atlasUsage * 100)}% atlas`],
    ];
    ctx.fillStyle = "#151515eb";
    ctx.fillRect(8, 8, Math.min(width - 16, 274), 66);
    ctx.font = "12px monospace";
    ctx.fillStyle = "#fff";
    for (const [index, line] of lines.entries()) {
      ctx.fillText(line.join("  ·  "), 17, 26 + index * 18);
    }
    frame = view.requestAnimationFrame(draw);
  };
  frame = view.requestAnimationFrame(draw);
  return stop;
}
