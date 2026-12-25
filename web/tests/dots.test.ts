// The connect dots around a shape, connection points and what is added from the dots, without a browser
// (connect-from-dots and connectors specs).
import { describe, expect, it } from "vitest";
import { connectorLike, connectionPoint, copyBeside, dotsOf, dotSource, stickAt, type Side } from "../src/engine/tools/dots";
import { SelectTool } from "../src/engine/tools/select";
import { ShapeTool } from "../src/engine/tools/shape";
import { hits } from "../src/engine/hit";
import { DEFAULT_STYLE } from "../src/engine/style";
import { bounds } from "../src/engine/transform";
import type { BoardObject, ConnectorObject, FrameObject, ImageObject, NoteObject, ShapeKind, ShapeObject, TextObject } from "../src/engine/types";
import { drag, fakeToolContext, measure, pointer } from "./fakeToolContext";

const SIDES: Side[] = ["top", "right", "bottom", "left"];
const shape = (id: string, x: number, y: number, w = 100, h = 60, kind: ShapeKind = "rect"): ShapeObject => ({ id, type: "shape", shape: kind, x, y, w, h, color: "#e03131", width: 3 });
const note: NoteObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "hi", color: "#a5d8ff" };
const text: TextObject = { id: "t", type: "text", x: 10, y: 20, text: "hello", size: 20, color: "#1e1e1e" };
const image: ImageObject = { id: "i", type: "image", x: 0, y: 0, w: 80, h: 40, picture: "p" };

describe("connectionPoint (connectors spec, 'Connection points')", () => {
  it("is the middle of the side where the outline touches it", () => {
    const targets = [...(["rect", "ellipse", "diamond", "cylinder"] as const).map((kind) => shape("a", 10, 20, 120, 80, kind)), { ...shape("a", 10, 20), radius: 16 }, note, text, image];
    for (const o of targets) {
      const { x, y, w, h } = bounds(o, measure);
      const middles = { top: [x + w / 2, y], right: [x + w, y + h / 2], bottom: [x + w / 2, y + h], left: [x, y + h / 2] };
      for (const side of SIDES) {
        const p = connectionPoint(o, side, measure);
        expect(p.x, `${o.type} ${side}`).toBeCloseTo(middles[side][0], 1);
        expect(p.y, `${o.type} ${side}`).toBeCloseTo(middles[side][1], 1);
      }
    }
  });

  it("is on a cloud's outline, whatever its proportions", () => {
    for (const [w, h] of [[100, 100], [200, 90], [300, 70], [60, 260], [147, 101]]) {
      const cloud = shape("c", 5, 5, w, h, "cloud");
      for (const side of SIDES) {
        const p = connectionPoint(cloud, side, measure);
        expect(hits({ ...cloud, width: 0 }, p.x, p.y, 0.01, measure), `${w} x ${h} ${side}`).toBe(true);
      }
    }
  });
});

describe("stickAt (connectors spec, 'Ends snap to connection points')", () => {
  const ctx = fakeToolContext([shape("a", 100, 100)]);

  it("goes onto a point within 12 pixels, also from outside", () => {
    expect(stickAt(ctx, { x: 89, y: 130 }, false)).toMatchObject({ point: { x: 100, y: 130 }, target: { id: "a" }, spot: "left" });
    expect(stickAt(ctx, { x: 87, y: 130 }, false)).toMatchObject({ point: { x: 87, y: 130 }, target: null, near: { id: "a" }, spot: null });
  });

  it("goes onto the centre, or a connection point that is nearer", () => {
    expect(stickAt(ctx, { x: 143, y: 137 }, false)).toMatchObject({ point: { x: 150, y: 130 }, target: { id: "a" }, spot: "centre" });
    expect(stickAt(ctx, { x: 143, y: 137 }, true)).toMatchObject({ point: { x: 143, y: 137 }, spot: null });
    const small = fakeToolContext([shape("a", 100, 100, 20, 20, "ellipse")]);
    expect(stickAt(small, { x: 113, y: 110 }, false).spot).toBe("centre");
    expect(stickAt(small, { x: 116, y: 110 }, false).spot).toBe("right");
  });

  it("leaves an end elsewhere on the object where it is", () => {
    expect(stickAt(ctx, { x: 120, y: 120 }, false)).toMatchObject({ point: { x: 120, y: 120 }, target: { id: "a" }, spot: null });
  });

  it("does not snap freely, nor far away, and counts screen pixels", () => {
    expect(stickAt(ctx, { x: 105, y: 130 }, true)).toMatchObject({ point: { x: 105, y: 130 }, target: { id: "a" }, near: null });
    expect(stickAt(ctx, { x: 70, y: 130 }, false).near).toBeNull();
    const close = fakeToolContext([shape("a", 100, 100)], { x: 0, y: 0, zoom: 4 });
    expect(stickAt(close, { x: 95, y: 130 }, false).spot).toBeNull();
    expect(stickAt(close, { x: 98, y: 130 }, false).spot).toBe("left");
  });
});

