// Scaling as a picture (move-and-resize spec, "What scaling changes" and "Limits while scaling"; ADR-6J4X1K7F).
import { describe, expect, it } from "vitest";
import { bindTo } from "../src/engine/connectors";
import { directionOf, fillOf } from "../src/engine/gradient";
import { scale, scaled, scaledWith, scalesMore } from "../src/engine/scale";
import { layoutShapeText, MAX_RADIUS } from "../src/engine/shapes";
import { selectionFrame } from "../src/engine/tools/handles";
import { SelectTool } from "../src/engine/tools/select";
import { ownBox } from "../src/engine/transform";
import { middleOf, turnedPlace } from "../src/engine/turn";
import type { BoardObject, ConnectorObject, FrameObject, ImageObject, ShapeObject, Stroke, TextObject } from "../src/engine/types";
import { box, drag, fakeToolContext, measure, pointer, type FakeToolContext } from "./fakeToolContext";

const shape = (id: string, more: Partial<ShapeObject> = {}): ShapeObject => ({ ...(box(id, 0, 0, 100, 60) as ShapeObject), width: 4, ...more });
const text = (more: Partial<TextObject> = {}): TextObject => ({ id: "t", type: "text", x: 10, y: 20, text: "Gain", size: 24, color: "#000000", ...more });
const line = (more: Partial<ConnectorObject> = {}): ConnectorObject => ({ id: "c", type: "connector", x1: 0, y1: 0, x2: 100, y2: 0, color: "#000000", width: 2, ...more }) as ConnectorObject;
const frame: FrameObject = {
  id: "f", type: "frame", x: 0, y: 0, w: 200, h: 200, name: "",
  grids: [
    { kind: "squares", step: 20, color: "#ff0000", opacity: 10 },
    { kind: "columns", count: 3, gutter: 10, margin: 5, size: 40, offset: 6, align: "stretch", color: "#ff0000", opacity: 10 },
  ],
} as unknown as FrameObject;
const O = { x: 0, y: 0 };
const one = <T extends BoardObject>(o: T, by: number): T => scaled([o], O, by, measure)[0] as T;

/** `objects` after the objects `ids` are scaled about their middle. */
function after(objects: BoardObject[], ids: string[], by: number): BoardObject[] {
  const op = scale(objects, new Set(ids), by, measure);
  return op?.kind === "update" ? objects.map((o) => op.items.find((i) => i.before === o)?.after ?? o) : objects;
}

