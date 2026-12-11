import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";

/**
 * One lint run for the whole repo (`bun run lint`): the engine, its tests and scripts, the demo
 * and the docs islands, each file under the tsconfig nearest to it.
 * - Rules: Ultracite's `core` and `react` presets, as published. A rule is turned off below only
 *   when it fights the engine, with the reason next to it.
 * - Type-aware rules and the type check run in the same process: Oxlint 1.92+ finds `tsrs-lint`
 *   (tsrs, the Rust port of TypeScript 7) and uses it in place of oxlint-tsgolint, and
 *   `typeCheck` reports type errors too, so there is no separate `tsc` step. Both are root-only.
 * @see https://www.ultracite.ai/docs/configuration
 * @see https://oxc.rs/docs/guide/usage/linter/type-aware
 * @see https://github.com/oxc-project/tsrs#type-aware-lint
 */
export default defineConfig({
  env: core.env,
  extends: [core, react],
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    "website/.blume/**",
    "website/.alchemy/**",
    // Written by tsnapi on build and compared byte for byte: never linted or formatted.
    "__snapshots__/**",
  ],
  options: { typeAware: true, typeCheck: true },
  rules: {
    // Counters and bit math are the engine's core: `index++` in every hot loop, `>>> 0` and
    // `Math.imul` in the seeded random source, bit interleaving in the Z-order key of `form()`.
    "no-plusplus": "off",
    "no-bitwise": "off",
    // Noise for math and draw code: a nested ternary picks one of three values in one line, a
    // frame or a step function is long on purpose (one pass over the particles), inline comments
    // explain a constant where it is, and regexes here are short single-use matches.
    "no-nested-ternary": "off",
    complexity: "off",
    "no-inline-comments": "off",
    "prefer-named-capture-group": "off",
    // Style the repo does not use: it writes both function declarations and arrows, `type` for
    // data and `interface` for extensible contracts (Behavior, Shape, Painter), and order by reading
    // flow (a helper may sit under its caller).
    "func-style": "off",
    "typescript/consistent-type-definitions": "off",
    "no-use-before-define": "off",
    // Method syntax on Behavior, Shape and Painter is what keeps them bivariant: a behavior written
    // for a narrower particle still fits `Behavior` (the property form would reject it).
    "typescript/method-signature-style": "off",
    // `burst()` and `stream()` wrap the frame loop's callback in a promise; that is what `new
    // Promise` is for.
    "promise/avoid-new": "off",
    // `void` is how a hook says "returns nothing": `step` returns `boolean | void`.
    "typescript/no-invalid-void-type": "off",
    // The engine reads typed arrays and particle lists by index inside loops that hold the bound.
    // With `noUncheckedIndexedAccess` each read is `T | undefined`, and `!` states the bound the
    // loop already keeps; a `?? 0` fallback would hide an out-of-range bug instead of failing.
    "typescript/no-non-null-assertion": "off",
    // Ultracite asks for `async` on every promise function and `return await` on every returned
    // promise. A preset that returns `burst()` (a `Promise<void>`) then reads `return await
    // burst()`, which this rule would flag as returning a void value. Allow it only inside a
    // function that returns `void` or `Promise<void>` itself, so a stray void elsewhere still fails.
    // A behavior keeps its per-particle data in `particle.state`, an untyped bag on purpose (one
    // reused object per particle, any behavior may add keys); each behavior reads its own keys back
    // with one cast. Pool reuse (`pool.pop() ?? ({} as Particle)`) is the same: an object filled
    // field by field right after. A typed state API would cost an object per behavior per particle.
    "typescript/no-unsafe-type-assertion": "off",
    // `p.x = p.px = x` and `context.fillStyle = fill = color` keep two copies of one value in step
    // in one statement: the place and its last place, the canvas state and its cache.
    "no-multi-assign": "off",
    // It fights `typescript/consistent-return`: a function that returns a value on some paths
    // (a `Stage`, a `Cell`) says `return undefined` on the others, by name.
    "unicorn/no-useless-undefined": "off",
    // `if (options.flag)` and `if (label)` mean "set and not empty" here, which is what a nullable
    // boolean or string test reads as. Numbers, objects, unions and `any` stay strict.
    "typescript/strict-boolean-expressions": [
      "error",
      { allowNullableBoolean: true, allowNullableString: true },
    ],
    "typescript/no-confusing-void-expression": [
      "error",
      { ignoreArrowShorthand: true, ignoreVoidReturningFunctions: true },
    ],
  },
  overrides: [
    {
      // Evaluated in the page as plain JavaScript by `api-check.ts` (agent-browser `eval`), so it
      // imports the dev server's modules by URL with no types, and its last value is the promise
      // the runner awaits. Type-aware "unsafe any" rules cannot hold for it.
      files: ["scripts/api-check-page.js"],
      rules: {
        // It fakes thenables on purpose, to check that the engine never awaits them.
        "unicorn/no-thenable": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-return": "off",
        "typescript/no-floating-promises": "off",
      },
    },
    {
      // The package source is built with `isolatedDeclarations` (src/tsconfig.json), so an exported
      // `const stages: Map<K, V> = new Map()` must carry its type on the name. This rule's Oxlint
      // port does not read that option and would move the type onto `new Map<K, V>()`, which the
      // declaration build then rejects (TS9010).
      files: ["src/**"],
      rules: { "typescript/consistent-generic-constructors": "off" },
    },
    {
      // Blume makes each file in `website/islands` a component named after the file (`<Demo>`),
      // so these files are PascalCase.
      files: ["website/islands/**"],
      rules: { "unicorn/filename-case": "off" },
    },
    {
      // Measurements run one at a time on purpose: two presets traced at once would share the CPU
      // and the frame gaps would measure each other.
      files: ["scripts/**"],
      rules: { "no-await-in-loop": "off" },
    },
  ],
});