describe("stickAt near several objects (connectors spec, 'Ends snap to connection points')", () => {
  const large = shape("large", 0, 0, 600, 400);

  it("goes onto the point of a small object in a large one, whichever was drawn last", () => {
    for (const objects of [[large, shape("small", 200, 100)], [shape("small", 200, 100), large]]) {
      expect(stickAt(fakeToolContext(objects), { x: 192, y: 130 }, false)).toMatchObject({ point: { x: 200, y: 130 }, target: { id: "small" }, near: { id: "small" }, spot: "left" });
    }
  });

  it("goes onto the nearer of two points beside each other", () => {
    const ctx = fakeToolContext([shape("a", 0, 0), shape("b", 128, 0)]);
    expect(stickAt(ctx, { x: 108, y: 30 }, false)).toMatchObject({ point: { x: 100, y: 30 }, target: { id: "a" } });
    expect(stickAt(ctx, { x: 118, y: 30 }, false)).toMatchObject({ point: { x: 128, y: 30 }, target: { id: "b" } });
    const close = fakeToolContext([shape("a", 0, 0), shape("b", 110, 0)]);
    expect(stickAt(close, { x: 103, y: 30 }, false).target?.id).toBe("a");
    expect(stickAt(close, { x: 107, y: 30 }, false).target?.id).toBe("b");
  });

  it("goes, where two points are at one place, to the object the end is on, else to the one drawn last", () => {
    const around = shape("around", 0.1, 0.1, 300.3, 200.7);
    const inner = shape("inner", 100.1, 70.1, 100.3, 60.7);
    expect(stickAt(fakeToolContext([around, inner]), { x: 152, y: 98 }, false)).toMatchObject({ target: { id: "inner" }, spot: "centre" });
    const touching = [shape("a", 0, 0), shape("b", 100, 0)];
    expect(stickAt(fakeToolContext(touching), { x: 91, y: 30 }, false).target?.id).toBe("a");
    expect(stickAt(fakeToolContext(touching), { x: 109, y: 30 }, false).target?.id).toBe("b");
    expect(stickAt(fakeToolContext([...touching].reverse()), { x: 100, y: 38 }, false).target?.id).toBe("a");
  });

  it("sticks as before without a point in reach", () => {
    const ctx = fakeToolContext([large, shape("small", 200, 100)]);
    expect(stickAt(ctx, { x: 180, y: 130 }, false)).toMatchObject({ point: { x: 180, y: 130 }, target: { id: "large" }, spot: null });
    expect(stickAt(ctx, { x: 192, y: 130 }, true)).toMatchObject({ target: { id: "large" }, spot: null });
  });
});

