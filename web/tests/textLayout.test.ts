import { describe, expect, it } from "vitest";
import { LINE_HEIGHT, type Measure } from "../src/engine/text";
import { blockHeight, layoutText } from "../src/engine/textLayout";

// Every character is half as wide as the font size.
const measure: Measure = (line, size) => line.length * size * 0.5;
const long = "word ".repeat(40).trim();

describe("layoutText (design of add-shapes, 'Text layout shared with notes')", () => {
  it("keeps the size when the text fits, in every way of fitting", () => {
    for (const fit of ["shrink", "grow", "overflow"] as const) {
      expect(layoutText("API", 200, 100, 24, fit, measure)).toEqual({ size: 24, lines: ["API"] });
    }
  });

  it("shrinks until the lines fit the height", () => {
    const layout = layoutText(long, 200, 100, 24, "shrink", measure);
    expect(layout.size).toBeLessThan(24);
    expect(blockHeight(layout.lines.length, layout.size)).toBeLessThanOrEqual(100);
  });

  it("keeps the size for grow and overflow, however tall the lines become", () => {
    for (const fit of ["grow", "overflow"] as const) {
      const layout = layoutText(long, 200, 100, 24, fit, measure);
      expect(layout.size).toBe(24);
      // Twelve-pixel characters: sixteen in a line of 200, so three words of four and spaces.
      expect(layout.lines.length).toBeGreaterThan(10);
    }
  });

  it("measures the height of lines", () => {
    expect(blockHeight(3, 24)).toBe(3 * LINE_HEIGHT * 24);
  });
});
