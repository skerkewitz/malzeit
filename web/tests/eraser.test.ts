// The eraser tool without a browser: what it reaches, and one drag as one undo step.
import { describe, expect, it } from "vitest";
import { ERASER_REACH, EraserTool } from "../src/engine/tools/eraser";
import type { BoardObject } from "../src/engine/types";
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

  it("tells what a press would remove, the topmost alone, and asks for a new picture only when that changes", () => {
    const ctx = fakeToolContext([segment("a", 0, 0, 100, 0), segment("b", 50, -50, 50, 50), { ...segment("c", 0, 1, 100, 1), locked: true }]);
    const eraser = new EraserTool(ctx);
    eraser.hover({ x: 10, y: 2 });
    eraser.hover({ x: 20, y: 2 });
    expect([...eraser.fading()]).toEqual(["a"]);
    expect(ctx.calls.scene).toBe(1);
    eraser.hover({ x: 50, y: 2 });
    expect([...eraser.fading()]).toEqual(["b"]);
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

  it("leaves none out of lines close together, in either order and however fast the pointer moves", () => {
    const hatching = Array.from({ length: 30 }, (_, i) => segment(`l${i}`, 50 + i * 3, 0, 50 + i * 3, 100));
    for (const lines of [hatching, [...hatching].reverse()]) {
      const ctx = fakeToolContext(lines);
      drag(new EraserTool(ctx), [{ x: 0, y: 50 }, { x: 200, y: 50 }]);
      expect(ctx.ids()).toEqual([]);
    }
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

  describe("with a mark over a filled box", () => {
    const filled = (id: string, more: object = {}): BoardObject => ({ ...box(id, 0, 0, 200, 100), fill: "#fff", ...more }) as BoardObject;
    const mark = segment("mark", 20, 50, 100, 50);

    it("takes what is on top alone, for the faint look and for the press, and the next with the next press", () => {
      for (const [objects, first] of [[[filled("box"), mark], "mark"], [[mark, filled("box")], "box"]] as const) {
        const ctx = fakeToolContext([...objects]);
        const eraser = new EraserTool(ctx);
        eraser.hover({ x: 50, y: 50 });
        expect([...eraser.fading()]).toEqual([first]);
        drag(eraser, [{ x: 50, y: 50 }]);
        expect(ctx.ids()).toEqual([first === "mark" ? "box" : "mark"]);
        drag(eraser, [{ x: 50, y: 50 }]);
        expect(ctx.ids()).toEqual([]);
      }
    });

    it("leaves the box while the drag is where the mark was, and takes it beyond", () => {
      const ctx = fakeToolContext([filled("box"), mark]);
      const eraser = new EraserTool(ctx);
      eraser.down({ x: 50, y: 50 });
      eraser.move([{ x: 52, y: 51 }, { x: 90, y: 50 }, { x: 30, y: 50 }]);
      expect(ctx.ids()).toEqual(["box"]);
      eraser.move([{ x: 30, y: 80 }]);
      expect(ctx.ids()).toEqual([]);
      eraser.up();
      expect(ctx.ops).toHaveLength(1);
      ctx.board.undo();
      expect(ctx.ids()).toEqual(["box", "mark"]);
    });

    it("passes over what is locked, a frame, what is being written and the inside of an outline, to the next below", () => {
      const over: BoardObject[] = [
        filled("over", { locked: true }),
        filled("over"),
        box("over", 0, 0, 200, 100),
      ];
      for (const [i, top] of over.entries()) {
        const ctx = fakeToolContext([mark, top]);
        if (i === 1) ctx.editing.add("over");
        const eraser = new EraserTool(ctx);
        eraser.hover({ x: 50, y: 50 });
        expect([...eraser.fading()]).toEqual(["mark"]);
        drag(eraser, [{ x: 50, y: 50 }]);
        expect(ctx.ids()).toEqual(["over"]);
      }
      // A frame hides what is behind it, and what is in it lies above it.
      const frame = { id: "frame", type: "frame", x: 0, y: 0, w: 200, h: 100, name: "Login" } as BoardObject;
      const ctx = fakeToolContext([filled("behind", { order: `A${"0".repeat(25)}1` }), frame, { ...mark, frame: "frame" }]);
      drag(new EraserTool(ctx), [{ x: 50, y: 50 }, { x: 50, y: 90 }]);
      expect(ctx.ids()).toEqual(["behind", "frame"]);
    });
  });

  describe("while others change the board during the drag", () => {
    const lines = ["a", "b", "c"].map((id, i) => segment(id, 0, i * 50, 100, i * 50));
    /** The eraser held down beside the lines, on a board whose objects others can then change. */
    function held() {
      const ctx = fakeToolContext(lines);
      const eraser = new EraserTool(ctx);
      eraser.down({ x: 50, y: -30 });
      return { ctx, eraser };
    }
    const wipe = [{ x: 50, y: 130 }];

    it("erases neither what they deleted nor what they added, and undo brings back its own alone", () => {
      const { ctx, eraser } = held();
      const added = segment("new", 0, 75, 100, 75);
      ctx.board.receive([lines[0]!, lines[2]!, added]);
      eraser.move(wipe);
      expect(ctx.ids()).toEqual(["new"]);
      eraser.up();
      ctx.board.undo();
      expect(ctx.ids().sort()).toEqual(["a", "c", "new"]);
    });

    it("does not bring back what they deleted after it was erased", () => {
      const { ctx, eraser } = held();
      eraser.move(wipe);
      ctx.board.receive([lines[0]!, lines[2]!]);
      eraser.up();
      ctx.board.undo();
      expect(ctx.ids()).toEqual(["a", "c"]);
    });

    it("leaves what they deleted and brought back after it was erased", () => {
      const { ctx, eraser } = held();
      eraser.move(wipe);
      ctx.board.receive([lines[0]!, lines[2]!]);
      ctx.board.receive(lines);
      expect(ctx.ids()).toEqual(["b"]);
      eraser.up();
      expect(ctx.ids()).toEqual(["b"]);
      ctx.board.undo();
      expect(ctx.ids()).toEqual(["a", "b", "c"]);
    });

    it("leaves what they moved away or locked, and takes what they changed otherwise as it is now", () => {
      const { ctx, eraser } = held();
      const red = { ...lines[2]!, color: "#f00" };
      ctx.board.receive([segment("a", 500, 0, 600, 0), { ...lines[1]!, locked: true }, red]);
      eraser.move(wipe);
      eraser.up();
      expect(ctx.ids()).toEqual(["a", "b"]);
      ctx.board.undo();
      expect(ctx.at("c")).toEqual(red);
    });
  });
});
