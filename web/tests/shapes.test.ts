import { describe, expect, it } from "vitest";
import { boxOf } from "../src/engine/box";
import { sample, svgPath } from "../src/engine/path";
import { grownHeight, layoutShapeText, SHAPE_KINDS, shapePaths, shapePolygon, textArea, TEXT_MARGIN } from "../src/engine/shapes";
import { LINE_HEIGHT, type Measure } from "../src/engine/text";
import type { ShapeKind, ShapeObject } from "../src/engine/types";

// Every character is half as wide as the font size.
const measure: Measure = (line, size) => line.length * size * 0.5;

function shape(kind: ShapeKind, extra: Partial<ShapeObject> = {}): ShapeObject {
  return { id: kind, type: "shape", shape: kind, x: 100, y: 100, w: 200, h: 100, color: "#1e1e1e", width: 3, ...extra };
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

describe("shapePaths (shape-tools spec, 'Six shapes')", () => {
  it("knows six kinds", () => {
    expect(SHAPE_KINDS.map((k) => k.kind)).toEqual(["rect", "ellipse", "diamond", "roundrect", "cylinder", "cloud"]);
  });

  it("fills the box with every kind", () => {
    for (const { kind } of SHAPE_KINDS) {
      const box = boxOf(sample(shapePaths(shape(kind)).outline));
      expect([near(box.x, 100), near(box.y, 100), near(box.w, 200), near(box.h, 100)], kind).toEqual([true, true, true, true]);
    }
  });

  it("puts a diamond's corners at the middles of the box's sides", () => {
    const points = shapePolygon(shape("diamond", { x: 100, y: 100, w: 200, h: 100 })).outline;
    expect(points).toEqual([200, 100, 300, 150, 200, 200, 100, 150]);
  });

  it("draws a cylinder's front top edge as a detail over the fill", () => {
    const { detail } = shapePolygon(shape("cylinder"));
    expect(detail.length).toBeGreaterThan(4);
    expect(shapePolygon(shape("rect")).detail).toEqual([]);
  });

  it("draws the same cloud for the same box, and one with more bulges for a longer box", () => {
    expect(shapePaths(shape("cloud"))).toEqual(shapePaths(shape("cloud")));
    const bulges = (s: ShapeObject) => shapePaths(s).outline.filter((p) => p.op === "C").length;
    expect(bulges(shape("cloud", { w: 400, h: 100 }))).toBeGreaterThan(bulges(shape("cloud", { w: 100, h: 100 })));
  });

  it("writes SVG paths with the same curves", () => {
    expect(svgPath(shapePaths(shape("rect")).outline, String)).toBe("M100 100 L300 100 L300 200 L100 200 Z");
    expect(svgPath(shapePaths(shape("ellipse")).outline, String)).toMatch(/^M300 150 C/);
  });
});

describe("textArea (shape-text spec, 'Text sits in the middle of the shape')", () => {
  it("is the box less the margin for a rectangle", () => {
    expect(textArea(shape("rect"))).toEqual({ x: 108, y: 108, w: 184, h: 84 });
  });

  it("is the middle half of a diamond and the inner rectangle of an ellipse", () => {
    expect(textArea(shape("diamond"))).toEqual({ x: 150 + TEXT_MARGIN, y: 125 + TEXT_MARGIN, w: 100 - 2 * TEXT_MARGIN, h: 50 - 2 * TEXT_MARGIN });
    const e = textArea(shape("ellipse"));
    expect(e.w).toBeCloseTo(200 / Math.SQRT2 - 2 * TEXT_MARGIN);
    expect(e.x + e.w / 2).toBeCloseTo(200);
  });

  it("lies inside the outline for every kind", () => {
    for (const { kind } of SHAPE_KINDS) {
      const a = textArea(shape(kind));
      expect(a.x >= 100 && a.y >= 100 && a.x + a.w <= 300 && a.y + a.h <= 200, kind).toBe(true);
    }
  });
});

describe("shape text layout (shape-text spec, 'How the text fits')", () => {
  const long = "word ".repeat(40).trim();

  it("centres the lines in the text area", () => {
    const layout = layoutShapeText(shape("rect"), "API", measure);
    expect(layout.lines).toEqual(["API"]);
    expect(layout.size).toBe(24);
    expect(layout.top).toBeCloseTo(150 - (LINE_HEIGHT * 24) / 2);
  });

  it("shrinks a long text into the shape", () => {
    const layout = layoutShapeText(shape("rect"), long, measure);
    expect(layout.size).toBeLessThan(24);
    expect(layout.lines.length * LINE_HEIGHT * layout.size).toBeLessThanOrEqual(84);
  });

  it("keeps the size when it grows or overflows", () => {
    for (const fit of ["grow", "overflow"] as const) {
      const layout = layoutShapeText(shape("rect", { fit }), long, measure);
      expect(layout.size).toBe(24);
      expect(layout.top).toBeLessThan(108);
    }
  });

  it("takes the text size of the shape", () => {
    expect(layoutShapeText(shape("rect", { textSize: 36 }), "API", measure).size).toBe(36);
  });
});

describe("grownHeight (shape-text spec, 'Shape text and resizing')", () => {
  const long = "word ".repeat(40).trim();

  it("makes a growing shape tall enough for its text", () => {
    const s = shape("rect", { fit: "grow", text: long });
    const h = grownHeight(s, measure);
    expect(h).toBeGreaterThan(100);
    const area = textArea({ ...s, h });
    const lines = layoutShapeText({ ...s, h }, long, measure).lines.length;
    expect(area.h).toBeGreaterThanOrEqual(lines * LINE_HEIGHT * 24 - 1e-6);
  });

  it("needs more height in a diamond than in a rectangle", () => {
    const text = "one two three four five six";
    expect(grownHeight(shape("diamond", { fit: "grow", text }), measure)).toBeGreaterThan(grownHeight(shape("rect", { fit: "grow", text }), measure));
  });

  it("never makes a shape shorter, and leaves shapes that do not grow alone", () => {
    expect(grownHeight(shape("rect", { fit: "grow", text: "API" }), measure)).toBe(100);
    expect(grownHeight(shape("rect", { text: long }), measure)).toBe(100);
    expect(grownHeight(shape("rect", { fit: "overflow", text: long }), measure)).toBe(100);
  });
});
