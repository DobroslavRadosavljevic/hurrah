import { preset } from "../preset.ts";
import type { Preset } from "../preset.ts";
import { text } from "../shapes/text.ts";

/** Party emoji. Pass your own: `emoji({ shapes: [text("🚀")] })`. */
export const emoji: Preset = preset({
  count: 34,
  spread: 85,
  speed: 0.9,
  shapes: [text("🎉"), text("🥳"), text("✨"), text("🎊")],
});
