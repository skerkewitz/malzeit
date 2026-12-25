// Polygons with smooth corners (shape-tools, move-and-resize and shape-text specs; ADR-6J4ZK2WZ): the curve, the room for
// text in it, what is drawn outside the box, and how corners are switched.
import { describe, expect, it } from "vitest";
import { boxOf, pointInLoop } from "../src/engine/box";
import { restyle } from "../src/engine/commands";
import { geometryOf } from "../src/engine/connectorPath";
import { deriveConnectors } from "../src/engine/connectors";
import { hiddenByFrames } from "../src/engine/hidden";
import { hits } from "../src/engine/hit";
import { definitionOf } from "../src/engine/objects";
import { polygonThrough, roomInside } from "../src/engine/polygon";
import { patchesOf } from "../src/engine/patch";
import { shapePaths, shapePolygon, textArea } from "../src/engine/shapes";
import { scaled } from "../src/engine/scale";
import { DEFAULT_STYLE, reshaped } from "../src/engine/style";
import { polygonHandles, rotateHandle, selectionFrame } from "../src/engine/tools/handles";
import { SelectTool } from "../src/engine/tools/select";
import { ShapeTool } from "../src/engine/tools/shape";
import type { CornerTarget, Point } from "../src/engine/tools/tool";
import { bounds, insideBox, insideLoop } from "../src/engine/transform";
import type { BoardObject, ConnectorObject, FrameObject, PolygonCorner, ShapeObject } from "../src/engine/types";
import { box, drag, fakeToolContext, pointer, segment } from "./fakeToolContext";

const SQUARE: PolygonCorner[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const TRIANGLE: PolygonCorner[] = [[0.5, 0], [1, 1], [0, 1]];
const at = (x: number, y: number): Point => ({ x, y });
const polygon = (corners: PolygonCorner[], smooth: number[] = [], more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "p", type: "shape", shape: "polygon", x: 0, y: 0, w: 200, h: 200, color: "#1e1e1e", width: 2, corners, ...(smooth.length && { smooth }), ...more });
const ROUND = polygon(SQUARE, [0, 1, 2, 3]);
const measure = fakeToolContext().measure;
const frame = (x: number, y: number, w: number, h: number): FrameObject => ({ id: "f", type: "frame", x, y, w, h, name: "Lane", layer: true });

describe("the outline", () => {
  it("is the curve of a curved connector through the same places", () => {
    // Open like the connector: the sharp corner at the end and the one at the start have a straight side between them.
    const places = [at(0, 200), at(40, 20), at(150, 90), at(210, 0), at(300, 200)];
    const made = polygonThrough(places.map((p, i) => ({ ...p, ...(i > 0 && i < 4 && { smooth: true as const }) })));
    expect(made.smooth).toEqual([1, 2, 3]);
    const [first, last] = [places[0], places[4]];
    const line = { ...(segment("c", first.x, first.y, last.x, last.y) as ConnectorObject), route: "curve" as const, via: [1, 2, 3].map((i) => ({ t: i / 4, dx: places[i].x - (first.x + ((last.x - first.x) * i) / 4), dy: places[i].y - (first.y + ((last.y - first.y) * i) / 4) })) };
    deriveConnectors([line], measure);
    const way = geometryOf(line).path;
    // Cut into pieces so short that they are the curve.
    let from = [0, 0];
    const loop = shapePaths(polygon(made.corners, made.smooth, made)).outline.flatMap((s) => {
      if (s.op === "Z") return [];
      const p = [...from, ...s.p];
      from = s.p.slice(-2);
      if (s.op !== "C") return from;
      return Array.from({ length: 200 }, (_, i) => (i + 1) / 200).flatMap((t) => [0, 1].map((k) => (1 - t) ** 3 * p[k] + 3 * (1 - t) ** 2 * t * p[k + 2] + 3 * (1 - t) * t * t * p[k + 4] + t ** 3 * p[k + 6]));
    });
    const off = (x: number, y: number) => Math.min(...Array.from({ length: loop.length / 2 }, (_, i) => {
      const [ax, ay, bx, by] = [loop[2 * i], loop[2 * i + 1], loop[(2 * i + 2) % loop.length], loop[(2 * i + 3) % loop.length]];
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      return Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y);
    }));
    expect(way.length).toBeGreaterThan(40);
    for (let i = 0; i < way.length; i += 2) expect(off(way[i], way[i + 1])).toBeLessThan(0.01);
  });

  it("is straight between two sharp corners, and curved at a smooth one", () => {
    expect(shapePaths(polygon(TRIANGLE)).outline.map((s) => s.op)).toEqual(["M", "L", "L", "Z"]);
    expect(shapePaths(polygon(TRIANGLE, [0])).outline.map((s) => s.op)).toEqual(["M", "C", "L", "C", "Z"]);
    expect(shapePaths(polygon(TRIANGLE, [1])).outline.map((s) => s.op)).toEqual(["M", "C", "C", "Z"]);
  });

  it("passes all corners, wherever they are, also on one another", () => {
    const loop = shapePolygon(polygon([[0, 0], [0.5, 0.5], [0.5, 0.5], [1, 1], [0, 1]], [0, 1, 2, 3, 4])).outline;
    expect(loop.every(Number.isFinite)).toBe(true);
    for (const [x, y] of [[0, 0], [100, 100], [200, 200], [0, 200]]) expect(loop.some((v, i) => i % 2 === 0 && Math.hypot(v - x, loop[i + 1] - y) < 1e-6)).toBe(true);
  });

  it("goes by the smooth corners there are", () => {
    expect(shapePolygon(polygon(TRIANGLE, [5])).outline).toEqual(shapePolygon(polygon(TRIANGLE)).outline);
  });
});

