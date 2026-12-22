// Keep proportions on shapes, images and notes, and Square and Circle in the chooser
// (move-and-resize, shape-tools, shape-text and board-files specs; issue #171).
import { describe, expect, it } from "vitest";
import { applyOp } from "../src/engine/board";
import { restyle } from "../src/engine/commands";
import { definitionNamed, keepsRatio } from "../src/engine/objects";
import { entryOf, grown } from "../src/engine/shapes";
import { DEFAULT_STYLE, rekept, reshaped } from "../src/engine/style";
import { SelectTool } from "../src/engine/tools/select";
import { ShapeTool } from "../src/engine/tools/shape";
import { selectionFrame } from "../src/engine/tools/handles";
import type { BoardObject, ShapeObject } from "../src/engine/types";
import { box, drag, fakeToolContext, measure, type FakeToolContext } from "./fakeToolContext";

const kept = (o: BoardObject): BoardObject => ({ ...o, keepRatio: true }) as BoardObject;
const note: BoardObject = { id: "n", type: "note", x: 0, y: 300, w: 200, h: 100, text: "", color: "#ffec99" };
const image: BoardObject = { id: "i", type: "image", x: 0, y: 0, w: 400, h: 300, picture: `sha256-${"0".repeat(64)}` };
const stroke: BoardObject = { id: "p", type: "stroke", points: [0, 0, 10, 10], color: "#000", width: 2 };

/** The bottom right corner handle of the selection. */
function corner(ctx: FakeToolContext): { x: number; y: number } {
  const frame = selectionFrame(ctx.board.objects, ctx.selection, measure, 1)!;
  return { x: frame.x + frame.w, y: frame.y + frame.h };
}

function resize(objects: BoardObject[], ids: string[], dx: number, dy: number): FakeToolContext {
  const ctx = fakeToolContext(objects);
  for (const id of ids) ctx.selection.add(id);
  const c = corner(ctx);
  drag(new SelectTool(ctx, false), [c, { x: c.x + dx, y: c.y + dy }]);
  return ctx;
}

describe("reading Keep proportions (board-files spec, 'Kept proportions in a file')", () => {
  it("keeps true on shapes, images and notes, and takes no other value", () => {
    for (const o of [{ ...box("a", 0, 0), color: "#1e1e1e" }, note, image]) {
      const check = definitionNamed(o.type)!.check;
      expect(check({ ...o, keepRatio: true } as never)).toMatchObject({ keepRatio: true });
      expect(check(o as never)).not.toHaveProperty("keepRatio");
      expect(check({ ...o, keepRatio: false } as never)).toBeNull();
      expect(check({ ...o, keepRatio: 1 } as never)).toBeNull();
    }
  });

  it("is kept by texts and diagrams always, by the others only when set", () => {
    expect(keepsRatio({ id: "t", type: "text", x: 0, y: 0, text: "a", size: 20, color: "#000" })).toBe(true);
    expect(keepsRatio(box("a", 0, 0))).toBe(false);
    expect(keepsRatio(kept(box("a", 0, 0)))).toBe(true);
    expect(keepsRatio(image)).toBe(false);
    expect(keepsRatio(kept(note))).toBe(true);
  });
});

describe("resizing (move-and-resize spec, 'Keep proportions')", () => {
  it("A rectangle keeps its proportions without Shift", () => {
    const ctx = resize([kept(box("a", 0, 0, 200, 100))], ["a"], 100, 0);
    expect(ctx.at("a")).toMatchObject({ x: 0, y: 0, w: 300, h: 150 });
  });

  it("A selection with a square keeps the selection's proportions", () => {
    const square = kept(box("s", 0, 0, 100, 100));
    const ctx = resize([square, note], ["s", "n"], 200, 0);
    const [s, n] = [ctx.at("s") as ShapeObject, ctx.at("n") as ShapeObject];
    expect(s.w).toBeCloseTo(s.h, 6);
    expect(n.w / n.h).toBeCloseTo(2, 6);
  });

  it("leaves objects without it free, and switching it changes no size", () => {
    const ctx = resize([box("a", 0, 0, 200, 100)], ["a"], 100, 0);
    expect(ctx.at("a")).toMatchObject({ w: 300, h: 100 });
    expect(rekept(box("a", 0, 0, 200, 100), true)).toMatchObject({ w: 200, h: 100, keepRatio: true });
    expect(rekept(kept(note), false)).not.toHaveProperty("keepRatio");
    expect(rekept(stroke, true)).toBe(stroke);
  });

  it("keeps the window of an image in Crop in its proportions", () => {
    const cropped = { ...image, keepRatio: true, fit: "crop", crop: { x: 0, y: 0, w: 400, h: 300 } } as BoardObject;
    const ctx = resize([cropped], ["i"], -200, -150);
    // The picture stays where it was: relative to the box, which kept its top left corner.
    expect(ctx.at("i")).toMatchObject({ x: 0, y: 0, w: 200, h: 150, crop: { x: 0, y: 0, w: 400, h: 300 } });
  });
});

