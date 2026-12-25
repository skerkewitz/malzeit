// What things snap to (layout spec), without a browser.
import { describe, expect, it } from "vitest";
import { drawGuides, equalGaps, gridStep, guidesOf, snapBox, snapBoxes, snapCorner, type SnapBox } from "../src/engine/snap";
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
      { x: 500, y: 500, w: 60, h: 60, stroke: true },
      { x: 300, y: 300, w: 10, h: 10 },
    ]);
  });

  it("counts the other members one by one inside a group", () => {
    expect(snapBoxes(objects, new Set(["a"]), AREA, 40, measure)).toContainEqual({ x: 50, y: 50, w: 10, h: 10 });
  });
});

describe("equal gaps", () => {
  const at = (x: number, y = 100, w = 50, h = 50): SnapBox => ({ x, y, w, h });
  /** Where a box of 40 x 200 around the row, whose edges and middle are near to none down, goes from `x`. */
  const to = (x: number, boxes: SnapBox[], { w = 40, reach = 6, step = null as number | null, frame = undefined as string | undefined } = {}) =>
    x + snapBox({ x, y: 13, w, h: 200 }, { boxes, grid: () => ({ ...lines(step)(), ...(frame && { frame }) }) }, reach).x;
  const gapsAt = (x: number, boxes: SnapBox[], w = 40) => equalGaps({ x, y: 13, w, h: 200 }, { boxes, grid: lines(null) }).map(({ from, to }) => [from, to]);
  // Two boxes 30 apart: 100 to 150 and 180 to 230.
  const row = [at(100), at(180)];

  it("after the last and before the first, within reach", () => {
    expect(to(264, row)).toBe(260);
    expect(to(255, row)).toBe(260);
    expect(to(268, row)).toBe(268);
    expect(to(33, row)).toBe(30);
  });

  it("in the middle between two, also off the whole units", () => {
    const wide = [at(100), at(301)];
    expect(to(209, wide)).toBe(205.5);
    expect(gapsAt(205.5, wide)).toEqual([[150, 205.5], [245.5, 301]]);
    expect(to(160, [at(100), at(180)])).toBe(160);
  });

  it("goes down as it goes across", () => {
    const column = row.map(({ x, y, w, h }) => ({ x: y, y: x, w: h, h: w }));
    const targets = { boxes: column, grid: lines(null) };
    expect(snapBox({ x: 13, y: 264, w: 200, h: 40 }, targets, 6)).toEqual({ x: 0, y: -4 });
    expect(equalGaps({ x: 13, y: 260, w: 200, h: 40 }, targets)).toEqual([
      { axis: "x", at: 125, from: 150, to: 180, gap: true },
      { axis: "x", at: 125, from: 230, to: 260, gap: true },
    ]);
  });

  it("across and down at once, each for itself", () => {
    // A row on the left at the height of the box, a column above it.
    const boxes = [at(0, 300), at(80, 300), at(163, 100), at(163, 190)];
    // 30 after the row, and 40 below the column.
    expect(snapBox({ x: 163, y: 284, w: 21, h: 100 }, { boxes: boxes.slice(0, 2), grid: lines(null) }, 6)).toEqual({ x: -3, y: 0 });
    expect(snapBox({ x: 170, y: 284, w: 21, h: 100 }, { boxes: boxes.slice(2), grid: lines(null) }, 6)).toEqual({ x: 0, y: -4 });
    expect(snapBox({ x: 157, y: 284, w: 21, h: 100 }, { boxes, grid: lines(null) }, 6)).toEqual({ x: 3, y: -4 });
  });

  it("an edge as close wins, a nearer gap wins over it, and both show where they meet", () => {
    const below = (x: number) => [...row, at(x, 500, 300)];
    // The left edge at 254, the gap at 260.
    expect(to(257, below(254))).toBe(254);
    expect(to(258, below(254))).toBe(260);
    expect(to(256, below(254))).toBe(254);
    const targets = { boxes: below(260), grid: lines(null) };
    const box = { x: 263, y: 13, w: 40, h: 200 };
    expect(snapBox(box, targets, 6)).toEqual({ x: -3, y: 0 });
    expect(guidesOf({ ...box, x: 260 }, targets)).toHaveLength(1);
    expect(equalGaps({ ...box, x: 260 }, targets)).toHaveLength(2);
  });

  it("the grid gives way", () => {
    expect(to(264, [at(100), at(183)], { step: 20 })).toBe(266);
    expect(to(275, row, { step: 20 })).toBe(280);
  });

  it("looks at the two nearest on each side, and shows all the gaps that are equal", () => {
    const more = [at(0), at(100), at(180), at(350), at(430)];
    // The gap of 50 between the first two is not looked at.
    expect(to(278, more, { w: 20 })).toBe(280);
    expect(to(301, more, { w: 20 })).toBe(300);
    expect(to(263, more, { w: 20 })).toBe(260);
    expect(gapsAt(260, [...row, at(330), at(410)])).toEqual([[150, 180], [230, 260], [300, 330], [380, 410]]);
    // Two gaps that are equal without it are not its own.
    expect(gapsAt(270, [...row, at(335), at(415)])).toEqual([]);
  });

  it("does not count a gap with something in it, but looks past a panel behind the row", () => {
    expect(to(264, [...row, at(160, 100, 10)])).toBe(264);
    // A box over a part of the first and of the gap.
    expect(to(264, [...row, at(120, 90, 45)])).toBe(264);
    const panel = { x: 80, y: 0, w: 400, h: 300 };
    expect(to(264, [panel, ...row])).toBe(260);
    // It is between what is on it and what is not.
    expect(to(504, [panel, at(100), at(410)])).toBe(504);
  });

  it("does not take a text on a neighbour for the neighbour", () => {
    expect(to(264, [at(190, 110, 40, 10), ...row, at(110, 110, 40, 10)])).toBe(260);
    expect(to(33, [at(100, 110, 20, 10), ...row, at(180, 110, 20, 10)])).toBe(30);
  });

  it("leaves out what is not in the row, strokes and other frames", () => {
    expect(to(264, [at(100, 300), at(180)])).toBe(264);
    expect(to(264, [at(100), { ...at(180), stroke: true }])).toBe(264);
    const inside = row.map((b) => ({ ...b, frame: "f" }));
    expect(to(264, inside)).toBe(264);
    expect(to(264, inside, { frame: "f" })).toBe(260);
    expect(to(264, row, { frame: "f" })).toBe(264);
  });

  it("does not repeat a gap of nothing", () => {
    expect(gapsAt(200, [at(100), at(150)])).toEqual([]);
  });

  it("writes the length beside each line, to a tenth", () => {
    const words: unknown[] = [];
    const ctx = new Proxy({}, { get: (_t, name) => (name === "measureText" ? () => ({ width: 10 }) : name === "fillText" ? (w: string) => words.push(w) : () => undefined), set: () => true }) as CanvasRenderingContext2D;
    drawGuides(ctx, [{ axis: "y", at: 0, from: 10, to: 40, gap: true }, { axis: "x", at: 0, from: 0, to: 100 / 3, gap: true }, { axis: "x", at: 5, from: 0, to: 70 }], 1);
    expect(words).toEqual(["30", "33.3"]);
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

  /** Two boxes 30 apart, and what is given; `keys` drag `id` by `dx` and 7 down. */
  const moved = (objects: BoardObject[], ids: string[], dx: number) => {
    const ctx = withTargets([box("a", 100, 100, 50, 50), box("b", 180, 100, 50, 50), ...objects] as BoardObject[], null);
    for (const id of ids) ctx.selection.add(id);
    const [first] = objects as unknown as { x: number; y: number }[];
    drag(new SelectTool(ctx, false), [{ x: first.x, y: first.y + 17 }, { x: first.x + dx, y: first.y + 24 }]);
    return ctx;
  };

  it("moves a group and a selection to an equal gap as one box", () => {
    const group = { groups: ["g"] };
    const two = [{ ...box("c", 400, 80, 40, 33) }, { ...box("d", 450, 90, 33, 83) }] as BoardObject[];
    for (const objects of [two, two.map((o) => ({ ...o, ...group }))] as BoardObject[][]) {
      const ctx = moved(objects, ["c", "d"], -136);
      expect(ctx.at("c")).toMatchObject({ x: 260 });
      expect(ctx.at("d")).toMatchObject({ x: 310 });
    }
  });

  it("counts a turned image by the upright box around it", () => {
    // 80 x 20 at 90°: 20 wide and 80 high about (440, 107).
    const image = { id: "i", type: "image", x: 400, y: 97, w: 80, h: 20, angle: 90, picture: "p" } as BoardObject;
    const ctx = withTargets([box("a", 100, 100, 50, 50), box("b", 180, 100, 50, 50), image] as BoardObject[], null);
    ctx.selection.add("i");
    drag(new SelectTool(ctx, false), [{ x: 440, y: 107 }, { x: 273, y: 114 }]);
    // Its left side is 30 behind the last.
    expect(ctx.at("i")).toMatchObject({ x: 230 });
  });

  it("counts an arc by its whole ellipse, moved or as a neighbour", () => {
    // The left half of an ellipse, a line that is drawn up to its middle, and the right half.
    const half = (id: string, x: number, y: number, h: number, arcStart: number, arcEnd: number) => ({ ...box(id, x, y, 50, h), shape: "arc", arcStart, arcEnd }) as BoardObject;
    const ctx = withTargets([half("a", 100, 100, 50, 180, 0), half("b", 180, 100, 50, 0, 180), half("c", 400, 83, 91, 180, 0)], null);
    ctx.selection.add("c");
    drag(new SelectTool(ctx, false), [{ x: 400, y: 128.5 }, { x: 264, y: 135.5 }]);
    expect(ctx.at("c")).toMatchObject({ x: 260, y: 90 });
  });

  it("counts a turned shape by the upright box around it, moved or as a neighbour", () => {
    // 80 x 20 at 90°: 20 wide and 80 high about the middle.
    const turned = (id: string, x: number, y: number) => ({ ...box(id, x - 40, y - 10, 80, 20), fill: "#fff", angle: 90 }) as BoardObject;
    const ctx = withTargets([box("a", 100, 100, 50, 50), turned("b", 190, 125), turned("c", 440, 107)], null);
    ctx.selection.add("c");
    // 30 between the first two, 34 after the second.
    drag(new SelectTool(ctx, false), [{ x: 440, y: 107 }, { x: 244, y: 117 }]);
    expect(ctx.at("c")).toMatchObject({ x: 200, y: 107 });
  });

  it("resizing does not snap to equal gaps", () => {
    const ctx = withTargets([box("a", 100, 100, 50, 50), box("b", 180, 100, 50, 50), box("c", 290, 80, 100, 97)] as BoardObject[], null);
    ctx.selection.add("c");
    // The top left handle to 34 behind the last.
    drag(new SelectTool(ctx, false), [{ x: 286, y: 76 }, { x: 260, y: 66 }]);
    expect(ctx.at("c")).toMatchObject({ x: 264 });
  });
});