describe("the format", () => {
  const check = (raw: object) => definitionOf(ROUND).check(raw as ShapeObject & Record<string, unknown>);

  it("holds the places of the smooth corners, and nothing without any", () => {
    expect(check(ROUND)).toEqual(ROUND);
    expect(check({ ...ROUND, smooth: [] })).not.toHaveProperty("smooth");
    for (const smooth of [true, [1, 0], [1, 1], [0.5], [-1], [100], ["1"]]) expect(check({ ...ROUND, smooth }), JSON.stringify(smooth)).toBeNull();
  });
});

describe("the room for text", () => {
  it("is inside the outline, also where that is outside the box", () => {
    for (const o of [ROUND, polygon(TRIANGLE, [1, 2]), polygon(TRIANGLE, [0, 1, 2], { w: 500, h: 120 }), polygon([[0, 0], [0.5, 0.6], [1, 0], [1, 1], [0, 1]], [0, 1, 2])]) {
      const room = roomInside(o)!;
      const loop = shapePolygon(o).outline;
      for (let i = 0; i <= 40; i++) {
        const [f, e] = [i / 40, 1e-6];
        for (const [x, y] of [[f, 0], [f, 1], [0, f], [1, f]]) {
          const [px, py] = [room.x + e + x * (room.w - 2 * e), room.y + e + y * (room.h - 2 * e)];
          expect(pointInLoop(px * o.w, py * o.h, loop), `${px}, ${py}`).toBe(true);
        }
      }
    }
    expect(textArea(ROUND).w).toBeGreaterThan(textArea(polygon(SQUARE)).w);
  });

  it("is the box where the polygon is flat", () => {
    expect(roomInside({ ...ROUND, h: 0 })).toBeNull();
  });
});

describe("what is drawn outside the box", () => {
  // The right side of the square bulges to x = 225.
  const right = Math.max(...shapePolygon(ROUND).outline.filter((_, i) => i % 2 === 0));

  it("counts for a click, but not for the box", () => {
    expect(right).toBeGreaterThan(215);
    expect(bounds(ROUND, measure)).toEqual({ x: 0, y: 0, w: 200, h: 200 });
    expect(hits({ ...ROUND, fill: "#a5d8ff" }, 210, 100, 0, measure)).toBe(true);
    expect(hits({ ...ROUND, fill: "#a5d8ff" }, 210, 5, 0, measure)).toBe(false);
  });

  it("has to be inside a selection box and a lasso, also when it is turned", () => {
    const around = (g: number) => ({ x: -g, y: -g, w: 200 + 2 * g, h: 200 + 2 * g });
    const loop = (g: number) => [-g, -g, 200 + g, -g, 200 + g, 200 + g, -g, 200 + g];
    for (const o of [ROUND, { ...ROUND, angle: 90 }]) {
      expect(insideBox(o, around(10), measure)).toBe(false);
      expect(insideBox(o, around(40), measure)).toBe(true);
      expect(insideLoop(o, loop(10), measure)).toBe(false);
      expect(insideLoop(o, loop(40), measure)).toBe(true);
    }
  });

  it("is seen beside a frame that covers the box", () => {
    expect([...hiddenByFrames([ROUND, frame(-5, -5, 210, 210)], new Set(["p"]), measure, 1)]).toEqual([]);
    expect([...hiddenByFrames([ROUND, frame(-50, -50, 300, 300)], new Set(["p"]), measure, 1)]).toEqual(["p"]);
  });

  it("turns with it", () => {
    const o = { ...ROUND, angle: 45 };
    expect(bounds(o, measure)).toEqual(boxOf(definitionOf(o).outline(o, measure)));
  });
});

