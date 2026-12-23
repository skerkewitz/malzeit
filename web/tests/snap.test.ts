// What things snap to (layout spec), without a browser.
import { describe, expect, it } from "vitest";
import { gridStep, guidesOf, snapBox, snapBoxes, snapCorner } from "../src/engine/snap";
import { SelectTool } from "../src/engine/tools/select";
import { ShapeTool } from "../src/engine/tools/shape";
import type { BoardObject } from "../src/engine/types";
import { box, drag, fakeToolContext, measure, segment } from "./fakeToolContext";

const target = { x: 100, y: 100, w: 50, h: 50 };
const lines = (step: number | null) => () => ({ squares: step ? { step, x: 0, y: 0 } : null, lines: { x: [], y: [] }, reach: 0 });
const near = { boxes: [target], grid: lines(null) };
const stroke = (id: string, x1: number, y1: number, x2: number, y2: number) => ({ id, type: "stroke", points: [x1, y1, x2, y2], color: "#000", width: 2 }) as BoardObject;
const AREA = { x: 0, y: 0, w: 1000, h: 800 };

describe("snapBox", () => {
  it("goes to the nearest edge or middle within reach, each way by itself", () => {
    // The right edge at 97 to 100; no line near vertically.
    expect(snapBox({ x: 77, y: 300, w: 20, h: 20 }, near, 6)).toEqual({ x: 3, y: 0 });
    // Middle to middle: 125.
    expect(snapBox({ x: 113, y: 300, w: 20, h: 20 }, near, 6)).toEqual({ x: 2, y: 0 });
    expect(snapBox({ x: 60, y: 300, w: 20, h: 20 }, near, 6)).toEqual({ x: 0, y: 0 });
  });

  it("does not line an edge up with a middle", () => {
    expect(snapBox({ x: 124, y: 300, w: 200, h: 20 }, near, 6).x).toBe(0);
  });

  it("goes to the grid where no object is near", () => {
    expect(snapBox({ x: 77, y: 308, w: 20, h: 20 }, { boxes: [target], grid: lines(20) }, 6)).toEqual({ x: 3, y: -8 });
  });
});

it("snapCorner takes a point to edges, not to middles", () => {
  expect(snapCorner({ x: 153, y: 126 }, near, 6)).toEqual({ x: 150, y: 126 });
});

it("the grid's squares double until they can be seen", () => {
  expect([2, 1, 0.5, 0.4, 0.1].map((zoom) => gridStep(20, zoom))).toEqual([20, 20, 20, 40, 160]);
});

it("a guide runs along all boxes on its line", () => {
  expect(guidesOf({ x: 100, y: 300, w: 10, h: 20 }, { boxes: [target, { x: 500, y: 0, w: 1, h: 1 }], grid: lines(null) })).toEqual([{ axis: "x", at: 100, from: 100, to: 320 }]);
});

describe("snapBoxes", () => {
  const group = { groups: ["g"] };
  const objects = [
    { ...box("a", 0, 0, 10, 10), ...group },
    { ...box("b", 50, 50, 10, 10), ...group },
    box("far", 5000, 0, 10, 10),
    segment("line", 0, 0, 100, 100),
    stroke("letter", 400, 400, 420, 460),
    stroke("circle", 500, 500, 560, 560),
    { ...box("locked", 300, 300, 10, 10), locked: true },
    box("m", 200, 200, 10, 10),
  ] as BoardObject[];

  it("counts a group as one and leaves out lines, small strokes, what moves and what is out of view", () => {
    expect(snapBoxes(objects, new Set(["m"]), AREA, 40, measure)).toEqual([
      { x: 0, y: 0, w: 60, h: 60 },
      { x: 500, y: 500, w: 60, h: 60 },
      { x: 300, y: 300, w: 10, h: 10 },
    ]);
  });

  it("counts the other members one by one inside a group", () => {
    expect(snapBoxes(objects, new Set(["a"]), AREA, 40, measure)).toContainEqual({ x: 50, y: 50, w: 10, h: 10 });
  });
});

describe("tools", () => {
  const withTargets = (objects: BoardObject[], step: number | null, zoom = 1) => {
    const ctx = fakeToolContext(objects, { x: 0, y: 0, zoom });
    ctx.snapTargets = (moving) => ({ boxes: step ? [] : snapBoxes(objects, moving, AREA, 40, measure), grid: lines(step) });
    return ctx;
  };

  it("reaches as far on screen at any zoom", () => {
    const objects = [box("a", 0, 0, 40, 40), box("b", 200, 200, 40, 40)] as BoardObject[];
    for (const [zoom, x] of [[1, 0], [2, 5]]) {
      const ctx = withTargets(objects, null, zoom);
      ctx.selection.add("b");
      drag(new SelectTool(ctx, false), [{ x: 200, y: 220 }, { x: 5, y: 220 }]);
      expect(ctx.at("b")).toMatchObject({ x, y: 200 });
    }
  });

  it("resizes with kept proportions to the nearer line", () => {
    const ctx = withTargets([{ id: "t", type: "image", x: 0, y: 0, w: 100, h: 50, picture: "p" } as BoardObject], 20);
    ctx.selection.add("t");
    drag(new SelectTool(ctx, false), [{ x: 104, y: 54 }, { x: 123, y: 54 }]);
    // To 119 wide and 59.5 high: the grid is at 120 and at 60, which are the same scale.
    expect(ctx.at("t")).toMatchObject({ w: 120, h: 60 });
  });

  it("never draws a shape without a height because of the grid", () => {
    const ctx = withTargets([], 20);
    drag(new ShapeTool(ctx, "shape"), [{ x: 1, y: 1 }, { x: 58, y: 7 }]);
    expect(ctx.board.objects[0]).toMatchObject({ x: 0, y: 0, w: 60, h: 7 });
  });
});
