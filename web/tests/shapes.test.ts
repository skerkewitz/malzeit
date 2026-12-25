import { describe, expect, it } from "vitest";
import { boxOf } from "../src/engine/box";
import { sample, svgPath } from "../src/engine/path";
import { checkedCorners, cornersOf, drawnCorners, entryOf, grownHeight, kindOf, layoutShapeText, MAX_RADIUS, MORE_SHAPES, SHAPE_KINDS, shapePaths, shapePolygon, textArea, TEXT_MARGIN } from "../src/engine/shapes";
import { shape as shapeType } from "../src/engine/objects/shape";
import { pointInLoop } from "../src/engine/box";
import { LINE_HEIGHT, type Measure } from "../src/engine/text";
import type { ShapeEntry, ShapeObject } from "../src/engine/types";

// Every character is half as wide as the font size.
const measure: Measure = (line, size) => line.length * size * 0.5;

/** A shape of the chooser's entry `kind` in the box (100, 100, 200, 100); a rounded box is a
 * rectangle with a radius of 16, Square and Circle a rectangle and an ellipse. */
function shape(kind: ShapeEntry, extra: Partial<ShapeObject> = {}): ShapeObject {
  const held = kind === "roundrect" ? { shape: "rect" as const, radius: 16 } : { shape: kindOf(kind) };
  return { id: kind, type: "shape", ...held, x: 100, y: 100, w: 200, h: 100, color: "#1e1e1e", width: 3, ...extra };
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

describe("shapePaths (shape-tools spec, 'Six shapes')", () => {
  it("knows six shapes and two presets", () => {
    expect(SHAPE_KINDS.map((k) => k.kind)).toEqual(["rect", "square", "ellipse", "circle", "diamond", "roundrect", "cylinder", "cloud"]);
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

describe("corners (shape-tools spec, 'Corner radius', 'Too large a radius')", () => {
  it("holds one radius as a number, four that differ as a list, and none for sharp corners", () => {
    expect(checkedCorners(undefined)).toBeUndefined();
    expect(checkedCorners(12)).toBe(12);
    expect(checkedCorners(0)).toBeUndefined();
    expect(checkedCorners([5, 5, 5, 5])).toBe(5);
    expect(checkedCorners([0, 0, 0, 0])).toBeUndefined();
    expect(checkedCorners([0, 30, 0, 30])).toEqual([0, 30, 0, 30]);
    for (const wrong of [-1, 10000, NaN, "8", [1, 2, 3], [1, 2, 3, -4], null]) expect(checkedCorners(wrong), String(wrong)).toBeNull();
    expect(cornersOf({ radius: 7 })).toEqual([7, 7, 7, 7]);
    expect(cornersOf({})).toEqual([0, 0, 0, 0]);
  });

  it("draws quarter circles of the radius at the corners: One radius", () => {
    const o = shape("rect", { radius: 20 });
    const { outline } = shapePolygon(o);
    expect(boxOf(outline)).toEqual({ x: 100, y: 100, w: 200, h: 100 });
    // The corner of the box is outside, a point just inside the arc is inside.
    expect(pointInLoop(101, 101, outline)).toBe(false);
    expect(pointInLoop(100 + 20 - 20 * Math.SQRT1_2 + 1, 100 + 20 - 20 * Math.SQRT1_2 + 1, outline)).toBe(true);
    expect(svgPath(shapePaths(o).outline, String)).toMatch(/^M120 100 L280 100 C/);
  });

  it("rounds only the corners that have a radius: Each corner", () => {
    const { outline } = shapePolygon(shape("rect", { radius: [0, 30, 0, 30] }));
    expect(pointInLoop(100.5, 100.5, outline)).toBe(true);
    expect(pointInLoop(299, 101, outline)).toBe(false);
    expect(pointInLoop(299.5, 199.5, outline)).toBe(true);
    expect(pointInLoop(101, 199, outline)).toBe(false);
  });

  it("makes all four smaller by one factor where they do not fit, and keeps the values: A pill", () => {
    const pill = shape("rect", { w: 200, h: 60, radius: 9999 });
    expect(drawnCorners(pill).map((r) => Math.round(r * 1000) / 1000)).toEqual([30, 30, 30, 30]);
    expect(pill.radius).toBe(9999);
    expect(drawnCorners(shape("rect", { w: 40, h: 40, radius: 30 }))).toEqual([20, 20, 20, 20]);
    expect(drawnCorners(shape("rect", { w: 200, h: 200, radius: 30 }))).toEqual([30, 30, 30, 30]);
    expect(drawnCorners(shape("rect", { w: 100, h: 100, radius: [80, 20, 0, 0] }))).toEqual([80, 20, 0, 0]);
    expect(drawnCorners(shape("rect", { w: 100, h: 100, radius: [100, 100, 0, 0] }))).toEqual([50, 50, 0, 0]);
  });

  it("shows a rectangle with a radius as the rounded box", () => {
    expect(entryOf(shape("rect"))).toBe("rect");
    expect(entryOf(shape("rect", { radius: [0, 0, 4, 0] }))).toBe("roundrect");
    expect(entryOf(shape("ellipse"))).toBe("ellipse");
  });
});

describe("reading shapes (board-files spec, 'Rounded boxes of older malzeit')", () => {
  const raw = { id: "a", type: "shape", x: 0, y: 0, w: 160, h: 100, color: "#1e1e1e", width: 3 };

  it("turns an old rounded box into a rectangle with the radius it was drawn with", () => {
    expect(shapeType.check({ ...raw, shape: "roundrect" })).toEqual({ ...raw, shape: "rect", radius: 100 / 6 });
    expect(shapeType.check({ ...raw, shape: "roundrect", w: 400, h: 300 })).toMatchObject({ shape: "rect", radius: 24 });
  });

  it("keeps a radius, and refuses one that is none", () => {
    expect(shapeType.check({ ...raw, shape: "rect", radius: [1, 2, 3, 4] })).toMatchObject({ radius: [1, 2, 3, 4] });
    expect(shapeType.check({ ...raw, shape: "rect", radius: 0 })).not.toHaveProperty("radius");
    expect(shapeType.check({ ...raw, shape: "ellipse", radius: 8 })).toMatchObject({ radius: 8 });
    expect(shapeType.check({ ...raw, shape: "rect", radius: -2 })).toBeNull();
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

  it("keeps clear of round corners only where the margin is not enough: Text in a pill", () => {
    expect(textArea(shape("rect", { radius: 24 }))).toEqual(textArea(shape("rect")));
    const pill = shape("rect", { w: 200, h: 60, radius: 9999 });
    const a = textArea(pill);
    const inset = 30 * (1 - Math.SQRT1_2);
    expect(a.x).toBeCloseTo(100 + inset);
    expect(a.w).toBeCloseTo(200 - 2 * inset);
    // The area's corners lie on or inside the outline.
    const { outline } = shapePolygon(pill);
    for (const [x, y] of [[a.x + 0.5, a.y + 0.5], [a.x + a.w - 0.5, a.y + a.h - 0.5]]) expect(pointInLoop(x, y, outline)).toBe(true);
  });

  it("lies inside the outline for every kind", () => {
    for (const { kind } of SHAPE_KINDS) {
      const a = textArea(shape(kind));
      expect(a.x >= 100 && a.y >= 100 && a.x + a.w <= 300 && a.y + a.h <= 200, kind).toBe(true);
    }
  });
});

describe("the space around the text of a small shape (shape-text spec, ADR-6J5JYMNH)", () => {
  const KINDS = [...SHAPE_KINDS, ...MORE_SHAPES].map((k) => k.kind);
  const L: Partial<ShapeObject> = { corners: [[0, 0], [0.5, 0], [0.5, 0.5], [1, 0.5], [1, 1], [0, 1]] };
  const at = (kind: ShapeEntry, w: number, h: number, more: Partial<ShapeObject> = {}) => shape(kind, { x: 0, y: 0, w, h, ...(kind === "polygon" ? L : {}), ...more });

  it("is 8 from a shorter side of 44 on, and in proportion to it below", () => {
    expect(textArea(at("rect", 200, 44))).toEqual({ x: 8, y: 8, w: 184, h: 28 });
    expect(textArea(at("rect", 45, 200))).toEqual({ x: 8, y: 8, w: 29, h: 184 });
    expect(textArea(at("rect", 200, 22))).toEqual({ x: 4, y: 4, w: 192, h: 14 });
    expect(textArea(at("rect", 22, 200))).toEqual({ x: 4, y: 4, w: 14, h: 192 });
  });

  it("scales the text area of every kind with the shape, low, narrow or with round corners", () => {
    for (const kind of KINDS) {
      for (const [w, h, radius = 0] of [[200, 44], [44, 200], [44, 44], [200, 44, MAX_RADIUS], [44, 200, 30]] as [number, number, number?][]) {
        const whole = textArea(at(kind, w, h, { radius }));
        const half = textArea(at(kind, w / 2, h / 2, { radius: radius === MAX_RADIUS ? radius : radius / 2 }));
        for (const side of ["x", "y", "w", "h"] as const) expect(half[side], `${kind} ${w} x ${h}: ${side}`).toBeCloseTo(side === "w" || side === "h" ? Math.max(1, whole[side] / 2) : whole[side] / 2);
      }
    }
  });

  it("a growing shape has room for its text at the height it gets, also where a taller one is narrower inside", () => {
    for (let w = 40; w < 160; w += 1) {
      for (const textSize of [6, 8, 10]) {
        const o = at("rect", w, 4, { fit: "grow", textSize, text: "one two three four" });
        const h = grownHeight(o, measure);
        expect(grownHeight({ ...o, h }, measure), `${w} wide, text ${textSize}`).toBe(h);
      }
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

  it("goes by the formatted text of a Markdown shape, and by the source while it is written", () => {
    const s = shape("rect", { fit: "grow", markdown: true, text: `[plan](https://example.com/${"long".repeat(60)})` });
    expect(grownHeight(s, measure)).toBe(100);
    expect(grownHeight(s, measure, s.text)).toBeGreaterThan(200);
    expect(grownHeight(shape("rect", { fit: "grow", markdown: true, text: "# a\n# b\n# c" }), measure)).toBeGreaterThan(3 * 1.6 * 24 * LINE_HEIGHT);
  });

  it("never makes a shape shorter, and leaves shapes that do not grow alone", () => {
    expect(grownHeight(shape("rect", { fit: "grow", text: "API" }), measure)).toBe(100);
    expect(grownHeight(shape("rect", { text: long }), measure)).toBe(100);
    expect(grownHeight(shape("rect", { fit: "overflow", text: long }), measure)).toBe(100);
  });
});