describe("stickAt at a frame (connectors spec, 'Ends stick to a frame's edge')", () => {
  const frame: FrameObject = { id: "f", type: "frame", x: 100, y: 100, w: 400, h: 200, name: "Frame" };
  const ctx = fakeToolContext([frame]);

  it("goes onto the edge from both sides, or a middle of a side", () => {
    expect(stickAt(ctx, { x: 104, y: 150 }, false)).toMatchObject({ point: { x: 100, y: 150 }, target: { id: "f" }, spot: null });
    expect(stickAt(ctx, { x: 96, y: 150 }, true)).toMatchObject({ point: { x: 100, y: 150 }, target: { id: "f" } });
    expect(stickAt(ctx, { x: 109, y: 195 }, false)).toMatchObject({ point: { x: 100, y: 200 }, target: { id: "f" }, spot: "left" });
  });

  it("leaves ends inside it alone, at its centre too", () => {
    expect(stickAt(ctx, { x: 300, y: 200 }, false)).toMatchObject({ point: { x: 300, y: 200 }, target: null, near: null });
    expect(stickAt(ctx, { x: 120, y: 150 }, false)).toMatchObject({ point: { x: 120, y: 150 }, target: null });
  });

  it("goes from the name down to the edge, except with Ctrl", () => {
    expect(stickAt(ctx, { x: 115, y: 88 }, false)).toMatchObject({ point: { x: 115, y: 100 }, target: { id: "f" } });
    expect(stickAt(ctx, { x: 115, y: 88 }, true).target).toBeNull();
  });

  it("goes to the nearer of its own points and those of what lies beside the edge", () => {
    const beside = fakeToolContext([frame, shape("a", 110, 170)]);
    expect(stickAt(beside, { x: 106, y: 201 }, false)).toMatchObject({ target: { id: "a" }, spot: "left" });
    expect(stickAt(beside, { x: 102, y: 201 }, false)).toMatchObject({ target: { id: "f" }, spot: "left" });
  });

  it("does not go onto a point a frame hides, from inside the frame or beside it", () => {
    const above: FrameObject = { ...frame, layer: true };
    const hidden = fakeToolContext([shape("a", 4, 120), above]);
    expect(stickAt(hidden, { x: 93, y: 150 }, false)).toMatchObject({ point: { x: 93, y: 150 }, target: { id: "a" }, spot: null });
    expect(stickAt(hidden, { x: 112, y: 150 }, false)).toMatchObject({ target: null, spot: null });
    const flush = fakeToolContext([shape("a", 0, 120), above]);
    expect(stickAt(flush, { x: 94, y: 150 }, false)).toMatchObject({ target: { id: "a" }, spot: "right" });
  });

  it("keeps the angle of a line from the other end, and lets one beside the edge go", () => {
    expect(stickAt(ctx, { x: 97, y: 147 }, true, undefined, { x: 0, y: 50 })).toMatchObject({ point: { x: 100, y: 150 }, target: { id: "f" } });
    expect(stickAt(ctx, { x: 97, y: 180 }, true, undefined, { x: 97, y: 0 })).toMatchObject({ point: { x: 97, y: 180 }, target: null });
  });
});

describe("the connector tool at connection points", () => {
  const boxes = [shape("a", 0, 0), shape("b", 300, 0)];

  it("snaps both ends", () => {
    const ctx = fakeToolContext([...boxes]);
    drag(new ShapeTool(ctx, "arrow"), [{ x: 92, y: 33 }, { x: 291, y: 26 }]);
    expect(ctx.board.objects[2]).toMatchObject({ x1: 100, y1: 30, x2: 300, y2: 30, start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 } });
  });

  it("snaps neither with Ctrl nor with Shift", () => {
    for (const keys of [{ ctrlKey: true }, { shiftKey: true }]) {
      const ctx = fakeToolContext([...boxes]);
      drag(new ShapeTool(ctx, "arrow"), [{ x: 92, y: 33 }, { x: 305, y: 33 }], keys);
      expect(ctx.board.objects[2]).toMatchObject({ x1: 92, y1: 33, x2: 305, y2: 33 });
    }
  });
});

describe("the connector tool near several objects", () => {
  it("binds the start to the object whose point it goes onto, also under another one", () => {
    const ctx = fakeToolContext([shape("small", 200, 100), shape("large", 0, 0, 600, 400)]);
    drag(new ShapeTool(ctx, "arrow"), [{ x: 308, y: 130 }, { x: 700, y: 500 }]);
    expect(ctx.board.objects[2]).toMatchObject({ x1: 300, y1: 130, start: { id: "small", fx: 1, fy: 0.5 } });
  });
});

describe("dotSource (connect-from-dots spec, 'Connect dots around the selected object')", () => {
  it("is a single shape or note that is neither locked nor tiny", () => {
    const line: ConnectorObject = { id: "l", type: "connector", x1: 0, y1: 0, x2: 50, y2: 50, color: "#1e1e1e", width: 3 };
    const objects: BoardObject[] = [shape("a", 0, 0), note, text, image, line, { ...shape("k", 0, 0), locked: true }];
    const of = (...ids: string[]) => dotSource(objects, new Set(ids), 1)?.id;
    expect([of("a"), of("n")]).toEqual(["a", "n"]);
    expect([of(), of("t"), of("i"), of("l"), of("k"), of("a", "n")]).toEqual(Array(6).fill(undefined));
    expect(dotSource(objects, new Set(["a"]), 0.4)?.id).toBe("a");
    expect(dotSource(objects, new Set(["a"]), 0.39)).toBeNull();
  });

  it("has dots 18 screen pixels from the box at any zoom", () => {
    expect(dotsOf(shape("a", 0, 0), 2).map((d) => [d.side, d.x, d.y])).toEqual([["right", 109, 30], ["bottom", 50, 69], ["left", -9, 30], ["top", 50, -9]]);
  });
});

