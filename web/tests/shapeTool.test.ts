// The line, arrow and shape tools without a browser (shape-tools and connectors specs).
import { describe, expect, it } from "vitest";
import { DEFAULT_STYLE } from "../src/engine/style";
import { MIN_DRAG_PIXELS, ShapeTool } from "../src/engine/tools/shape";
import { box, countingContext, drag, fakeToolContext, pointer } from "./fakeToolContext";

describe("ShapeTool", () => {
  it("draws a box from corner to corner in the style's kind, normalised", () => {
    const ctx = fakeToolContext();
    drag(new ShapeTool(ctx, "shape"), [
      { x: 100, y: 80 },
      { x: 20, y: 10 },
    ]);
    expect(ctx.board.objects).toHaveLength(1);
    const shape = ctx.board.objects[0]!;
    expect(shape).toMatchObject({ type: "shape", shape: "rect", x: 20, y: 10, w: 80, h: 70, color: DEFAULT_STYLE.color });
    // Properties at their default are left out.
    expect(shape).not.toHaveProperty("fill");
    expect(shape).not.toHaveProperty("outline");
    expect(ctx.ops.map((o) => [o.how, o.op.kind])).toEqual([["commit", "add"]]);
  });

  it("takes fill, outline and kind from the style at the press", () => {
    const ctx = fakeToolContext();
    ctx.style = () => ({ ...DEFAULT_STYLE, shapeKind: "ellipse", fill: "#ffec99", outline: "dashed" });
    drag(new ShapeTool(ctx, "shape"), [
      { x: 0, y: 0 },
      { x: 50, y: 40 },
    ]);
    expect(ctx.board.objects[0]).toMatchObject({ shape: "ellipse", fill: "#ffec99", outline: "dashed" });
  });

  it("makes a square with Shift, also when Shift comes during the drag", () => {
    const ctx = fakeToolContext();
    const tool = new ShapeTool(ctx, "shape");
    tool.down({ x: 0, y: 0 }, pointer());
    tool.move([{ x: 80, y: 30 }], pointer());
    tool.move([{ x: 80, y: 30 }], pointer({ shiftKey: true }));
    expect(tool.previewObjects()[0]).toMatchObject({ w: 80, h: 80 });
    tool.up({ x: 80, y: 30 }, pointer({ shiftKey: true }));
    expect(ctx.board.objects[0]).toMatchObject({ x: 0, y: 0, w: 80, h: 80 });
  });

  it("draws a line, at a step of 45 degrees with Shift", () => {
    const ctx = fakeToolContext();
    const line = new ShapeTool(ctx, "line");
    drag(line, [
      { x: 0, y: 0 },
      { x: 100, y: 10 },
    ]);
    drag(line, [{ x: 0, y: 0 }, { x: 100, y: 10 }], { shiftKey: true });
    expect(ctx.board.objects).toMatchObject([
      { type: "connector", x1: 0, y1: 0, x2: 100, y2: 10 },
      { type: "connector", x2: expect.closeTo(Math.hypot(100, 10), 6), y2: expect.closeTo(0, 6) },
    ]);
  });

  it("adds nothing for a drag shorter than a few screen pixels", () => {
    const ctx = fakeToolContext([], { x: 0, y: 0, zoom: 4 });
    const short = (MIN_DRAG_PIXELS - 0.5) / 4;
    drag(new ShapeTool(ctx, "shape"), [
      { x: 0, y: 0 },
      { x: short, y: 0 },
    ]);
    expect(ctx.board.objects).toEqual([]);
    drag(new ShapeTool(ctx, "arrow"), [
      { x: 0, y: 0 },
      { x: MIN_DRAG_PIXELS / 4, y: 0 },
    ]);
    expect(ctx.board.objects.map((o) => o.type)).toEqual(["connector"]);
  });

  it("adds nothing for a click near a connection point, the centre or on a frame's name", () => {
    const objects = [{ id: "f", type: "frame", x: 300, y: 100, w: 200, h: 200, name: "Frame" } as const, box("a", 0, 0)];
    for (const kind of ["line", "arrow"] as const) {
      for (const [x, y] of [[90, 50], [57, 57], [108, 50], [315, 88]] as const) {
        const ctx = fakeToolContext([...objects]);
        drag(new ShapeTool(ctx, kind), [{ x, y }]);
        drag(new ShapeTool(ctx, kind), [{ x, y }, { x: x + 2, y }]);
        expect(ctx.ids(), `${kind} at ${x}, ${y}`).toEqual(["f", "a"]);
      }
    }
  });

  it("measures a drag from the press and not from the point its start went to", () => {
    const ctx = fakeToolContext([box("a", 0, 0)]);
    // 13 pixels from the press, though only 2 from the connection point.
    drag(new ShapeTool(ctx, "arrow"), [{ x: 89, y: 50 }, { x: 102, y: 50 }], { ctrlKey: true });
    expect(ctx.ids()).toHaveLength(2);
    // Both ends go onto one point: there is no line to see.
    drag(new ShapeTool(ctx, "arrow"), [{ x: 89, y: 50 }, { x: 105, y: 50 }]);
    expect(ctx.ids()).toHaveLength(2);
  });

  it("sticks the ends of an arrow to what they are drawn on, and highlights the target", () => {
    const ctx = fakeToolContext([box("a", 0, 0), box("b", 300, 0)]);
    const arrow = new ShapeTool(ctx, "arrow");
    arrow.down({ x: 50, y: 50 }, pointer());
    arrow.move([{ x: 350, y: 50 }], pointer());
    const { ctx: canvas, calls } = countingContext();
    arrow.preview(canvas);
    // The arrow and then the highlight of "b".
    expect(calls.filter((c) => c === "stroke").length).toBeGreaterThan(1);
    arrow.up({ x: 350, y: 50 }, pointer());
    expect(ctx.board.objects[2]).toMatchObject({ type: "connector", endHead: "arrow", start: { id: "a", fx: 0.5, fy: 0.5 }, end: { id: "b", fx: 0.5, fy: 0.5 } });
  });

  it("marks what the start will stick to before the press, and asks for a new picture only when that changes", () => {
    const ctx = fakeToolContext([box("a", 0, 0), box("b", 300, 0)]);
    const arrow = new ShapeTool(ctx, "arrow");
    const strokes = () => {
      const { ctx: canvas, calls } = countingContext();
      arrow.preview(canvas);
      return calls.filter((c) => c === "stroke").length;
    };
    const none = { shift: false, ctrl: false };
    arrow.hover({ x: 200, y: 300 }, none);
    expect([strokes(), ctx.calls.preview]).toEqual([0, 1]);
    arrow.hover({ x: 30, y: 30 }, none);
    arrow.hover({ x: 32, y: 31 }, none);
    expect(strokes()).toBeGreaterThan(0);
    expect(ctx.calls.preview).toBe(2);
    arrow.leave();
    expect(strokes()).toBe(0);
  });

  it("reports a new arrow between two objects, and neither a loose one nor a line without a head", () => {
    const ctx = fakeToolContext([box("a", 0, 0), box("b", 300, 0)]);
    const between = [{ x: 50, y: 50 }, { x: 350, y: 50 }];
    drag(new ShapeTool(ctx, "arrow"), [{ x: 50, y: 50 }, { x: 250, y: 200 }]);
    const { connector } = ctx.style();
    ctx.style = () => ({ ...DEFAULT_STYLE, connector: { ...connector, endHead: "none" } });
    drag(new ShapeTool(ctx, "line"), between);
    const words = () => ctx.opened.filter((o) => o.startsWith("words"));
    expect(words()).toEqual([]);
    ctx.style = () => DEFAULT_STYLE;
    drag(new ShapeTool(ctx, "arrow"), between);
    expect(words()).toEqual([`words for ${ctx.ids().at(-1)}`]);
  });

  it("writes on an arrow and finishes that with the next press, which draws", () => {
    const ctx = fakeToolContext([box("a", 0, 0)]);
    const tool = new ShapeTool(ctx, "arrow");
    tool.write("x");
    drag(tool, [{ x: 200, y: 200 }, { x: 300, y: 200 }]);
    expect(ctx.opened).toEqual(["text of x", "finished", `used ${ctx.ids().at(-1)}`]);
    expect(ctx.ids()).toHaveLength(2);
  });

  it("does not stick a box to anything", () => {
    const ctx = fakeToolContext([box("a", 0, 0)]);
    drag(new ShapeTool(ctx, "shape"), [
      { x: 50, y: 50 },
      { x: 150, y: 150 },
    ]);
    expect(ctx.board.objects[1]).not.toHaveProperty("start");
  });

  it("shows the drag on the live layer only, and nothing after a cancel", () => {
    const ctx = fakeToolContext();
    const tool = new ShapeTool(ctx, "shape");
    expect(tool.previewObjects()).toEqual([]);
    tool.preview(countingContext().ctx);
    tool.move([{ x: 1, y: 1 }], pointer());
    tool.up({ x: 1, y: 1 }, pointer());
    tool.down({ x: 0, y: 0 }, pointer());
    tool.move([{ x: 40, y: 40 }], pointer());
    expect(tool.busy()).toBe(true);
    expect(tool.previewObjects()).toHaveLength(1);
    tool.cancel();
    expect(tool.busy()).toBe(false);
    expect(tool.previewObjects()).toEqual([]);
    expect(ctx.board.objects).toEqual([]);
  });
});
