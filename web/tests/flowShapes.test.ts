// The further shapes of a flowchart (shape-tools spec, "More shapes"; ADR-6HYD84K8).
import { describe, expect, it } from "vitest";
import { boxOf, pointInLoop } from "../src/engine/box";
import { FORMAT_VERSION, parseBoard, serializeBoard } from "../src/engine/format";
import { hits } from "../src/engine/hit";
import { entryOf, grownHeight, isShapeKind, kindOf, MORE_SHAPES, shapePolygon, textArea } from "../src/engine/shapes";
import { reshaped } from "../src/engine/style";
import type { ShapeKind, ShapeObject } from "../src/engine/types";

const base: ShapeObject = { id: "a", type: "shape", shape: "rect", x: 100, y: 100, w: 240, h: 120, color: "#1e1e1e", width: 3 };
const kinds = MORE_SHAPES.map((s) => s.kind);
const sizes = [[240, 120], [80, 200], [600, 40], [30, 30], [160, 160]] as const;
const measure = (line: string, size: number) => line.length * size * 0.5;
const of = (shape: ShapeKind, extra: Partial<ShapeObject> = {}): ShapeObject => ({ ...base, shape, ...(shape === "polygon" && { corners: [[0.5, 0], [1, 1], [0, 1]] }), ...(shape === "arc" && { arcStart: 0, arcEnd: 0 }), ...extra });

describe.each(kinds)("the shape %s", (kind) => {
  it.each(sizes)("fills its box and holds its text area at %i x %i", (w, h) => {
    const o = of(kind, { w, h });
    const { outline } = shapePolygon(o);
    const box = boxOf(outline);
    for (const [is, wanted] of [[box.x, 100], [box.y, 100], [box.w, w], [box.h, h]]) expect(Math.abs(is - wanted)).toBeLessThan(0.5);
    if (w < 60 || h < 60) return; // The margins alone fill a shape this small.
    const a = textArea(o);
    for (const [x, y] of [[a.x, a.y], [a.x + a.w, a.y], [a.x + a.w, a.y + a.h], [a.x, a.y + a.h]]) expect(pointInLoop(x, y, outline), `${x}, ${y}`).toBe(true);
  });

  it("is its own entry and kind, grows with its text and comes back from a file", () => {
    expect([isShapeKind(kind), kindOf(kind), entryOf(of(kind))]).toEqual([true, kind, kind]);
    const o = of(kind, { fit: "grow", text: "word ".repeat(40) });
    expect(grownHeight(o, measure)).toBeGreaterThan(200);
    expect(parseBoard(serializeBoard([o]))).toEqual({ objects: [o], pictures: [] });
    expect(JSON.parse(serializeBoard([o])).malzeit).toBe(FORMAT_VERSION);
  });

  it("takes the form from a shape with a radius and a meaning, and gives it back", () => {
    const step = reshaped(base, "step") as ShapeObject;
    const after = reshaped(step, kind) as ShapeObject;
    expect(after).toMatchObject({ shape: kind });
    expect(after).not.toHaveProperty("meaning");
    expect(after).not.toHaveProperty("radius");
    expect(entryOf(reshaped(after, "rect") as ShapeObject)).toBe("rect");
  });
});

describe("their outlines", () => {
  const points = (kind: ShapeKind) => shapePolygon(of(kind)).outline;

  it("lean and narrow by a quarter of the shorter side", () => {
    expect(points("hexagon")).toEqual([130, 100, 310, 100, 340, 160, 310, 220, 130, 220, 100, 160]);
    expect(points("parallelogram-right")).toEqual([130, 100, 340, 100, 310, 220, 100, 220]);
    expect(points("parallelogram-left")).toEqual([100, 100, 310, 100, 340, 220, 130, 220]);
    expect(points("trapezoid")).toEqual([130, 100, 310, 100, 340, 220, 100, 220]);
    expect(points("trapezoid-down")).toEqual([100, 100, 340, 100, 310, 220, 130, 220]);
    expect(points("flag")).toEqual([100, 100, 340, 100, 340, 220, 100, 220, 130, 160]);
  });

  it("are hit at the inner lines and nowhere else inside", () => {
    const hit = (o: ShapeObject, x: number, y: number) => hits(o, x, y, 6, measure);
    const box = of("double-box");
    expect([hit(box, 115, 160), hit(box, 325, 160), hit(box, 220, 160), hit(box, 220, 130), hit(box, 220, 190)]).toEqual([true, true, false, false, false]);
    const circle = of("double-circle", { w: 240, h: 240 });
    expect([hit(circle, 120, 220), hit(circle, 220, 120), hit(circle, 220, 220)]).toEqual([true, true, false]);
  });

  it("leave the notch of a flag and the corners of a hexagon outside, also when filled", () => {
    const hit = (kind: ShapeKind, x: number, y: number) => hits(of(kind, { fill: "#d0ebff" }), x, y, 2, measure);
    expect([hit("flag", 110, 160), hit("flag", 160, 160), hit("hexagon", 105, 105), hit("hexagon", 160, 160)]).toEqual([false, true, false, true]);
  });
});

it("makes a double circle even and keeps its proportions, as Circle does", () => {
  expect(reshaped(base, "double-circle")).toEqual({ ...base, shape: "double-circle", x: 160, w: 120, h: 120, keepRatio: true });
  expect((reshaped({ ...base, keepRatio: true }, "hexagon") as ShapeObject).keepRatio).toBe(true);
});