describe("copyBeside (connect-from-dots spec, 'The copy finds a free place')", () => {
  const a = { ...shape("a", 0, 0), text: "One", groups: ["g"], frame: "f", order: "b0" };

  it("is an empty object like the first, on its own, 100 units away on each side", () => {
    const copy = copyBeside(a, "right", [a], measure);
    expect(copy).toEqual({ ...shape(copy.id, 200, 0) });
    expect(copy.id).not.toBe("a");
    const at = (side: Side) => { const { x, y } = copyBeside(a, side, [a], measure); return [x, y]; };
    expect([at("left"), at("top"), at("bottom")]).toEqual([[-200, 0], [0, -160], [0, 160]]);
    expect(copyBeside(note, "right", [note], measure)).toMatchObject({ type: "note", text: "", color: note.color, x: 300 });
  });

  it("slides to one side and the other in turn", () => {
    const objects: BoardObject[] = [a];
    for (const y of [0, 100, -100, 200]) {
      const copy = copyBeside(a, "right", objects, measure);
      expect([copy.x, copy.y]).toEqual([200, y]);
      objects.push(copy);
    }
    const below = [a, shape("b", 0, 160)];
    expect(copyBeside(a, "bottom", below, measure)).toMatchObject({ x: 140, y: 160 });
  });

  it("goes over connectors, strokes and frames, and stays in a shape around the first", () => {
    const over: BoardObject[] = [
      a,
      { id: "l", type: "connector", x1: 0, y1: 0, x2: 400, y2: 50, color: "#1e1e1e", width: 3 },
      { id: "s", type: "stroke", points: [200, 0, 300, 60], color: "#1e1e1e", width: 3 },
      { id: "f", type: "frame", x: -50, y: -50, w: 300, h: 300, name: "F" },
      shape("around", -100, -100, 900, 500),
    ];
    expect(copyBeside(a, "right", over, measure)).toMatchObject({ x: 200, y: 0 });
  });
});

describe("connectorLike (connect-from-dots spec, 'Looks like the last connector')", () => {
  const from = { x: 0, y: 0 };
  const to = { x: 100, y: 50 };

  it("takes the look and nothing else", () => {
    const last: ConnectorObject = { id: "l", type: "connector", x1: 5, y1: 5, x2: 9, y2: 9, color: "#e03131", width: 6, dash: "dashed", route: "elbow", startHead: "circle", textSize: 24, text: "calls", start: { id: "a", fx: 0, fy: 0 }, legs: [{ axis: "x", t: 0.2, d: 0 }] };
    expect(connectorLike(last, DEFAULT_STYLE, "new", from, to)).toEqual({ id: "new", type: "connector", x1: 0, y1: 0, x2: 100, y2: 50, color: "#e03131", width: 6, dash: "dashed", route: "elbow", startHead: "circle", textSize: 24 });
  });

  it("follows the style of new connectors without one", () => {
    expect(connectorLike(null, DEFAULT_STYLE, "new", from, to)).toEqual({ id: "new", type: "connector", x1: 0, y1: 0, x2: 100, y2: 50, color: DEFAULT_STYLE.color, width: DEFAULT_STYLE.width, endHead: "arrow", markdown: true, font: "sans" });
    expect(connectorLike(null, { ...DEFAULT_STYLE, connectorTextSize: 36 }, "new", from, to).textSize).toBe(36);
  });
});

