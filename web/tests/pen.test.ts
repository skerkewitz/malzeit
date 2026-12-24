// The pen tool without a browser: strokes, live recognition, and the head of an arrow drawn as
// a second stroke (shape-recognition spec).
import { describe, expect, it } from "vitest";
import { PenTool } from "../src/engine/tools/pen";
import type { Point } from "../src/engine/tools/tool";
import { box, countingContext, drag, fakeToolContext, type FakeToolContext } from "./fakeToolContext";

/** The pointer following the corners of `path`, one position every 4 units. */
function along(...path: [number, number][]): Point[] {
  const out: Point[] = [{ x: path[0]![0], y: path[0]![1] }];
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1]!;
    const [bx, by] = path[i]!;
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 4));
    for (let k = 1; k <= n; k++) out.push({ x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n });
  }
  return out;
}

function recognising(ctx: FakeToolContext): FakeToolContext {
  const settings = ctx.recognition().settings;
  ctx.recognition = () => ({ on: true, settings });
  return ctx;
}

describe("PenTool", () => {
  it("adds a stroke in the selected colour and width, with plain points on a tenth", () => {
    const ctx = fakeToolContext();
    const pen = new PenTool(ctx);
    drag(pen, along([0.123, 0], [50, 30], [100, 0]));
    expect(ctx.board.objects).toHaveLength(1);
    const stroke = ctx.board.objects[0]!;
    expect(stroke).toMatchObject({ type: "stroke", color: ctx.style().color, width: ctx.style().width });
    if (stroke.type !== "stroke") throw new Error("not a stroke");
    // Plain points in memory, not the compact string the file holds.
    expect(Array.isArray(stroke.points)).toBe(true);
    for (const n of stroke.points) expect(Math.round(n * 10) / 10).toBe(n);
    expect(stroke.points.slice(0, 2)).toEqual([0.1, 0]);
    expect(ctx.ops.map((o) => [o.how, o.op.kind])).toEqual([["commit", "add"]]);
  });

  it("shows the stroke being drawn and is busy until the release", () => {
    const ctx = fakeToolContext();
    const pen = new PenTool(ctx);
    expect(pen.previewObjects()).toEqual([]);
    pen.down({ x: 0, y: 0 });
    pen.move(along([0, 0], [40, 40]).slice(1));
    expect(pen.busy()).toBe(true);
    const [shown] = pen.previewObjects();
    expect(shown).toMatchObject({ type: "stroke" });
    const { ctx: canvas, calls } = countingContext();
    pen.preview(canvas);
    expect(calls).toContain("stroke");
    expect(ctx.board.objects).toEqual([]);
    pen.up();
    expect(pen.busy()).toBe(false);
    expect(ctx.ids()).toEqual([shown!.id]);
    expect(ctx.calls.preview).toBeGreaterThanOrEqual(3);
  });

  it("ignores moves and releases without a press", () => {
    const ctx = fakeToolContext();
    const pen = new PenTool(ctx);
    pen.move([{ x: 1, y: 1 }]);
    pen.up();
    pen.cancel();
    expect(ctx.ops).toEqual([]);
  });

  it("keeps a straight stroke as drawn while live recognition is off", () => {
    const ctx = fakeToolContext();
    drag(new PenTool(ctx), along([0, 0], [200, 0]));
    expect(ctx.board.objects.map((o) => o.type)).toEqual(["stroke"]);
  });

  it("turns a straight stroke into a line as its own change when recognition is on", () => {
    const ctx = recognising(fakeToolContext());
    drag(new PenTool(ctx), along([0, 0], [200, 0]));
    expect(ctx.board.objects.map((o) => o.type)).toEqual(["connector"]);
    expect(ctx.board.objects[0]).not.toHaveProperty("endHead");
    const line = ctx.board.objects[0]!;
    expect(line).toMatchObject({ x1: 0, y1: 0, y2: 0, color: ctx.style().color });
    // The smoothing lags a little behind the pointer's last position.
    expect(line.type === "connector" && line.x2).toBeCloseTo(200, -1);
    // Undo takes back the recognition and leaves the stroke (shape-recognition spec).
    expect(ctx.ops.map((o) => o.op.kind)).toEqual(["add", "batch"]);
    ctx.board.undo();
    expect(ctx.board.objects.map((o) => o.type)).toEqual(["stroke"]);
  });

  it("keeps the stroke of a lost pointer as drawn, even with recognition on", () => {
    const ctx = recognising(fakeToolContext());
    const pen = new PenTool(ctx);
    const points = along([0, 0], [200, 0]);
    pen.down(points[0]!);
    pen.move(points.slice(1));
    pen.cancel();
    expect(ctx.board.objects.map((o) => o.type)).toEqual(["stroke"]);
  });

  it("drops a stroke that is given up, and the next one can still be the head of the line before it", () => {
    const ctx = recognising(fakeToolContext());
    const pen = new PenTool(ctx);
    drag(pen, along([0, 0], [200, 0]));
    const line = ctx.ids();
    pen.down({ x: 0, y: 100 });
    pen.move(along([0, 100], [200, 100]).slice(1));
    pen.giveUp();
    pen.up();
    expect(pen.previewObjects()).toEqual([]);
    expect(ctx.ids()).toEqual(line);
    drag(pen, along([170, -20], [200, 0], [170, 20]));
    expect(ctx.board.objects).toMatchObject([{ type: "connector", endHead: "arrow" }]);
  });

  it("turns a closed loop into a rectangle", () => {
    const ctx = recognising(fakeToolContext());
    drag(new PenTool(ctx), along([0, 0], [200, 0], [200, 120], [0, 120], [0, 0]));
    expect(ctx.board.objects).toHaveLength(1);
    expect(ctx.board.objects[0]).toMatchObject({ type: "shape", shape: "rect" });
  });

  it("sticks the ends of a recognised line to the shapes they start and end on", () => {
    const ctx = recognising(fakeToolContext([box("a", -50, -50), box("b", 250, -50)]));
    drag(new PenTool(ctx), along([50, 0], [250, 0]));
    const line = ctx.board.objects[2]!;
    expect(line).toMatchObject({ type: "connector", start: { id: "a" }, end: { id: "b" } });
  });

  it("puts both ends of a recognised line onto connection points close by, as the line tool does", () => {
    const ctx = recognising(fakeToolContext([box("a", 0, 0), box("b", 300, 0)]));
    drag(new PenTool(ctx), along([108, 53], [292, 48]));
    expect(ctx.board.objects[2]).toMatchObject({ type: "connector", x1: 100, y1: 50, x2: 300, y2: 50, start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 } });
  });

  it("keeps the gap of an open box when both its ends are close to one point", () => {
    const ctx = recognising(fakeToolContext([box("a", 119, 67, 300, 100)]));
    drag(new PenTool(ctx), along([128, 110], [330, 135], [300, 290], [90, 265], [112, 122]));
    const line = ctx.board.objects[1]!;
    expect(line).toMatchObject({ type: "connector", x1: expect.closeTo(128, 1), y1: expect.closeTo(110, 1), via: [expect.anything(), expect.anything(), expect.anything()], start: { id: "a" } });
    expect(line.type === "connector" && line.x2).toBeLessThan(115);
  });

  it("takes a head at the end as it was drawn, also after that went onto a point", () => {
    for (const tip of [278, 300]) {
      const ctx = recognising(fakeToolContext([box("b", 300, 0)]));
      const pen = new PenTool(ctx);
      drag(pen, along([0, 50], [290, 50]));
      expect(ctx.board.objects[1]).toMatchObject({ x2: 300 });
      drag(pen, along([tip - 25, 30], [tip, 50], [tip - 25, 70]));
      expect(ctx.board.objects.slice(1), `tip at ${tip}`).toMatchObject([{ type: "connector", endHead: "arrow", x2: 300, end: { id: "b" } }]);
    }
  });

  it("makes the line just drawn an arrow when the next stroke is its head", () => {
    const ctx = recognising(fakeToolContext());
    const pen = new PenTool(ctx);
    drag(pen, along([0, 100], [200, 100]));
    const line = ctx.board.objects[0]!;
    drag(pen, along([175, 80], [200, 100], [175, 120]));
    expect(ctx.board.objects).toHaveLength(1);
    expect(ctx.board.objects[0]).toMatchObject({ type: "connector", endHead: "arrow", x1: 0, y1: 100, y2: 100 });
    expect(ctx.board.objects[0]!.id).not.toBe(line.id);
  });

  it("does not make an arrow when another change came between the line and the head", () => {
    const ctx = recognising(fakeToolContext());
    const pen = new PenTool(ctx);
    drag(pen, along([0, 100], [200, 100]));
    ctx.commit({ kind: "add", items: [{ object: box("x", 500, 500), index: 1 }] });
    drag(pen, along([175, 80], [200, 100], [175, 120]));
    expect(ctx.board.objects.map((o) => o.type)).not.toContain("arrow");
  });
});
