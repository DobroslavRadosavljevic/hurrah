/** A function of lifetime progress. Some easing curves deliberately overshoot. */
export type Easing = (time: number) => number;

export const linear: Easing = (t) => t;
export const easeOut: Easing = (t) => t * (2 - t);
export const easeOutCubic: Easing = (t) => 1 - (1 - t) ** 3;
export const easeInOut: Easing = (t) => t * t * (3 - 2 * t);
export const elastic: Easing = (t) =>
  t === 0 || t === 1 ? t : 1 - 2 ** (-10 * t) * Math.cos(6.5 * Math.PI * t);
export const springEase: Easing = (t) => 1 - Math.exp(-7 * t) * Math.cos(2.5 * Math.PI * t);
export { springEase as spring };
export const bounce: Easing = (t) => {
  const multiple = 7.5625;
  if (t < 1 / 2.75) {
    return multiple * t * t;
  }
  if (t < 2 / 2.75) {
    return multiple * (t - 1.5 / 2.75) ** 2 + 0.75;
  }
  if (t < 2.5 / 2.75) {
    return multiple * (t - 2.25 / 2.75) ** 2 + 0.9375;
  }
  return multiple * (t - 2.625 / 2.75) ** 2 + 0.984375;
};

export const easing: Readonly<
  Record<
    "linear" | "easeOut" | "easeOutCubic" | "easeInOut" | "elastic" | "spring" | "bounce",
    Easing
  >
> = { linear, easeOut, easeOutCubic, easeInOut, elastic, spring: springEase, bounce };
