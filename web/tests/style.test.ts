import { describe, expect, it } from "vitest";
import { COLORS, DEFAULT_STYLE, NOTE_COLORS, textSizeFor, WIDTHS } from "../src/engine/style";

describe("style", () => {
  it("has the six colours of the spec", () => {
    expect(COLORS.map((c) => c.value)).toEqual(["#1e1e1e", "#e03131", "#1971c2", "#2f9e44", "#f08c00", "#868e96"]);
  });

  it("has the three widths of the spec", () => {
    expect(WIDTHS.map((w) => w.value)).toEqual([1.5, 3, 6]);
  });

  it("has the six note colours of the spec, yellow first", () => {
    expect(NOTE_COLORS.map((c) => c.value)).toEqual(["#ffec99", "#ffd8a8", "#fcc2d7", "#d0bfff", "#a5d8ff", "#b2f2bb"]);
  });

  it("starts with black, medium and a yellow note", () => {
    expect(DEFAULT_STYLE).toEqual({ color: "#1e1e1e", width: 3, noteColor: "#ffec99" });
  });

  it("gives text the size of the width", () => {
    expect([1.5, 3, 6].map(textSizeFor)).toEqual([16, 24, 36]);
  });
});
