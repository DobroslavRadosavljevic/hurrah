import type { Shape } from "../types.ts";
import { circle } from "./circle.ts";
import { rect } from "./rect.ts";

/** Classic confetti: three paper strips for each round dot. */
export const confettiShapes: readonly Shape[] = [rect({ weight: 3 }), circle()];
