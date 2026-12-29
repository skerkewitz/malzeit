// The text of a shape aligned right: where its words lie for the painters, a click and the search (shape-text and
// board-export specs, ADR-6JDYV798).
import { describe, expect, it } from "vitest";
import { drawnBox } from "../src/engine/drawnBox";
import { toSvg } from "../src/engine/export";
import { hits } from "../src/engine/hit";
import { piecesOf } from "../src/engine/search";
import { shapeFormatted } from "../src/engine/shapes";
import type { Measure } from "../src/engine/text";
import type { ShapeObject } from "../src/engine/types";

// Every character is half as wide as the font size.
const measure: Measure = (line, size, style = {}) => line.length * size * 0.5 + Math.max(0, line.length - 1) * (style.spacing ?? 0) * size;

/** Its text area ends 8 before its right side, at 292. */
const shape = (more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 300, h: 200, color: "#1e1e1e", width: 2, text: "Rack", textSize: 20, textAlign: "right", ...more });
const svg = (o: ShapeObject) => toSvg([o], measure, (size) => size, "white")!;
const ends = (o: ShapeObject) => piecesOf(o, "text", measure, 1).map((p) => p.x + p.w);

describe("text aligned right", () => {
  it("ends at the right of its area line by line, with the spaces typed there and without those at which a line wraps, as in the field", () => {
    expect(ends(shape({ text: "Rack\nlonger\none more" }))).toEqual([292, 292, 292]);
    expect(piecesOf(shape({ text: "Rack  " }), "text", measure, 1)).toMatchObject([{ text: "Rack  ", x: 232, w: 60 }]);
    const words = "a".repeat(20) + "   " + "b".repeat(20);
    expect(piecesOf(shape({ text: words }), "text", measure, 1)).toMatchObject([{ text: "a".repeat(20), x: 92 }, { text: "b".repeat(20), x: 92 }]);
    expect(piecesOf(shape({ text: words, textAlign: "left" }), "text", measure, 1)[0].text).toBe(`${"a".repeat(20)}  `);
  });

  it("ends there with Markdown and with letter spacing too", () => {
    for (const more of [{ text: "**Rack**", markdown: true as const }, { letterSpacing: 0.5 }, { text: "**Rack**", markdown: true as const, letterSpacing: 0.5 }]) expect(ends(shape(more))).toEqual([292]);
  });

  it("is placed by its right end in an SVG, and by one letter spacing more where it has one", () => {
    expect(svg(shape())).toMatch(/<g [^>]*text-anchor="end"[^>]*>\n<text x="292"/);
    expect(svg(shape({ letterSpacing: 0.5 }))).toMatch(/<text x="302"/);
    expect(svg(shape({ text: "**Rack**", markdown: true }))).toMatch(/<text x="292"[^>]* text-anchor="end" font-weight="bold"/);
    // Of a line in two fonts each run starts where the one before it ends.
    expect(svg(shape({ text: "a **b**", markdown: true }))).not.toContain("text-anchor");
  });

  it("is hit where its words are, plain and formatted, in a shape with nothing else to hit", () => {
    for (const more of [{}, { text: "**Rack**", markdown: true as const }]) {
      const bare = shape({ ...more, outline: "none" });
      expect([270, 150, 20].map((x) => hits(bare, x, 100, 4, measure))).toEqual([true, false, false]);
    }
  });

  it("makes the box around what is drawn no larger than the shape", () => {
    expect(drawnBox([shape({ outline: "none", fill: "#a5d8ff" })], measure, new Set())).toEqual({ x: 0, y: 0, w: 300, h: 200 });
  });

  it("leaves lists where they are in centred text", () => {
    const text = "Release\n- a\n- longer";
    const [right, centred] = (["right", "center"] as const).map((textAlign) => {
      const { textAlign: _, ...rest } = shape({ text, markdown: true });
      return shapeFormatted(textAlign === "right" ? { ...rest, textAlign } : rest, measure)!.layout;
    });
    expect(right.lines.slice(1)).toEqual(centred.lines.slice(1));
    expect(right.lines[0].runs[0].x + right.lines[0].runs[0].width).toBe(284);
  });
});
