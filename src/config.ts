import type { MotionPreference } from "./types.ts";

export type Configuration = { reducedMotion?: MotionPreference };
const defaults: Configuration = { reducedMotion: "ignore" };

/** Global motion policy. Return a cleanup function for temporary overrides. */
export function configure(options: Configuration): () => void {
  const previous = { ...defaults };
  Object.assign(defaults, options);
  return () => {
    Object.assign(defaults, previous);
  };
}

/** A policy only limits motion when the viewer asks for it. */
export function motionScale(
  preference: MotionPreference | undefined = defaults.reducedMotion
): number {
  if (
    !preference ||
    preference === "ignore" ||
    !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return 1;
  }
  return preference === "reduce" ? 0.25 : 0;
}