describe("scaled as a picture", () => {
  it.each([0, 30])("keeps its form and its marks, at an angle of %i°", (angle) => {
    const before = { ...polygon([[0, 0.4], [0.5, 0.4], [0.62, 0], [1, 1], [0, 1]], [1, 2], { x: 100, y: 50, w: 200, h: 120 }), ...(angle && { angle }) };
    const [after] = scaled([before], { x: 100, y: 50 }, 2.5, measure) as ShapeObject[];
    expect(after.smooth).toEqual([1, 2]);
    expect([after.w, after.h, after.width]).toEqual([500, 300, before.width * 2.5]);
    const places = (o: ShapeObject) => shapePaths(o).outline.flatMap((s) => (s.op === "Z" ? [] : s.p.map((v, i) => v - (i % 2 ? o.y : o.x))));
    const [small, large] = [places(before), places(after)];
    expect(large).toHaveLength(small.length);
    large.forEach((v, i) => expect(v).toBeCloseTo(small[i] * 2.5, 6));
  });
});

describe("another kind of shape", () => {
  it("drops the smooth corners, and the polygon again starts without", () => {
    expect(reshaped(ROUND, "polygon")).toEqual(ROUND);
    expect(reshaped(ROUND, "rect")).not.toHaveProperty("smooth");
    expect(reshaped({ ...ROUND, shape: "rect" }, "polygon")).not.toHaveProperty("smooth");
  });
});

describe("Sharp and Smooth for all corners", () => {
  it("leave other objects alone, and take no more than is changed", () => {
    const objects = [polygon(TRIANGLE, [1]), box("b", 0, 0)];
    const op = restyle(objects, new Set(["p", "b"]), { smooth: true }, measure);
    expect(op).toEqual({ kind: "update", items: [{ before: objects[0], after: polygon(TRIANGLE, [0, 1, 2]) }] });
    expect(restyle([ROUND], new Set(["p"]), { smooth: true }, measure)).toBeNull();
    expect(restyle([ROUND], new Set(["p"]), { smooth: false }, measure)).toEqual({ kind: "update", items: [{ before: ROUND, after: polygon(SQUARE) }] });
  });

  it("bring an end along that would be outside, and no other", () => {
    const end = (id: string, x: number, y: number) => ({ ...(segment(id, 500, 100, x, y) as ConnectorObject), end: { id: "p", fx: x / 200, fy: y / 200 } });
    const out = end("out", 218, 100);
    const op = restyle([ROUND, out, end("in", 60, 70)], new Set(["p"]), { smooth: false }, measure);
    expect(op).toMatchObject({ items: [{ before: { id: "p" } }, { before: out, after: { end: { id: "p", fx: 1, fy: 0.5 } } }] });
  });
});

describe("in a room", () => {
  it("smooth corners travel with the corners", () => {
    const before = polygon(TRIANGLE);
    const after = polygon(TRIANGLE, [0]);
    expect(patchesOf({ kind: "update", items: [{ before, after }] }, [before])).toEqual([{ set: "p", props: { x: 0, y: 0, w: 200, h: 200, corners: TRIANGLE, smooth: [0] } }]);
    // Somebody made a corner smooth while this one was moved: the corners land whole.
    expect(patchesOf({ kind: "update", items: [{ before, after: { ...before, x: 50 } }] }, [after])).toEqual([{ set: "p", props: { x: 50, y: 0, w: 200, h: 200, corners: TRIANGLE, smooth: null } }]);
    // It was a rectangle then, which says nothing of corners.
    const rect = box("p", 0, 0);
    expect((patchesOf({ kind: "update", items: [{ before: rect, after: { ...rect, x: 50 } as BoardObject }] }, [after])[0] as { props: object }).props).not.toHaveProperty("smooth");
  });
});

