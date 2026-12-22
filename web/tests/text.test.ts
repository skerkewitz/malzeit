import { describe, expect, it } from "vitest";
import { splitLines, type Measure } from "../src/engine/text";
import { textBox, textFormatted } from "../src/engine/textObject";

describe("splitLines", () => {
  it("splits on every kind of line break", () => {
    expect(splitLines("one\ntwo\r\nthree\rfour")).toEqual(["one", "two", "three", "four"]);
  });

  it("keeps empty lines", () => {
    expect(splitLines("a\n\nb\n")).toEqual(["a", "", "b", ""]);
  });
});

describe("textBox", () => {
  it("is as wide as the longest line and 1.25 sizes high per line", () => {
    const measure: Measure = (line, size) => line.length * size * 0.5;
    const box = textBox({ id: "t", type: "text", x: 10, y: 20, text: "one\nthree", size: 16, color: "#000" }, measure);
    expect(box).toEqual({ x: 10, y: 20, w: 40, h: 40 });
  });
});

describe("a text with Markdown on (text-tool spec, \"Headings in a text\")", () => {
  const styled: Measure = (line, size, style) => line.length * size * (style?.bold ? 0.6 : 0.5);
  const text = { id: "t", type: "text", x: 10, y: 20, text: "# Plan\nship", size: 20, color: "#000", markdown: true } as const;

  it("takes up the room of its formatted lines, the heading larger than its size", () => {
    const box = textBox(text, styled);
    expect(box.x).toBe(10);
    expect(box.w).toBeCloseTo(4 * 32 * 0.6);
    expect(box.h).toBeCloseTo((32 + 20) * 1.25);
  });

  it("shows as typed, in the same box, without marks or with Markdown off", () => {
    const { markdown: _on, ...plain } = text;
    expect(textFormatted(plain, styled)).toBeNull();
    const label = { ...plain, text: "a_b * c\r\n\n  d" };
    expect(textFormatted({ ...label, markdown: true }, styled)).toBeNull();
    expect(textBox({ ...label, markdown: true }, styled)).toEqual(textBox(label, styled));
    // A backslash that makes a mark literal is not shown, so the text is formatted.
    expect(textFormatted({ ...text, text: "\\*a\\*" }, styled)?.layout.lines[0].runs[0].text).toBe("*a*");
  });
});