describe("what scaling changes", () => {
  it("a shape: its box, line width, text size and corners, and no colour or dash", () => {
    const o = shape("a", { x: 10, y: 20, textSize: 30, radius: 12, outline: "dashed", fill: "#ff0000" });
    expect(one(o, 2)).toEqual({ ...o, x: 20, y: 40, w: 200, h: 120, width: 8, textSize: 60, radius: 24 });
    expect(one(shape("a", { radius: [0, 4, 8, 12] }), 0.5).radius).toEqual([0, 2, 4, 6]);
  });

  it("the usual text size of a shape and a connector, which is not stored, and is left out again at its value", () => {
    expect(one(shape("a"), 2).textSize).toBe(48);
    expect(one(shape("a", { textSize: 48 }), 0.5)).not.toHaveProperty("textSize");
    expect(one(line(), 2)).toMatchObject({ x2: 200, width: 4, textSize: 32 });
    expect(one(line({ textSize: 32 }), 0.5)).not.toHaveProperty("textSize");
  });

  it("the text shown in a low shape, which shows as large in one resized to that size (ADR-6J5JYMNH)", () => {
    const low = shape("a", { w: 100, h: 44, text: "Gain" });
    const half = one(low, 0.5);
    expect(half).toMatchObject({ w: 50, h: 22, textSize: 12 });
    const size = (o: ShapeObject) => layoutShapeText(o, "Gain", measure).size;
    expect(size(half) / size(low)).toBeCloseTo(0.5, 2);
    expect(size({ ...low, w: 50, h: 22 })).toBeCloseTo(size(half), 1);
  });

  it("corners as round as they can be stay so", () => {
    expect(one(shape("a", { radius: MAX_RADIUS }), 0.5).radius).toBe(MAX_RADIUS);
  });

  it("a custom shadow: its offset and blur up to their limits, and not Raised or Sunken", () => {
    const own = { x: -30, y: 60, blur: 8, color: "#00000080", inside: true } as const;
    expect(one(shape("a", { fill: "#ff0000", shadow: own }), 2).shadow).toEqual({ ...own, x: -60, y: 120, blur: 16 });
    expect(one(shape("a", { shadow: own }), 20).shadow).toEqual({ ...own, x: -200, y: 200, blur: 100 });
    expect(one(shape("a", { shadow: "raised" }), 2).shadow).toBe("raised");
    const image: ImageObject = { id: "i", type: "image", x: 0, y: 0, w: 40, h: 20, picture: "p", shadow: own };
    expect([one(image, 0.5).shadow, scalesMore(image), scalesMore({ ...image, shadow: "raised" })]).toEqual([{ ...own, x: -15, y: 30, blur: 4 }, true, false]);
  });

  it("the angles and the hole of an arc stay", () => {
    const arc = shape("a", { shape: "arc", arcStart: 225, arcEnd: 135, hole: 0.7 });
    expect(one(arc, 3)).toMatchObject({ arcStart: 225, arcEnd: 135, hole: 0.7, width: 12 });
  });

  it("opacity, weight and letter spacing are no lengths and stay", () => {
    const look = { opacity: 0.4, groups: ["g"], groupOpacity: { g: 0.5 }, weight: "semibold", letterSpacing: 0.1 } as const;
    const same = { ...look, groups: ["g"] };
    expect(one(shape("a", { ...same, text: "Gain" }), 2)).toMatchObject({ ...same, textSize: 48 });
    expect(one(text(same), 2)).toMatchObject({ ...same, size: 48 });
  });

  it("a gradient is in shares of the box and stays, so it looks the same in the scaled shape", () => {
    const look = { fill: "#d0ebff", gradient: { kind: "linear", from: [0.2, 0], to: [0.5, 1.5], stops: [[1, "#1971c2"]] } } satisfies Partial<ShapeObject>;
    const before = shape("a", look);
    const after = one(before, 2);
    expect(after).toMatchObject({ w: 200, h: 120, ...look });
    expect([directionOf(after, after.gradient!), fillOf(after)]).toEqual([directionOf(before, before.gradient!), { ...(fillOf(before) as object), from: { x: 40, y: 0 }, to: { x: 100, y: 180 } }]);
  });

  it("a text: its size and its width", () => {
    expect(one(text({ w: 120 }), 2)).toMatchObject({ x: 20, y: 40, size: 48, w: 240 });
  });

  it("a stroke, and the crop of an image", () => {
    const stroke: Stroke = { id: "s", type: "stroke", points: [0, 0, 10, 20], color: "#000000", width: 3 };
    expect(one(stroke, 2)).toMatchObject({ points: [0, 0, 20, 40], width: 6 });
    const image: ImageObject = { id: "i", type: "image", x: 0, y: 0, w: 100, h: 50, picture: `sha256-${"0".repeat(64)}`, fit: "crop", crop: { x: -10, y: -5, w: 200, h: 100 } };
    expect(one(image, 2)).toMatchObject({ w: 200, h: 100, crop: { x: -20, y: -10, w: 400, h: 200 } });
  });

  it("the control points and legs of a connector", () => {
    expect(one(line({ via: [{ t: 0.5, dx: 10, dy: 40 }] }), 2).via).toEqual([{ t: 0.5, dx: 20, dy: 80 }]);
    expect(one(line({ route: "elbow", y2: 80, legs: [{ axis: "x", t: 0.5, d: 12 }] }), 2).legs).toEqual([{ axis: "x", t: 0.5, d: 24 }]);
  });

  it("a frame with what it holds, its grids too, without what is locked in it", () => {
    const inside = { ...shape("a", { x: 50, y: 50, w: 40, h: 40 }), frame: "f" };
    const locked = { ...shape("l", { x: 120, y: 120, w: 40, h: 40 }), frame: "f", locked: true } as BoardObject;
    const [f, a, l] = after([frame, inside, locked], ["f"], 2) as [FrameObject, ShapeObject, ShapeObject];
    expect(f).toMatchObject({ x: -100, y: -100, w: 400, h: 400 });
    expect(f.grids).toMatchObject([{ step: 40 }, { count: 3, gutter: 20, margin: 10, size: 80, offset: 12, opacity: 10 }]);
    expect(a).toMatchObject({ x: 0, y: 0, w: 80, h: 80, width: 8, frame: "f" });
    expect(l).toBe(locked);
  });

  it("an end that sticks to something outside keeps sticking, and what it sticks to stays", () => {
    const [a, b] = [shape("a"), shape("b", { x: 400 })];
    const c = line({ start: bindTo(a, 100, 30, measure), end: bindTo(b, 400, 30, measure), x1: 100, y1: 30, x2: 400, y2: 30 });
    const now = after([a, b, c], ["a", "c"], 2);
    expect(now[1]).toBe(b);
    expect(now[2]).toMatchObject({ start: { id: "a" }, end: { id: "b" }, width: 4, x2: 400, y2: 30 });
  });

  it("something at an angle keeps it, and every distance grows by the factor", () => {
    const o = shape("a", { x: 10, y: 20, angle: 30 } as Partial<ShapeObject>);
    const to = one(o, 2);
    expect(to).toMatchObject({ w: 200, h: 120, angle: 30, width: 8 });
    const middle = (s: ShapeObject) => [s.x + s.w / 2, s.y + s.h / 2];
    expect(middle(to)).toEqual(middle(o).map((v) => v * 2));
  });
});