describe("SelectTool with dots", () => {
  function selected() {
    const ctx = fakeToolContext([shape("a", 0, 0)]);
    ctx.selection.pick(new Set(["a"]));
    return { ctx, tool: new SelectTool(ctx, false) };
  }

  it("adds a copy and its connector in one step, and opens the copy", () => {
    const { ctx, tool } = selected();
    drag(tool, [{ x: 118, y: 30 }]);
    expect(ctx.ops.map((o) => [o.how, o.op.kind])).toEqual([["commit", "add"]]);
    const [, copy, line] = ctx.board.objects;
    expect(line).toMatchObject({ type: "connector", start: { id: "a", fx: 1, fy: 0.5 }, end: { id: copy.id, fx: 0, fy: 0.5 } });
    expect([...ctx.selection]).toEqual([copy.id]);
    expect(ctx.opened).toEqual([`shape text ${copy.id}`]);
  });

  it("waits with a connector dropped on the empty board, and keeps it when finished", () => {
    const { ctx, tool } = selected();
    drag(tool, [{ x: 118, y: 30 }, { x: 300, y: 200 }]);
    expect(ctx.ops).toEqual([]);
    expect(tool.connectingAt()).toEqual({ x: 300, y: 200 });
    expect(tool.previewObjects()).toHaveLength(1);
    tool.finish();
    expect(tool.connectingAt()).toBeNull();
    expect(ctx.board.objects[1]).toMatchObject({ x1: 100, y1: 30, x2: 300, y2: 200, start: { id: "a" } });
    expect(ctx.board.objects[1]).not.toHaveProperty("end");
  });

  it("puts what is picked at the end, met on the side the connector comes from", () => {
    for (const [to, end] of [[{ x: 400, y: 100 }, { fx: 0, fy: 0.5 }], [{ x: 150, y: 400 }, { fx: 0.5, fy: 0 }], [{ x: -400, y: 0 }, { fx: 1, fy: 0.5 }]] as const) {
      const { ctx, tool } = selected();
      drag(tool, [{ x: 118, y: 30 }, to]);
      tool.connect("ellipse");
      const [, added, line] = ctx.board.objects;
      expect(added).toMatchObject({ shape: "ellipse", w: 100, h: 60, color: "#e03131" });
      expect(line).toMatchObject({ x2: expect.closeTo(to.x, 6), y2: expect.closeTo(to.y, 6), end: { id: added.id, fx: expect.closeTo(end.fx, 6), fy: expect.closeTo(end.fy, 6) } });
      expect(ctx.ops).toHaveLength(1);
    }
  });

  it("keeps the angle with Shift and snaps to no point", () => {
    const { ctx, tool } = selected();
    ctx.board.objects.push(shape("b", 300, 5));
    drag(tool, [{ x: 118, y: 30 }, { x: 295, y: 34 }], {});
    expect(ctx.board.objects[2]).toMatchObject({ x2: 300, y2: 35 });
    const again = selected();
    again.ctx.board.objects.push(shape("b", 300, 5));
    again.tool.down({ x: 118, y: 30 }, pointer());
    again.tool.move([{ x: 305, y: 34 }], pointer({ shiftKey: true }));
    again.tool.up({ x: 305, y: 34 }, pointer({ shiftKey: true }));
    expect(again.ctx.board.objects[2]).toMatchObject({ y1: 30, y2: expect.closeTo(30, 6), end: { id: "b" } });
  });

  it("adds nothing when the drag is cancelled", () => {
    const { ctx, tool } = selected();
    tool.down({ x: 118, y: 30 }, pointer());
    tool.move([{ x: 300, y: 200 }], pointer());
    tool.cancel();
    expect([tool.busy(), tool.previewObjects(), ctx.ops]).toEqual([false, [], []]);
  });

  describe("released on the object it came from", () => {
    const small = shape("small", 200, 100);
    const large = shape("large", 0, 0, 600, 400);
    const frame: FrameObject = { id: "f", type: "frame", x: 100, y: 50, w: 193, h: 300, name: "F" };
    /** What a drag from the right dot of "small" to `to` leaves: the lines, and whether the menu waits. */
    function after(objects: BoardObject[], to: { x: number; y: number }) {
      const ctx = fakeToolContext(objects);
      ctx.selection.pick(new Set(["small"]));
      const tool = new SelectTool(ctx, false);
      drag(tool, [{ x: 318, y: 130 }, { x: 350, y: 130 }, to]);
      return { ends: ctx.board.objects.flatMap((o) => (o.type === "connector" ? [o.end?.id] : [])), waits: tool.connectingAt() !== null };
    }
    const nothing = { ends: [], waits: false };

    it("adds nothing, whatever lies under, around or beside it", () => {
      expect(after([large, small], { x: 230, y: 120 })).toEqual(nothing);
      expect(after([small, large], { x: 230, y: 120 })).toEqual(nothing);
      expect(after([frame, small], { x: 291, y: 115 })).toEqual(nothing);
      expect(after([small, shape("beside", 304, 100)], { x: 297, y: 130 })).toEqual(nothing);
    });

    it("sticks to what lies on it, and to the large one beside it", () => {
      expect(after([small, shape("on", 220, 110, 30, 30)], { x: 226, y: 118 })).toEqual({ ends: ["on"], waits: false });
      expect(after([large, small], { x: 400, y: 300 })).toEqual({ ends: ["large"], waits: false });
      expect(after([small, shape("beside", 304, 100)], { x: 306, y: 115 })).toEqual({ ends: ["beside"], waits: false });
    });
  });
});
