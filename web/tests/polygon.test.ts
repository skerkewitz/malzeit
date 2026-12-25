// Polygons (shape-tools, move-and-resize and shape-text specs; ADR-6J0Z795P): their corners, the room
// for text in them, drawing them click by click, and shaping them with the Select tool.
import { describe, expect, it } from "vitest";
import { boxOf, pointInLoop } from "../src/engine/box";
import { hits } from "../src/engine/hit";
import { encloses, MAX_CORNERS, nearestOnOutline, polygonThrough, roomInside } from "../src/engine/polygon";
import { shapePolygon, textArea } from "../src/engine/shapes";
import { DEFAULT_STYLE, reshaped } from "../src/engine/style";
import { patchesOf } from "../src/engine/patch";
import { frameGap, polygonHandles } from "../src/engine/tools/handles";
import { SelectTool } from "../src/engine/tools/select";
import { ShapeTool } from "../src/engine/tools/shape";
import type { Point } from "../src/engine/tools/tool";
import type { BoardObject, ConnectorObject, PolygonCorner, ShapeKind, ShapeObject } from "../src/engine/types";
import { box, countingContext, drag, fakeToolContext, pointer, segment } from "./fakeToolContext";

const L: PolygonCorner[] = [[0, 0], [0.25, 0], [0.25, 0.5], [1, 0.5], [1, 1], [0, 1]];
const TRIANGLE: PolygonCorner[] = [[0.5, 0], [1, 1], [0, 1]];
const STAR: PolygonCorner[] = [[0.5, 0], [0.81, 1], [0, 0.38], [1, 0.38], [0.19, 1]];
const polygon = (corners: PolygonCorner[], more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "p", type: "shape", shape: "polygon", x: 0, y: 0, w: 200, h: 200, color: "#1e1e1e", width: 2, corners, ...more });
const at = (x: number, y: number): Point => ({ x, y });

describe("the corners", () => {
  it("are shares of the box around them, and give the places back", () => {
    const made = polygonThrough([at(300, 500), at(400, 300), at(500, 500)]);
    expect(made).toEqual({ x: 300, y: 300, w: 200, h: 200, corners: [[0, 1], [0.5, 0], [1, 1]] });
    expect(shapePolygon(polygon(made.corners, made)).outline).toEqual([300, 500, 400, 300, 500, 500]);
  });

  it("enclose something only when they are not on one line", () => {
    expect(encloses([at(0, 0), at(50, 50)], 1)).toBe(false);
    expect(encloses([at(0, 0), at(50, 50), at(100, 100.5)], 1)).toBe(false);
    expect(encloses([at(0, 0), at(50, 60), at(100, 100)], 1)).toBe(true);
  });

  it("are flat without a division by nothing", () => {
    expect(polygonThrough([at(0, 5), at(10, 5), at(20, 5)])).toMatchObject({ h: 0, corners: [[0, 0], [0.5, 0], [1, 0]] });
  });

  it("have a nearest place on the outline, also on the side that closes it", () => {
    expect(nearestOnOutline([at(0, 0), at(100, 0), at(0, 100)], at(-20, 50))).toEqual(at(0, 50));
  });
});

describe("the room for text", () => {
  it("is the largest rectangle inside, also beside a notch", () => {
    expect(roomInside({ w: 1, h: 1, corners: L })).toEqual({ x: 0, y: 0.5, w: 1, h: 0.5 });
    expect(roomInside({ w: 1, h: 1, corners: TRIANGLE })).toEqual({ x: 0.25, y: 0.5, w: 0.5, h: 0.5 });
    expect(roomInside({ w: 1, h: 1, corners: [[0, 0], [1, 0], [1, 1], [0, 1]] })).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });

  it("lies inside the outline for any polygon", () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let run = 0; run < 200; run++) {
      // Around the middle, so that no side crosses another.
      const n = 3 + Math.floor(random() * 12);
      const points = Array.from({ length: n }, (_, i) => {
        const r = 20 + 80 * random();
        return at(Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r);
      });
      const { corners } = polygonThrough(points);
      const room = roomInside({ w: 1, h: 1, corners: corners });
      if (!room) continue;
      const loop = corners.flat();
      for (let i = 0; i <= 20; i++) {
        const [f, e] = [i / 20, 1e-6];
        for (const [x, y] of [[f, 0], [f, 1], [0, f], [1, f]]) {
          const [px, py] = [room.x + e + x * (room.w - 2 * e), room.y + e + y * (room.h - 2 * e)];
          expect(pointInLoop(px, py, loop), `run ${run} at ${px}, ${py}`).toBe(true);
        }
      }
    }
  });

  it("is found fast for as many corners as there can be", () => {
    const corners = Array.from({ length: MAX_CORNERS }, (_, i): PolygonCorner => {
      const r = i % 2 ? 0.5 : 0.4;
      return [0.5 + r * Math.cos((i / MAX_CORNERS) * 2 * Math.PI), 0.5 + r * Math.sin((i / MAX_CORNERS) * 2 * Math.PI)];
    });
    const start = performance.now();
    expect(roomInside({ w: 1, h: 1, corners: corners })).not.toBeNull();
    expect(performance.now() - start).toBeLessThan(500);
  });

  it("is the whole box where there is none of use", () => {
    const strip: PolygonCorner[] = [[0, 0], [0.05, 0], [1, 1], [0.95, 1]];
    expect(roomInside({ w: 1, h: 1, corners: strip })).toBeNull();
    expect(textArea(polygon(strip))).toEqual({ x: 8, y: 8, w: 184, h: 184 });
    // Half as wide as the triangle, which is too narrow.
    expect(textArea(polygon(TRIANGLE, { w: 60 }))).toMatchObject({ x: 8, w: 44 });
  });
});

