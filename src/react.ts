import { createScene } from "./scene.ts";
import type { Scene, SceneOptions } from "./scene.ts";

/** Pass React's own hooks so importing hurrah never requires a second React instance. */
export interface ReactHooks {
  useRef<T>(this: void, value: T): { current: T };
  useEffect(this: void, setup: () => void | (() => void), deps: readonly unknown[]): void;
}

export type UseScene = (
  canvas: { current: HTMLCanvasElement | null },
  options?: Omit<SceneOptions, "canvas">
) => { current: Scene | null };

/**
 * Create the hook once at module scope with createUseScene({ useEffect, useRef }).
 * Attach the canvas ref to a mounted canvas. Memoize options to retain the scene
 * across renders. The returned scene ref is ready after mount and reset on teardown.
 */
export function createUseScene({ useEffect, useRef }: ReactHooks): UseScene {
  return function useScene(canvas, options) {
    const scene = useRef<Scene | null>(null);
    useEffect(() => {
      if (!canvas.current) {
        return undefined;
      }
      const current = createScene({ ...options, canvas: canvas.current });
      scene.current = current;
      return () => {
        scene.current = null;
        current.destroy();
      };
    }, [canvas, options]);
    return scene;
  };
}