describe("growing text (shape-text spec, 'Growing with kept proportions')", () => {
  it("A growing circle grows in width as well", () => {
    const circle: ShapeObject = { id: "c", type: "shape", shape: "ellipse", x: 0, y: 0, w: 100, h: 100, color: "#000", width: 2, fit: "grow", keepRatio: true, text: "word ".repeat(40) };
    const out = grown(circle, measure);
    expect(out.h).toBeGreaterThan(100);
    expect(out.w).toBeCloseTo(out.h, 6);
    expect(out).toMatchObject({ x: 0, y: 0 });
    const free = grown({ ...circle, keepRatio: undefined } as unknown as ShapeObject, measure);
    expect(free.w).toBe(100);
  });
});

describe("Square and Circle (shape-tools spec)", () => {
  it("Draw a circle: equal sides without Shift, keeping its proportions", () => {
    const ctx = fakeToolContext();
    ctx.style = () => ({ ...DEFAULT_STYLE, shapeKind: "circle" });
    drag(new ShapeTool(ctx, "shape"), [
      { x: 0, y: 0 },
      { x: 120, y: 80 },
    ]);
    expect(ctx.board.objects[0]).toMatchObject({ shape: "ellipse", w: 120, h: 120, keepRatio: true });
  });

  it("Draw a square: a rectangle with sharp corners", () => {
    const ctx = fakeToolContext();
    ctx.style = () => ({ ...DEFAULT_STYLE, shapeKind: "square" });
    drag(new ShapeTool(ctx, "shape"), [
      { x: 0, y: 0 },
      { x: 80, y: 120 },
    ]);
    expect(ctx.board.objects[0]).toMatchObject({ shape: "rect", w: 120, h: 120, keepRatio: true });
    expect(ctx.board.objects[0]).not.toHaveProperty("radius");
  });

  it("Rectangle to square: the shorter side about the centre, and back to the rectangle", () => {
    const rect = { ...box("a", 0, 0, 200, 100), text: "ok?", radius: 16 } as ShapeObject;
    const square = reshaped(rect, "square") as ShapeObject;
    expect(square).toMatchObject({ shape: "rect", x: 50, y: 0, w: 100, h: 100, text: "ok?", keepRatio: true });
    expect(square).not.toHaveProperty("radius");
    const back = reshaped(square, "rect");
    expect(back).toMatchObject({ w: 100, h: 100 });
    expect(back).not.toHaveProperty("keepRatio");
    expect(reshaped(square, "roundrect")).not.toHaveProperty("keepRatio");
    expect(reshaped(square, "diamond")).toMatchObject({ shape: "diamond", keepRatio: true });
    expect(reshaped(square, "circle")).toMatchObject({ shape: "ellipse", w: 100, h: 100, keepRatio: true });
  });

  it("A circle shows as a circle while it keeps its proportions with equal sides", () => {
    const circle = { ...box("c", 0, 0, 100, 100), shape: "ellipse", keepRatio: true } as ShapeObject;
    expect(entryOf(circle)).toBe("circle");
    expect(entryOf({ ...circle, keepRatio: undefined } as unknown as ShapeObject)).toBe("ellipse");
    expect(entryOf({ ...circle, w: 100.004 })).toBe("circle");
    expect(entryOf({ ...circle, w: 120 })).toBe("ellipse");
    expect(entryOf({ ...circle, shape: "rect" })).toBe("square");
    expect(entryOf({ ...circle, shape: "rect", radius: 8 })).toBe("roundrect");
  });
});

describe("Keep proportions in the inspector (inspector spec)", () => {
  it("switches it for shapes and notes as one change that is undone, and leaves strokes", () => {
    const objects = [box("a", 0, 0), note, stroke];
    const op = restyle(objects, new Set(["a", "n", "p"]), { keepRatio: true }, measure)!;
    expect(op.kind).toBe("update");
    const out = [...objects];
    applyOp(out, op);
    expect(out.map(keepsRatio)).toEqual([true, true, false]);
    expect(out[2]).toBe(stroke);
    expect(out[0]).toMatchObject({ w: 100, h: 100 });
  });
});