describe("hitting", () => {
  it("a filled one is hit inside its outline, not in its notch and not where it crosses itself", () => {
    const hit = (corners: PolygonCorner[], x: number, y: number) => hits(polygon(corners, { fill: "#a5d8ff" }), x, y, 1, () => 0);
    expect([hit(L, 150, 150), hit(L, 150, 40)]).toEqual([true, false]);
    expect([hit(STAR, 100, 40), hit(STAR, 100, 110)]).toEqual([true, false]);
  });
});

describe("turning a shape into a polygon", () => {
  const from = (shape: ShapeKind, more: Partial<ShapeObject> = {}) => reshaped({ ...(box("a", 100, 100, 200, 100) as ShapeObject), shape, ...more }, "polygon") as ShapeObject;

  it.each<ShapeKind>(["rect", "diamond", "hexagon", "parallelogram-right", "trapezoid", "flag", "double-box"])("keeps the outline of a %s", (kind) => {
    const before = { ...(box("a", 100, 100, 200, 100) as ShapeObject), shape: kind };
    shapePolygon(from(kind)).outline.forEach((v, i) => expect(v).toBeCloseTo(shapePolygon(before).outline[i], 3));
  });

  it("drops the radius, and gives a shape with curves five corners", () => {
    expect(from("rect", { radius: 20 })).toMatchObject({ corners: [[0, 0], [1, 0], [1, 1], [0, 1]] });
    expect(from("rect", { radius: 20 })).not.toHaveProperty("radius");
    for (const kind of ["ellipse", "cylinder", "cloud", "person", "document", "double-circle"] as const) {
      expect(from(kind).corners).toHaveLength(5);
      const { x, y, w, h } = boxOf(shapePolygon(from(kind)).outline);
      expect([x, y, w, h]).toEqual([100, 100, 200, 100]);
    }
  });

  it("keeps the corners of a polygon, and another kind drops them", () => {
    expect(reshaped(polygon(L), "polygon")).toEqual(polygon(L));
    expect(reshaped(polygon(L), "ellipse")).not.toHaveProperty("corners");
  });
});

describe("in a room", () => {
  it("a new corner sends the whole place, and a move the corners along", () => {
    const before = polygon(TRIANGLE);
    const after = { ...before, w: 300, corners: [[0.4, 0], [1, 1], [0, 1]] as PolygonCorner[] };
    const patches = patchesOf({ kind: "update", items: [{ before, after }] }, [before]);
    expect(patches).toEqual([{ set: "p", props: { x: 0, y: 0, w: 300, h: 200, corners: after.corners } }]);
  });

  it("moving a rectangle that somebody made a polygon meanwhile leaves its corners", () => {
    const before = box("p", 0, 0);
    const patches = patchesOf({ kind: "update", items: [{ before, after: { ...before, x: 50 } as BoardObject }] }, [polygon(TRIANGLE)]);
    expect((patches[0] as { props: object }).props).not.toHaveProperty("corners");
  });
});