describe("drawing one", () => {
  const drawing = () => {
    const ctx = fakeToolContext();
    ctx.style = () => ({ ...DEFAULT_STYLE, shapeKind: "polygon" });
    const tool = new ShapeTool(ctx, "shape");
    const click = (x: number, y: number, keys = {}) => {
      tool.down(at(x, y), pointer(keys));
      tool.up(at(x, y), pointer(keys));
    };
    return { ctx, tool, click };
  };

  it("sets a smooth corner with Alt, and the preview shows it before the click", () => {
    const { ctx, tool, click } = drawing();
    click(0, 0);
    click(200, 0, { altKey: true });
    tool.hover(at(100, 200), { shift: false, ctrl: false, alt: true });
    expect(tool.previewObjects()).toEqual([expect.objectContaining({ smooth: [1, 2] })]);
    tool.hover(at(100, 200), { shift: false, ctrl: false });
    expect(tool.previewObjects()).toEqual([expect.objectContaining({ smooth: [1] })]);
    click(100, 200);
    tool.takesKey("enter");
    expect(ctx.board.objects).toEqual([expect.objectContaining({ corners: [[0, 0], [1, 0], [0.5, 1]], smooth: [1] })]);
  });

  it("takes a smooth corner back like any other", () => {
    const { ctx, tool, click } = drawing();
    click(0, 0);
    click(200, 0, { altKey: true });
    tool.takesKey("undo");
    for (const [x, y] of [[200, 0], [100, 200]]) click(x, y);
    tool.takesKey("enter");
    expect(ctx.board.objects[0]).not.toHaveProperty("smooth");
  });

  it("names Alt once a corner is set", () => {
    const { tool, click } = drawing();
    expect(tool.hints()).toEqual([]);
    click(0, 0);
    expect(tool.hints()).toContainEqual({ keys: ["alt"], does: "smooth corner" });
  });
});

