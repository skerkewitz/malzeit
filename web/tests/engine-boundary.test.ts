// Keeps the canvas engine free of Svelte and of the UI (ADR-6HK9Y68F).
import { describe, expect, it } from "vitest";

const sources = import.meta.glob("../src/engine/**/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const FORBIDDEN: [string, RegExp][] = [
  ["Svelte", /(?:from|import)\s*\(?\s*["']svelte(?:\/[^"']*)?["']/],
  ["a .svelte file", /["'][^"']*\.svelte["']/],
  ["the UI folder", /["'][^"']*\/ui\/[^"']*["']/],
];

describe("canvas engine boundary", () => {
  it("finds the engine sources", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(0);
  });

  for (const [file, text] of Object.entries(sources)) {
    for (const [what, pattern] of FORBIDDEN) {
      it(`${file} does not import ${what}`, () => {
        expect(text).not.toMatch(pattern);
      });
    }
  }
});