describe("drawing one", () => {
  const drawing = (more: Partial<typeof DEFAULT_STYLE> = {}) => {
    const ctx = fakeToolContext();
    let style = { ...DEFAULT_STYLE, shapeKind: "polygon" as typeof DEFAULT_STYLE.shapeKind, ...more };
    ctx.style = () => style;
    const tool = new ShapeTool(ctx, "shape");
    const click = (x: number, y: number, keys = {}) => {
      tool.down(at(x, y), pointer(keys));
      tool.up(at(x, y), pointer(keys));
    };
    return { ctx, tool, click, choose: (shapeKind: typeof DEFAULT_STYLE.shapeKind) => (style = { ...style, shapeKind }), made: () => ctx.board.objects as ShapeObject[] };
  };

  it("adds a polygon in the style when its first corner is clicked, as one change", () => {
    const { ctx, click, made } = drawing({ fill: "#ffec99", outline: "dashed" });
    for (const [x, y] of [[0, 100], [50, 0], [100, 100]]) click(x, y);
    expect(made()).toHaveLength(0);
    click(3, 98);
    expect(made()).toEqual([expect.objectContaining({ shape: "polygon", x: 0, y: 0, w: 100, h: 100, corners: [[0, 1], [0.5, 0], [1, 1]], fill: "#ffec99", outline: "dashed" })]);
    expect(ctx.ops).toHaveLength(1);
    expect(ctx.opened).toEqual([`used ${made()[0].id}`]);
  });

  it("closes with a second click on the last corner, and the click after it starts none", () => {
    const { tool, click, made } = drawing();
    for (const [x, y] of [[0, 100], [50, 0], [100, 100], [100, 100]]) click(x, y);
    expect(made()).toHaveLength(1);
    click(100, 100);
    tool.doubleClick();
    expect(tool.takesKey("backspace")).toBe(false);
  });

  it("sets a corner where the press comes up", () => {
    const { tool, click, made } = drawing();
    click(0, 0);
    click(100, 0);
    drag(tool, [at(50, 50), at(60, 80)]);
    tool.takesKey("enter");
    expect(made()[0]).toMatchObject({ w: 100, h: 80, corners: [[0, 0], [1, 0], [0.6, 1]] });
  });

  it("takes keys only while it is drawn, and every one of them then", () => {
    const { tool, click, made } = drawing();
    expect(tool.takesKey("enter")).toBe(false);
    click(0, 0);
    click(100, 0);
    for (const key of ["enter", "redo", "undo", "backspace"] as const) expect(tool.takesKey(key), key).toBe(true);
    expect(tool.takesKey("undo")).toBe(false);
    expect(made()).toHaveLength(0);
  });

  it("shows the outline up to the pointer, and to others from the third corner on", () => {
    const { tool, click } = drawing();
    click(0, 0);
    tool.hover(at(80, 0), { shift: false, ctrl: false });
    expect(tool.previewObjects()).toEqual([]);
    const { ctx, calls } = countingContext();
    tool.preview(ctx);
    expect(calls).toContain("stroke");
    click(100, 0);
    tool.hover(at(50, 80), { shift: false, ctrl: false });
    expect(tool.previewObjects()).toEqual([expect.objectContaining({ shape: "polygon", w: 100, h: 80 })]);
    tool.leave();
    expect(tool.previewObjects()).toEqual([]);
  });

  it("ends with another shape, another tool and Escape", () => {
    for (const end of ["shape", "tool", "escape"]) {
      const { tool, click, choose, made } = drawing();
      for (const [x, y] of [[0, 0], [100, 0], [50, 80]]) click(x, y);
      if (end === "shape") choose("rect");
      else if (end === "tool") tool.finish();
      else tool.takesKey("escape");
      expect(tool.takesKey("enter"), end).toBe(false);
      expect(made()).toHaveLength(0);
    }
  });

  it("stops at the most corners there can be", () => {
    const { tool, click, made } = drawing();
    for (let i = 0; i < MAX_CORNERS + 5; i++) click(i * 20, i % 2 ? 100 : 0);
    tool.takesKey("enter");
    expect(made()[0].corners).toHaveLength(MAX_CORNERS);
  });
});