describe("shaping one with Select", () => {
  const selected = (object: ShapeObject, ...others: BoardObject[]) => {
    const ctx = fakeToolContext([object, ...others]);
    ctx.selection.add("p");
    const targets: (CornerTarget | null)[] = [];
    ctx.targetHovered = (target) => void targets.push(target as CornerTarget | null);
    const tool = new SelectTool(ctx, false);
    const click = (p: Point, keys = {}) => {
      tool.down(p, pointer(keys));
      tool.up(p, pointer(keys));
    };
    return { ctx, tool, click, targets, now: () => ctx.at("p") as ShapeObject };
  };
  const ALT = { altKey: true };

  it("switches a corner with Alt+click, as one change, and back", () => {
    const { ctx, click, now } = selected(polygon(TRIANGLE));
    click(at(100, 0), ALT);
    expect(now()).toEqual(polygon(TRIANGLE, [0]));
    expect(ctx.ops).toHaveLength(1);
    click(at(0, 200), ALT);
    expect(now()).toEqual(polygon(TRIANGLE, [0, 2]));
    click(at(100, 0), ALT);
    expect(now()).toEqual(polygon(TRIANGLE, [2]));
  });

  it("does nothing with a plain click, nor with Alt in the middle of a side", () => {
    const { ctx, click } = selected(polygon(SQUARE));
    click(at(0, 0));
    click(at(100, 0), ALT);
    expect(ctx.ops).toHaveLength(0);
  });

  it("removes nothing with two quick Alt+clicks, but with a double-click", () => {
    const { tool, click, now } = selected(polygon(SQUARE, [2]));
    click(at(0, 0), ALT);
    click(at(0, 0), ALT);
    tool.doubleClick(at(0, 0));
    expect(now()).toEqual(polygon(SQUARE, [2]));
    click(at(0, 0));
    click(at(0, 0));
    tool.doubleClick(at(0, 0));
    expect(now()).toMatchObject({ corners: [[1, 0], [1, 1], [0, 1]], smooth: [1] });
  });

  it("moves a corner that is dragged with Alt, and switches nothing, also back at its place", () => {
    const { tool, now } = selected(polygon(TRIANGLE, [1]));
    drag(tool, [at(200, 200), at(250, 230), at(300, 260)], ALT);
    expect(now()).toMatchObject({ w: 300, h: 260, smooth: [1] });
    const back = selected(polygon(TRIANGLE));
    drag(back.tool, [at(200, 200), at(300, 260), at(200, 200)], ALT);
    expect(back.now()).not.toHaveProperty("smooth");
  });

  it("switches a corner of a turned polygon where it is on the board", () => {
    const { click, now } = selected(polygon(TRIANGLE, [], { angle: 90 }));
    // The top is on the right.
    click(at(200, 100), ALT);
    expect(now()).toEqual(polygon(TRIANGLE, [0], { angle: 90 }));
  });

  it("adds a smooth corner on a curve and a sharp one on a straight side", () => {
    const { tool, now } = selected(polygon(SQUARE, [3]));
    // From (200, 0) to (200, 200) it is straight; the side below curves.
    drag(tool, [at(200, 100), at(260, 100)]);
    expect(now()).toMatchObject({ smooth: [4] });
    const other = selected(polygon(SQUARE, [2]));
    const side = polygonHandles(other.now(), 1).sides[1];
    expect(side.x).toBeGreaterThan(205);
    drag(other.tool, [side, at(side.x + 60, side.y)]);
    expect(other.now()).toMatchObject({ smooth: [2, 3] });
  });

  it("has the handle of a curved side on the curve", () => {
    const loop = shapePolygon(ROUND).outline;
    for (const { x, y } of polygonHandles(ROUND, 1).sides) expect(Math.min(...loop.map((v, i) => (i % 2 ? Infinity : Math.hypot(v - x, loop[i + 1] - y))))).toBeLessThan(1e-6);
  });

  it("says what a corner is and whether it can be removed", () => {
    const { tool, targets } = selected(polygon(SQUARE, [1]));
    tool.hover(at(0, 0));
    tool.hover(at(200, 0));
    tool.hover(at(200, 100));
    expect(targets).toEqual([expect.objectContaining({ kind: "corner", smooth: false, removable: true }), expect.objectContaining({ smooth: true }), null]);
    const three = selected(polygon(TRIANGLE));
    three.tool.hover(at(100, 0));
    expect(three.targets).toEqual([expect.objectContaining({ removable: false })]);
  });

  it("takes the nearest of the handle on a curve and the rotate handle", () => {
    // Long and low, with the upper side bulging up to the rotate handle.
    let near: ShapeObject | null = null;
    for (let w = 200; w < 900 && !near; w += 1) {
      const o = polygon(SQUARE, [0, 1, 2, 3], { w });
      const turns = rotateHandle(selectionFrame([o], new Set(["p"]), measure, 1)!, 1);
      const side = polygonHandles(o, 1).sides[0];
      if (Math.abs(Math.hypot(side.x - turns.x, side.y - turns.y) - 5) < 0.5) near = o;
    }
    expect(near).not.toBeNull();
    const turns = rotateHandle(selectionFrame([near!], new Set(["p"]), measure, 1)!, 1);
    const side = polygonHandles(near!, 1).sides[0];
    const rotated = selected(near!);
    drag(rotated.tool, [turns, at(turns.x + 80, turns.y + 10)]);
    expect(rotated.now().corners).toHaveLength(4);
    expect(rotated.now().angle).toBeGreaterThan(0);
    const shaped = selected(near!);
    drag(shaped.tool, [side, at(side.x, side.y - 40)]);
    expect(shaped.now().corners).toHaveLength(5);
    expect(shaped.now()).not.toHaveProperty("angle");
  });

  it("brings an end along that would be outside, as one change that goes back whole", () => {
    const line = { ...(segment("a", 500, 100, 218, 100) as ConnectorObject), end: { id: "p", fx: 1.09, fy: 0.5 } };
    const { ctx, click } = selected(ROUND, line);
    click(at(200, 0), ALT);
    click(at(200, 200), ALT);
    const loop = shapePolygon(ctx.at("p") as ShapeObject).outline;
    const { x2, y2, end } = ctx.at("a") as ConnectorObject;
    expect(end!.id).toBe("p");
    expect(x2).toBeLessThan(217);
    expect(pointInLoop(x2 - 0.01, y2, loop)).toBe(true);
    expect(ctx.ops).toHaveLength(2);
  });
});
