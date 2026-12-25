// The highlighter without a browser: its strokes, its own style, and Shift (highlighter spec).
import { describe, expect, it } from "vitest";
import { DEFAULT_STYLE } from "../src/engine/style";
import { checkedObject, storedObject } from "../src/engine/format";
import { HighlighterTool } from "../src/engine/tools/highlighter";
import type { Stroke } from "../src/engine/types";
import { drawObject } from "../src/engine/render";
import { countingContext, fakeToolContext, measure } from "./fakeToolContext";

const FREE = { shiftKey: false, ctrlKey: false, metaKey: false };
const SHIFT = { ...FREE, shiftKey: true };
const at = (x: number, y: number) => ({ x, y });

function begun() {
  const ctx = fakeToolContext();
  const tool = new HighlighterTool(ctx);
  tool.down(at(10, 20), FREE);
  return { ctx, tool, points: () => (tool.previewObjects()[0] as Stroke).points };
}

describe("HighlighterTool", () => {
  it("adds a stroke in its own colour and width, marked as a highlighter's", () => {
    const { ctx, tool } = begun();
    tool.move([at(60, 24), at(110, 20)], FREE);
    expect(tool.busy()).toBe(true);
    expect(ctx.board.objects).toEqual([]);
    tool.up();
    expect(tool.busy()).toBe(false);
    expect(ctx.board.objects).toHaveLength(1);
    expect(ctx.board.objects[0]).toMatchObject({ type: "stroke", highlight: true, color: DEFAULT_STYLE.highlightColor, width: DEFAULT_STYLE.highlightWidth });
    // It stays the active tool, as the pen does.
    expect(ctx.opened).toEqual([]);
  });

  it("is straight and level while Shift is held, and free again without it", () => {
    const { ctx, tool, points } = begun();
    tool.move([at(60, 34), at(110, 26)], FREE);
    const free = points();
    expect(free.length).toBeGreaterThan(4);
    // The key alone, with the pointer at rest.
    tool.move([at(110, 26)], SHIFT);
    const [x1, y1, x2, y2, ...more] = points();
    expect([x1, y1, y2, more]).toEqual([10, 20, 20, []]);
    expect(x2).toBeCloseTo(10 + Math.hypot(100, 6));
    tool.move([at(110, 26)], FREE);
    expect(points()).toEqual(free);
    tool.move([at(110, 122)], SHIFT);
    const [, , dx, dy] = points();
    expect(dx! - 10).toBeCloseTo(dy! - 20);
    tool.up();
    expect((ctx.board.objects[0] as Stroke).points).toHaveLength(4);
  });

  it("draws a dot for a click, also with Shift", () => {
    for (const keys of [FREE, SHIFT]) {
      const ctx = fakeToolContext();
      const tool = new HighlighterTool(ctx);
      tool.down(at(10, 20), keys);
      tool.up();
      expect(ctx.board.objects[0]).toMatchObject({ points: [10, 20], highlight: true });
    }
  });

  it("drops a stroke that is given up", () => {
    const { ctx, tool } = begun();
    tool.move([at(60, 24)], FREE);
    tool.giveUp();
    tool.up();
    expect(tool.previewObjects()).toEqual([]);
    expect(ctx.board.objects).toEqual([]);
  });
});

describe("a highlighter's stroke", () => {
  const mark: Stroke = { id: "m", type: "stroke", points: [0, 0, 9, 0], color: "#ffeb3b", width: 24, highlight: true };

  it("is saved as one, and a pen's has no such property", () => {
    expect(storedObject(mark)).toHaveProperty("highlight", true);
    const { highlight: _, ...pen } = mark;
    expect(checkedObject(pen)).not.toHaveProperty("highlight");
    expect(checkedObject(mark)).toEqual(mark);
  });

  it("multiplies on the canvas, and what is drawn after it does not", () => {
    const { ctx } = countingContext();
    const modes: string[] = [];
    let mode = "source-over";
    const watched = new Proxy(ctx, {
      set: (target, key, value) => {
        if (key === "globalCompositeOperation") mode = value;
        return Reflect.set(target, key, value);
      },
      get: (target, key) => {
        if (key === "stroke") modes.push(mode);
        return Reflect.get(target, key);
      },
    });
    drawObject(watched, mark, measure);
    const { highlight: _, ...pen } = mark;
    drawObject(watched, pen, measure);
    expect(modes).toEqual(["multiply", "source-over"]);
  });
});
