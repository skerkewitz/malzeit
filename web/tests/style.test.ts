import { describe, expect, it } from "vitest";
import { COLORS, DEFAULT_STYLE, textSizeFor, WIDTHS } from "../src/engine/style";

describe("style", () => {
  it("has the six colours of the spec", () => {
    expect(COLORS.map((c) => c.value)).toEqual(["#1e1e1e", "#e03131", "#1971c2", "#2f9e44", "#f08c00", "#868e96"]);
  });

  it("has the three widths of the spec", () => {
    expect(WIDTHS.map((w) => w.value)).toEqual([1.5, 3, 6]);
  });

  it("starts with black and medium", () => {
    expect(DEFAULT_STYLE).toEqual({ color: "#1e1e1e", width: 3 });
  });

  it("gives text the size of the width", () => {
    expect([1.5, 3, 6].map(textSizeFor)).toEqual([16, 24, 36]);
  });
});
