// The eraser tool without a browser: what it reaches, and one drag as one undo step.
import { describe, expect, it } from "vitest";
import { ERASER_REACH, EraserTool } from "../src/engine/tools/eraser";
import { box, drag, fakeToolContext, segment } from "./fakeToolContext";

describe("EraserTool", () => {
  it("removes what the press touches and records it at the release", () => {
    const ctx = fakeToolContext([segment("a", 0, 0, 100, 0), segment("b", 0, 50, 100, 50)]);
    const eraser = new EraserTool(ctx);
    eraser.down({ x: 50, y: 2 });
    expect(ctx.ids()).toEqual(["b"]);
    expect(eraser.busy()).toBe(true);
    expect(ctx.calls.scene).toBe(1);
    expect(ctx.ops).toEqual([]);
    eraser.up();
    expect(eraser.busy()).toBe(false);
    expect(ctx.ops.map((o) => [o.how, o.op.kind])).toEqual([["record", "remove"]]);
  });

  it("reaches a fixed number of screen pixels, whatever the zoom", () => {
    const line = segment("a", 0, 0, 100, 0);
    // Three quarters of the reach away from the line, in canvas units at zoom 1.
    const at = { x: 50, y: ERASER_REACH * 0.75 };
    const plain = fakeToolContext([line]);
    new EraserTool(plain).down(at);
    expect(plain.ids()).toEqual([]);
    // At zoom 2 the same point is one and a half reaches away on screen.
    const zoomed = fakeToolContext([line], { x: 0, y: 0, zoom: 2 });
    new EraserTool(zoomed).down(at);
    expect(zoomed.ids()).toEqual(["a"]);
  });

  it("tells what a press would remove, all of it, and asks for a new picture only when that changes", () => {
    const ctx = fakeToolContext([segment("a", 0, 0, 100, 0), segment("b", 50, -50, 50, 50), { ...segment("c", 0, 1, 100, 1), locked: true }]);
    const eraser = new EraserTool(ctx);
    eraser.hover({ x: 10, y: 2 });
    eraser.hover({ x: 20, y: 2 });
    expect([...eraser.fading()]).toEqual(["a"]);
    expect(ctx.calls.scene).toBe(1);
    eraser.hover({ x: 50, y: 2 });
    expect([...eraser.fading()]).toEqual(["a", "b"]);
    eraser.leave();
    expect([...eraser.fading()]).toEqual([]);
    expect(ctx.calls.scene).toBe(3);
    expect(ctx.ids()).toEqual(["a", "b", "c"]);
  });

  it("does not jump over a thin line when the pointer moves fast", () => {
    const ctx = fakeToolContext([segment("a", 50, -100, 50, 100)]);
    // One move from one side of the line to the other.
    drag(new EraserTool(ctx), [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ]);
    expect(ctx.ids()).toEqual([]);
  });

  it("is one undo step that puts every object back where it was", () => {
    const objects = [segment("a", 0, 0, 100, 0), box("keep", 300, 300, 10, 10), segment("b", 0, 50, 100, 50), segment("c", 0, 100, 100, 100)];
    const ctx = fakeToolContext(objects);
    drag(new EraserTool(ctx), [
      { x: 50, y: 100 },
      { x: 50, y: 50 },
      { x: 50, y: 0 },
    ]);
    expect(ctx.ids()).toEqual(["keep"]);
    expect(ctx.ops).toHaveLength(1);
    const op = ctx.ops[0]!.op;
    expect(op.kind === "remove" && op.items.map((p) => [p.object.id, p.index])).toEqual([
      ["a", 0],
      ["b", 2],
      ["c", 3],
    ]);
    ctx.board.undo();
    expect(ctx.ids()).toEqual(["a", "keep", "b", "c"]);
  });

  it("leaves alone what is being written", () => {
    const ctx = fakeToolContext([segment("a", 0, 0, 100, 0)]);
    ctx.editing.add("a");
    drag(new EraserTool(ctx), [{ x: 50, y: 0 }, { x: 50, y: 0 }]);
    expect(ctx.ids()).toEqual(["a"]);
    expect(ctx.ops).toEqual([]);
  });

  it("records nothing for a drag that is given up, and the shared board still has what it took", () => {
    const ctx = fakeToolContext([segment("a", 0, 0, 100, 0), segment("b", 0, 50, 100, 50)]);
    const eraser = new EraserTool(ctx);
    eraser.down({ x: 50, y: 0 });
    eraser.giveUp();
    eraser.move([{ x: 50, y: 50 }]);
    eraser.up();
    expect(ctx.ops).toEqual([]);
    ctx.board.reset();
    expect(ctx.ids()).toEqual(["a", "b"]);
  });

  it("keeps what it took so far when the drag is lost, and records nothing for an empty drag", () => {
    const ctx = fakeToolContext([segment("a", 0, 0, 100, 0)]);
    const eraser = new EraserTool(ctx);
    eraser.down({ x: 50, y: 0 });
    eraser.cancel();
    expect(ctx.ids()).toEqual([]);
    expect(ctx.ops.map((o) => o.op.kind)).toEqual(["remove"]);
    drag(eraser, [{ x: 500, y: 500 }, { x: 600, y: 600 }]);
    eraser.move([{ x: 50, y: 0 }]);
    eraser.preview();
    expect(ctx.ops).toHaveLength(1);
  });
});