describe("shaping one with Select", () => {
  const selected = (object: ShapeObject, ...others: BoardObject[]) => {
    const ctx = fakeToolContext([object, ...others]);
    ctx.selection.add("p");
    return { ctx, tool: new SelectTool(ctx, false), now: () => ctx.at("p") as ShapeObject };
  };
  /** Its corners on the board. */
  const places = (o: ShapeObject) => polygonHandles(o, 1).corners.map((c) => [Math.round(c.x), Math.round(c.y)]);

  it("moves a corner past the box, which fits again, as one change", () => {
    const { ctx, tool, now } = selected(polygon(TRIANGLE));
    drag(tool, [at(200, 200), at(250, 230), at(300, 260)]);
    expect(now()).toMatchObject({ x: 0, y: 0, w: 300, h: 260 });
    expect(places(now())).toEqual([[100, 0], [300, 260], [0, 200]]);
    expect(ctx.ops).toHaveLength(1);
  });

  it("adds a corner from the middle of a side, and a click there changes nothing", () => {
    const { ctx, tool, now } = selected(polygon(TRIANGLE));
    drag(tool, [at(100, 200), at(101, 200)]);
    expect(ctx.ops).toHaveLength(0);
    drag(tool, [at(100, 200), at(100, 280)]);
    expect(places(now())).toEqual([[100, 0], [200, 200], [100, 280], [0, 200]]);
  });

  it("removes a corner, but none of the last three", () => {
    const { ctx, tool, now } = selected(polygon(L));
    tool.doubleClick(at(50, 100));
    expect(places(now())).toEqual([[0, 0], [50, 0], [200, 100], [200, 200], [0, 200]]);
    const three = selected(polygon(TRIANGLE));
    three.tool.doubleClick(at(100, 0));
    expect(three.now()).toEqual(polygon(TRIANGLE));
    expect([...ctx.opened, ...three.ctx.opened]).toEqual([]);
  });

  it("puts everything back when the drag is lost", () => {
    const { tool, now } = selected(polygon(TRIANGLE));
    tool.down(at(200, 200), pointer());
    tool.move([at(300, 300)], pointer());
    tool.cancel();
    expect(now()).toEqual(polygon(TRIANGLE));
  });

  it("keeps an end stuck: in its place inside, else on the outline, or at the centre", () => {
    const square: PolygonCorner[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const line = (id: string, y: number, fx: number, fy: number) => ({ ...(segment(id, 400, y, fx * 200, fy * 200) as ConnectorObject), end: { id: "p", fx, fy } });
    const { ctx, tool, now } = selected(polygon(square), line("side", 50, 1, 0.5), line("in", 20, 0.25, 0.25), line("centre", 100, 0.5, 0.5));
    drag(tool, [at(200, 0), at(100, 0)]);
    const end = (id: string) => ctx.at(id) as ConnectorObject;
    for (const id of ["side", "in", "centre"]) {
      const { x2, y2, end: b } = end(id);
      expect(b!.id).toBe("p");
      expect([x2, y2]).toEqual([expect.closeTo(now().x + b!.fx * now().w, 6), expect.closeTo(now().y + b!.fy * now().h, 6)]);
    }
    // The side runs from (100, 0) to (200, 200) now; (160, 120) is nearest to (200, 100).
    expect([end("side").x2, end("side").y2]).toEqual([expect.closeTo(160, 3), expect.closeTo(120, 3)]);
    expect([end("in").x2, end("in").y2]).toEqual([50, 50]);
    expect(end("centre").end).toEqual({ id: "p", fx: 0.5, fy: 0.5 });
    // All of it is one change.
    expect(ctx.ops).toHaveLength(1);
  });

  it("leaves an end drawn at its place inside drawn there", () => {
    const line = { ...(segment("a", 400, 60, 100, 150) as ConnectorObject), end: { id: "p", fx: 0.5, fy: 0.75, exact: true as const } };
    const { ctx, tool } = selected(polygon(TRIANGLE), line);
    drag(tool, [at(200, 200), at(300, 260)]);
    expect(ctx.at("a")).toMatchObject({ x2: 100, y2: 150, end: { id: "p", exact: true } });
  });

  it("has the frame's handles clear of its own, and none on short sides, locked ones or several", () => {
    const o = polygon(TRIANGLE);
    expect(polygonHandles(o, 1).sides).toHaveLength(3);
    expect(polygonHandles(o, 0.15).sides).toHaveLength(2);
    expect(frameGap([o], new Set(["p"]))).toBeGreaterThan(frameGap([{ ...o, locked: true }], new Set(["p"])));
    const { ctx, tool, now } = selected(o, box("b", 400, 0));
    ctx.selection.add("b");
    drag(tool, [at(200, 200), at(300, 260)]);
    expect(places(now()).map(([x, y], i) => [x - places(o)[i][0], y - places(o)[i][1]])).toEqual([[100, 60], [100, 60], [100, 60]]);
  });
});