describe("limits while scaling", () => {
  it("each value stops at its own while the rest goes on", () => {
    const o = shape("a", { width: 1, textSize: 30, radius: 20 });
    expect(one(o, 0.1)).toMatchObject({ w: 10, width: 0.5, textSize: 4, radius: 2 });
    expect(one(o, 60)).toMatchObject({ w: 6000, width: 50, textSize: 400, radius: 1200 });
    expect(one(text(), 0.1).size).toBe(4);
  });

  it("a mark gets wider than any line (highlighter spec)", () => {
    const pen: Stroke = { id: "s", type: "stroke", points: [0, 0, 9, 0], color: "#000000", width: 30 };
    expect([2, 10, 0.001].map((by) => one({ ...pen, highlight: true }, by).width)).toEqual([60, 200, 0.5]);
    expect(one(pen, 2).width).toBe(50);
  });

  it("a value past its limit does not jump to it", () => {
    expect(one(text({ size: 2 }), 0.5).size).toBe(2);
    expect(one(text({ size: 2 }), 1.5).size).toBe(3);
    expect(one(text({ size: 600 }), 2).size).toBe(600);
  });

  it("a text at an angle that stops keeps its upper left corner in its place", () => {
    const o = text({ size: 300, angle: 90 } as Partial<TextObject>);
    const free = one(text({ size: 100, angle: 90 } as Partial<TextObject>), 3);
    expect(free.size).toBe(300);
    const corner = (t: TextObject) => {
      const own = ownBox(t, measure);
      return turnedPlace({ x: own.x, y: own.y }, middleOf(own), 90);
    };
    const [from, to] = [corner(o), corner(one(o, 3))];
    expect(one(o, 3).size).toBe(400);
    expect(to.x).toBeCloseTo(from.x * 3, 3);
    expect(to.y).toBeCloseTo(from.y * 3, 3);
  });
});

describe("by a percentage", () => {
  it("keeps the middle, and is no change at 100%", () => {
    expect(after([shape("a", { h: 100 })], ["a"], 2)[0]).toMatchObject({ x: -50, y: -50, w: 200, h: 200, width: 8 });
    expect(scale([shape("a")], new Set(["a"]), 1, measure)).toBeNull();
    expect(scale([shape("a")], new Set(["a"]), Number.NaN, measure)).toBeNull();
    expect(scale([{ ...shape("a"), locked: true } as BoardObject], new Set(["a"]), 2, measure)).toBeNull();
  });

  it("stops at 1 unit and at a hundred times", () => {
    const small = after([shape("a", { w: 10, h: 10 })], ["a"], 0.01)[0] as ShapeObject;
    expect(small.w).toBeCloseTo(1);
    expect((after([shape("a")], ["a"], 1e9)[0] as ShapeObject).w).toBe(10000);
  });
});

