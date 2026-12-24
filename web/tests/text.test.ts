import { describe, expect, it } from "vitest";
import { splitLines, type Measure } from "../src/engine/text";
import { restyle } from "../src/engine/commands";
import { textBox, textFormatted, textLines } from "../src/engine/textObject";
import { transform } from "../src/engine/transform";
import type { TextObject } from "../src/engine/types";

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

describe("a text with a width (text-tool spec, \"The width of a text\")", () => {
  // Every letter is 10 wide at size 20.
  const measure: Measure = (line, size) => line.length * size * 0.5;
  const caption: TextObject = { id: "t", type: "text", x: 10, y: 20, w: 100, text: "one two three\nfour", size: 20, color: "#000" };

  it("wraps there, keeps typed breaks, and is as high as its lines", () => {
    expect(textLines(caption, measure)).toEqual(["one two", "three", "four"]);
    expect(textBox(caption, measure)).toEqual({ x: 10, y: 20, w: 100, h: 75 });
    // The box is as wide as the width, also when the lines are shorter.
    expect(textBox({ ...caption, w: 500 }, measure)).toEqual({ x: 10, y: 20, w: 500, h: 50 });
  });

  it("breaks a word that is too long, and any word after a hyphen or at a dash", () => {
    expect(textLines({ ...caption, text: "abcdefghijklm" }, measure)).toEqual(["abcdefghij", "klm"]);
    expect(textLines({ ...caption, text: "drag-and-drop" }, measure)).toEqual(["drag-and-", "drop"]);
    expect(textLines({ ...caption, text: "before—after" }, measure)).toEqual(["before—", "after"]);
    // A minus stays with its number.
    expect(textLines({ ...caption, text: "minus of -500" }, measure)).toEqual(["minus of", "-500"]);
  });

  it("wraps formatted text behind its bullet, also after a hyphen", () => {
    const { layout } = textFormatted({ ...caption, w: 124, markdown: true, text: "- one two three\n- **drag**-and-drop" }, measure)!;
    const lines = layout.lines.map((l) => l.runs.map((r) => r.text).join("").trimEnd());
    expect(lines).toEqual(["one two", "three", "drag-and-", "drop"]);
    expect(layout.lines[1].runs[0].x).toBe(layout.lines[0].runs[0].x);
    expect(textBox({ ...caption, w: 124, markdown: true, text: "- a" }, measure).w).toBe(124);
  });

  it("scales the width with the size, so that the lines stay", () => {
    const twice = transform(caption, { sx: 2, sy: 2, tx: 0, ty: 0 }) as TextObject;
    expect(twice).toMatchObject({ w: 200, size: 40 });
    expect(textLines(twice, measure)).toEqual(textLines(caption, measure));
    const { w: _, ...label } = caption;
    expect(transform(label, { sx: 2, sy: 2, tx: 0, ty: 0 })).not.toHaveProperty("w");
  });

  it("takes a width from the controls, at least its size, and gives it back", () => {
    const after = (textWidth: number | null) => {
      const op = restyle([caption], new Set(["t"]), { textWidth }, measure);
      return op?.kind === "update" ? op.items[0].after : null;
    };
    expect(after(250)).toEqual({ ...caption, w: 250 });
    expect(after(3)).toEqual({ ...caption, w: 20 });
    const { w: _, ...label } = caption;
    expect(after(null)).toEqual(label);
    expect(after(null)).not.toHaveProperty("w");
    expect(after(NaN)).toBeNull();
  });
});