describe("Alt at a corner", () => {
  function selected(objects: BoardObject[], ids: string[]): { ctx: FakeToolContext; tool: SelectTool; corner: { x: number; y: number } } {
    const ctx = fakeToolContext(objects);
    for (const id of ids) ctx.selection.add(id);
    const f = selectionFrame(ctx.board.objects, ctx.selection, measure, 1)!;
    return { ctx, tool: new SelectTool(ctx, false), corner: { x: f.x + f.w, y: f.y + f.h } };
  }
  const by = (c: { x: number; y: number }, dx: number, dy: number) => ({ x: c.x + dx, y: c.y + dy });

  it("scales about the opposite corner, as one change", () => {
    const { ctx, tool, corner } = selected([shape("a", { h: 100, radius: 10 })], ["a"]);
    drag(tool, [corner, by(corner, 100, 100)], { altKey: true });
    expect(ctx.at("a")).toMatchObject({ x: 0, y: 0, w: 200, h: 200, width: 8, radius: 20, textSize: 48 });
    expect(ctx.ops).toHaveLength(1);
  });

  it("released during the drag leaves a plain resize, also of a frame whose things it had scaled", () => {
    const inside = { ...shape("a", { x: 50, y: 50, w: 40, h: 40 }), frame: "f" };
    const { ctx, tool, corner } = selected([frame, inside], ["f"]);
    tool.down(corner, pointer());
    tool.move([by(corner, 100, 100)], pointer({ altKey: true }));
    expect(ctx.at("a")).toMatchObject({ x: 75, w: 60, width: 6 });
    tool.move([by(corner, 100, 100)], pointer());
    expect(ctx.at("a")).toEqual(inside);
    tool.up(by(corner, 100, 100), pointer());
    expect(ctx.at("f")).toMatchObject({ w: 300, h: 300, grids: frame.grids });
    expect(ctx.at("a")).toEqual(inside);
  });

  it("loses nothing at a limit within one drag, and Escape puts everything back", () => {
    const { ctx, tool, corner } = selected([shape("a", { h: 100, width: 1 })], ["a"]);
    tool.down(corner, pointer({ altKey: true }));
    tool.move([by(corner, -75, -75)], pointer({ altKey: true }));
    expect((ctx.at("a") as ShapeObject).width).toBe(0.5);
    tool.move([corner], pointer({ altKey: true }));
    expect((ctx.at("a") as ShapeObject).width).toBe(1);
    tool.move([by(corner, 50, 50)], pointer({ altKey: true }));
    tool.cancel();
    expect(ctx.at("a")).toEqual(shape("a", { h: 100, width: 1 }));
    expect(ctx.ops).toEqual([]);
  });

  it("scales a level line by its length", () => {
    const { ctx, tool, corner } = selected([line(), line({ id: "d", x1: 0, x2: 100 })], ["c", "d"]);
    drag(tool, [corner, by(corner, 100, 0)], { altKey: true });
    const c = ctx.at("c") as ConnectorObject;
    expect(c.x2 - c.x1).toBeGreaterThan(180);
    expect(c.width / 2).toBeCloseTo((c.x2 - c.x1) / 100, 6);
  });
});

it("knows what a scaling changes beyond a resize", () => {
  expect(scalesMore(shape("a"))).toBe(true);
  expect(scalesMore(text())).toBe(false);
  expect(scalesMore({ id: "n", type: "note", x: 0, y: 0, w: 10, h: 10, text: "", color: "#ffec99" })).toBe(false);
  expect(scaledWith([frame, { ...shape("a"), frame: "f" }], ["f"]).map((o) => o.id)).toEqual(["f", "a"]);
});
