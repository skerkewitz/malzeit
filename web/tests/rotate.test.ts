// Objects at an angle (ADR-6J3VPXSA): where they are, how they turn, are resized and cropped, and what sticks to them.
import { describe, expect, it } from "vitest";
import { align } from "../src/engine/align";
import { bindTo, boundPoint, deriveConnectors, placeBoundEnds } from "../src/engine/connectors";
import { geometryOf } from "../src/engine/connectorPath";
import { drawnBox } from "../src/engine/drawnBox";
import { hits } from "../src/engine/hit";
import { patchesOf } from "../src/engine/patch";
import { place, placeOf } from "../src/engine/place";
import { canRotate, rotate, type RotateCommand } from "../src/engine/rotate";
import { connectionPoint } from "../src/engine/tools/dots";
import { rotateHandle, selectionFrame } from "../src/engine/tools/handles";
import { SelectTool } from "../src/engine/tools/select";
import { bounds, insideLoop, transform } from "../src/engine/transform";
import { normalAngle, turnedPlace } from "../src/engine/turn";
import type { BoardObject, ConnectorObject, ImageObject } from "../src/engine/types";
import { box, drag, fakeToolContext, measure, pointer, segment } from "./fakeToolContext";

const image = (id: string, x: number, y: number, w: number, h: number, more: Partial<ImageObject> = {}): ImageObject => ({ id, type: "image", x, y, w, h, picture: `sha256-${"a".repeat(64)}`, ...more });
const stroke: BoardObject = { id: "s", type: "stroke", points: [10, 10, 50, 20], color: "#000000", width: 2 };
const note: BoardObject = { id: "n", type: "note", x: 0, y: 200, w: 100, h: 100, text: "", color: "#ffec99" };
const near = (value: number) => expect.closeTo(value, 6);

function turned(objects: BoardObject[], ...commands: RotateCommand[]): BoardObject[] {
  const ids = new Set(objects.map((o) => o.id));
  return commands.reduce((now, command) => {
    const op = rotate(command, now, ids, measure);
    return op?.kind === "update" ? now.map((o) => op.items.find((i) => i.before === o)?.after ?? o) : now;
  }, objects);
}

/** The corner of `o` that is `(fx, fy)` of its box before it turns, on the board. */
function cornerOf(o: ImageObject, fx: number, fy: number) {
  return turnedPlace({ x: o.x + fx * o.w, y: o.y + fy * o.h }, { x: o.x + o.w / 2, y: o.y + o.h / 2 }, o.angle ?? 0);
}

function selecting(...objects: BoardObject[]) {
  const ctx = fakeToolContext(objects);
  for (const o of objects) ctx.selection.add(o.id);
  return { ctx, tool: new SelectTool(ctx, false), of: (id: string) => ctx.at(id) as ImageObject };
}

const handleOf = (objects: BoardObject[]) => rotateHandle(selectionFrame(objects, new Set(objects.map((o) => o.id)), measure, 1)!, 1);

describe("where a turned object is", () => {
  it("takes the box of swapped sides at a quarter turn, to the last digit", () => {
    expect(bounds(image("i", 0, 0, 200, 100, { angle: 90 }), measure)).toEqual({ x: 50, y: -50, w: 100, h: 200 });
    expect(bounds(image("i", 0, 0, 200, 100, { angle: 180 }), measure)).toEqual({ x: 0, y: 0, w: 200, h: 100 });
  });

  it("is hit on itself and not in the corners of the box around it", () => {
    const o = image("i", 0, 0, 100, 100, { angle: 45 });
    const around = bounds(o, measure);
    expect(around.w).toBeCloseTo(100 * Math.SQRT2);
    expect(hits(o, around.x + 5, around.y + 5, 20, measure)).toBe(false);
    expect(hits(o, 50, -15, 0, measure)).toBe(true);
  });

  it("is in a lasso only with the whole upright box", () => {
    const o = image("i", 0, 0, 100, 100, { angle: 45 });
    const loop = (r: number) => [50 - r, 50 - r, 50 + r, 50 - r, 50 + r, 50 + r, 50 - r, 50 + r];
    expect(insideLoop(o, loop(72), measure)).toBe(true);
    expect(insideLoop(o, loop(69), measure)).toBe(false);
  });

  it("is exported with all that shows of it", () => {
    const drawn = drawnBox([image("i", 0, 0, 200, 100, { angle: 90 })], measure, new Set())!;
    expect([drawn.x, drawn.y, drawn.w, drawn.h].map(Math.round)).toEqual([50, -50, 100, 200]);
  });

  it("is aligned by the upright box around it", () => {
    const objects = [image("i", 0, 0, 200, 100, { angle: 90 }), box("b", 500, 0)];
    const op = align("left", objects, new Set(["i", "b"]), measure, "b");
    expect(op).toMatchObject({ items: [{ after: { x: 450, y: 0, w: 200, h: 100, angle: 90 } }] });
  });

  it("moves without changing anything else", () => {
    expect(transform(image("i", 0.1, 0.2, 200, 100, { angle: 33.3 }), { sx: 1, sy: 1, tx: 10, ty: 0 })).toEqual(image("i", 10.1, 0.2, 200, 100, { angle: 33.3 }));
  });
});

describe("Rotate right and Rotate left", () => {
  it("turn a single image about its middle, and four turns are none", () => {
    const o = image("i", 10.3, 20.7, 200, 101);
    expect(turned([o], "right")).toEqual([{ ...o, angle: 90 }]);
    expect(turned([o], "left")).toEqual([{ ...o, angle: 270 }]);
    expect(turned([o], "right", "right", "right", "right")).toEqual([o]);
    expect(turned([o], "right", "left")).toEqual([o]);
  });

  it("turn several objects as a whole, with strokes and connectors by their points", () => {
    const line = segment("c", 0, 0, 100, 0);
    const [a, b, c] = turned([image("a", 0, 0, 100, 100), image("b", 200, 0, 100, 100), line], "right") as [ImageObject, ImageObject, ConnectorObject];
    expect(a).toMatchObject({ x: 100, y: -100, angle: 90 });
    expect(b).toMatchObject({ x: 100, y: 100, angle: 90 });
    expect(c).toMatchObject({ x1: 200, y1: -100, x2: 200, y2: 0 });
    expect(c).not.toHaveProperty("angle");
  });

  it("need something with an angle, and nothing locked or upright for good", () => {
    const can = (...objects: BoardObject[]) => canRotate(objects, new Set(objects.map((o) => o.id)));
    const i = image("i", 0, 0, 100, 100);
    expect(can(i)).toBe(true);
    expect(can(i, stroke, segment("c", 0, 0, 9, 9))).toBe(true);
    expect(can(stroke)).toBe(false);
    expect(can(i, box("b", 0, 0))).toBe(true);
    expect(can(box("b", 0, 0))).toBe(true);
    expect(can(i, note)).toBe(false);
    expect(can({ ...i, locked: true })).toBe(false);
    expect(can()).toBe(false);
  });

  it("turn an elbow that was shaped with its segments", () => {
    const elbow = { ...segment("c", 0, 0, 200, 100), route: "elbow", legs: [{ axis: "x", t: 0.25, d: 10 }, { axis: "y", t: 0.5, d: 5 }, { axis: "x", t: 0.75, d: 0 }] } as ConnectorObject;
    const objects = [image("a", 0, 0, 200, 100), elbow];
    const [, after] = turned(objects, "right") as [ImageObject, ConnectorObject];
    const middle = { x: 100, y: 50 };
    const points = geometryOf(elbow).path;
    const want = points.flatMap((_, i) => (i % 2 ? [] : Object.values(turnedPlace({ x: points[i]!, y: points[i + 1]! }, middle, 90))));
    expect(geometryOf(after).path).toEqual(want.map(near));
    expect(turned(objects, "right", "right", "right", "right")).toEqual(objects);
  });

  it("turn an elbow whose middle segment was moved", () => {
    const elbow = { ...segment("c", 0, 0, 200, 100), route: "elbow", bend: 30 } as ConnectorObject;
    const objects = [image("a", 0, 0, 200, 100), elbow];
    const points = geometryOf(elbow).path;
    const want = points.flatMap((_, i) => (i % 2 ? [] : Object.values(turnedPlace({ x: points[i]!, y: points[i + 1]! }, { x: 100, y: 50 }, 90))));
    expect(geometryOf(turned(objects, "right")[1] as ConnectorObject).path).toEqual(want.map(near));
  });

  it("let go of what is not selected", () => {
    const far = box("far", 500, 0);
    const line = { ...segment("c", 100, 50, 500, 50), start: { id: "i", fx: 1, fy: 0.5 }, end: { id: "far", fx: 0, fy: 0.5 } } as ConnectorObject;
    const op = rotate("right", [image("i", 0, 0, 100, 100), far, line], new Set(["i", "c"]), measure);
    const after = op?.kind === "update" && op.items.find((i) => i.after.id === "c")!.after;
    expect(after).toHaveProperty("start");
    expect(after).not.toHaveProperty("end");
  });
});

describe("the rotate handle", () => {
  it("turns an image to where the pointer is, as one change", () => {
    const { ctx, tool, of } = selecting(image("i", 0, 0, 200, 100));
    drag(tool, [handleOf(ctx.board.objects), { x: 150, y: 0 }, { x: 200, y: 50 }]);
    expect(of("i")).toEqual(image("i", 0, 0, 200, 100, { angle: 90 }));
    expect(ctx.ops).toHaveLength(1);
  });

  it("goes in steps of 15° of the angle itself with Shift", () => {
    const { ctx, tool, of } = selecting(image("i", 0, 0, 200, 100, { angle: 7 }));
    drag(tool, [handleOf(ctx.board.objects), { x: 118, y: -50 }], { shiftKey: true });
    expect(of("i").angle).toBe(15);
  });

  it("goes in steps of the turn for several", () => {
    const { ctx, tool, of } = selecting(image("a", 0, 0, 100, 100, { angle: 7 }), image("b", 200, 0, 100, 100));
    drag(tool, [handleOf(ctx.board.objects), { x: 400, y: 52 }], { shiftKey: true });
    expect([of("a").angle, of("b").angle]).toEqual([97, 90]);
  });

  it("changes nothing for a click, and nothing after Escape", () => {
    const { ctx, tool } = selecting(image("i", 0, 0, 200, 100));
    const before = ctx.board.objects;
    const at = handleOf(before);
    drag(tool, [at, { x: at.x + 1, y: at.y }]);
    tool.down(at, pointer());
    tool.move([{ x: 200, y: 50 }], pointer());
    expect(ctx.at("i")).toHaveProperty("angle");
    tool.cancel();
    expect(ctx.board.objects).toEqual(before);
    expect(ctx.ops).toHaveLength(0);
  });

  it("is not there for a note among images", () => {
    const { ctx, tool, of } = selecting(image("i", 0, 0, 200, 100), note);
    drag(tool, [handleOf(ctx.board.objects), { x: 200, y: 50 }]);
    expect(of("i")).not.toHaveProperty("angle");
  });
});

describe("resizing at an angle", () => {
  it("goes along its own sides and leaves the opposite corner", () => {
    const o = image("i", 0, 0, 200, 100, { angle: 30 });
    const { ctx, tool, of } = selecting(o);
    const [corner, middle] = [cornerOf(o, 1, 1), { x: 0, y: 0 }];
    const by = turnedPlace({ x: 50, y: 0 }, middle, 30);
    const frame = selectionFrame(ctx.board.objects, ctx.selection, measure, 1)!;
    const handle = turnedPlace({ x: frame.x + frame.w, y: frame.y + frame.h }, { x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 }, 30);
    expect(Math.hypot(handle.x - corner.x, handle.y - corner.y)).toBeLessThan(10);
    drag(tool, [handle, { x: handle.x + by.x, y: handle.y + by.y }]);
    expect(of("i")).toMatchObject({ w: near(250), h: near(100), angle: 30 });
    expect(cornerOf(of("i"), 0, 0)).toEqual({ x: near(cornerOf(o, 0, 0).x), y: near(cornerOf(o, 0, 0).y) });
  });

  it("is that of an upright box on its side", () => {
    const { ctx, tool, of } = selecting(image("i", 0, 0, 200, 100, { angle: 90 }));
    const frame = selectionFrame(ctx.board.objects, ctx.selection, measure, 1)!;
    const handle = { x: frame.x + frame.w, y: frame.y + frame.h };
    drag(tool, [handle, { x: handle.x, y: handle.y + 50 }]);
    expect(bounds(of("i"), measure)).toEqual({ x: near(50), y: near(-50), w: near(100), h: near(250) });
    expect(of("i")).toMatchObject({ w: near(250), h: near(100), angle: 90 });
  });

  it("keeps the proportions of several with one at an angle", () => {
    const { ctx, tool, of } = selecting(image("i", 0, 0, 200, 100, { angle: 30 }), segment("c", 300, 0, 400, 100));
    const frame = selectionFrame(ctx.board.objects, ctx.selection, measure, 1)!;
    const handle = { x: frame.x + frame.w, y: frame.y + frame.h };
    drag(tool, [handle, { x: handle.x + 100, y: handle.y }]);
    expect(of("i").w).toBeGreaterThan(210);
    expect(of("i").w / of("i").h).toBeCloseTo(2);
    expect(of("i").angle).toBe(30);
  });

  it("keeps the picture of a cropped image where it is on the board", () => {
    const o = image("i", 0, 0, 200, 100, { angle: 30, fit: "crop", crop: { x: 0, y: 0, w: 200, h: 100 } });
    const op = place([o], new Set(["i"]), "w", 100, measure);
    const after = (op?.kind === "update" && op.items[0]!.after) as ImageObject;
    expect(after).toMatchObject({ w: near(100), crop: { x: near(0), y: near(0), w: near(200), h: near(100) } });
    expect(cornerOf(after, 0, 0)).toEqual({ x: near(cornerOf(o, 0, 0).x), y: near(cornerOf(o, 0, 0).y) });
  });
});

describe("what sticks to a turned image", () => {
  const o = image("i", 0, 0, 200, 100, { angle: 90 });

  it("keeps its place on it, there and back", () => {
    expect(boundPoint(o, { id: "i", fx: 1, fy: 0.5 }, measure)).toEqual({ x: 100, y: 150 });
    expect(bindTo(o, 100, 150, measure)).toEqual({ id: "i", fx: 1, fy: 0.5 });
  });

  it("finds its connection points turned", () => {
    expect(connectionPoint(o, "right", measure)).toEqual({ x: near(100), y: near(150) });
  });

  it.each([
    [0, [1, 0]],
    [44, [1, 0]],
    [45, [1, 0]],
    [60, [0, 1]],
    [90, [0, 1]],
    [180, [-1, 0]],
    [300, [0, -1]],
    [315, [1, 0]],
  ])("leaves the right side by an elbow at %s° towards %j", (angle, [dx, dy]) => {
    const line = { ...segment("c", 0, 0, 1000, 1000), route: "elbow", start: { id: "i", fx: 1, fy: 0.5 } } as ConnectorObject;
    const objects = [image("i", 0, 0, 200, 100, angle ? { angle } : {}), line];
    placeBoundEnds(objects, measure);
    deriveConnectors(objects, measure);
    const [x1, y1, x2, y2] = geometryOf(objects[1] as ConnectorObject).path;
    expect([Math.sign(Math.round(x2! - x1!)), Math.sign(Math.round(y2! - y1!))]).toEqual([dx, dy]);
  });
});

describe("the angle in the inspector", () => {
  const o = image("i", 0, 0, 200, 100, { angle: 30 });
  const type = (field: "angle" | "w", value: number, of = o) => {
    const op = place([of], new Set(["i"]), field, value, measure);
    return op?.kind === "update" ? (op.items[0]!.after as ImageObject) : null;
  };

  it("shows for a single image alone, with its own sides", () => {
    expect(placeOf([o], new Set(["i"]), measure)).toMatchObject({ angle: 30, w: 200, h: 100 });
    expect(placeOf([{ ...o, angle: 90 }], new Set(["i"]), measure)).toMatchObject({ angle: 90, x: 50, w: 100, h: 200 });
    expect(placeOf([note], new Set(["n"]), measure)!.angle).toBeNull();
    expect(placeOf([o, stroke], new Set(["i", "s"]), measure)!.angle).toBeNull();
  });

  it("takes a value, without whole turns", () => {
    expect(type("angle", 450)).toEqual({ ...o, angle: 90 });
    expect(type("angle", -90)).toEqual({ ...o, angle: 270 });
    expect(type("angle", 360)).toEqual(image("i", 0, 0, 200, 100));
    expect(type("angle", 30)).toBeNull();
    expect(type("angle", 390)).toBeNull();
  });

  it("does not leave the noise of a sum", () => {
    expect(normalAngle(0.1 + 0.2)).toBe(0.3);
    expect(Object.is(normalAngle(-360), 0)).toBe(true);
  });
});

describe("a turned image in a room", () => {
  it("sends its angle with its box, so that a turn and a resize do not mix", () => {
    const before = image("i", 0, 0, 200, 100, { angle: 30 });
    const patches = patchesOf({ kind: "update", items: [{ before, after: { ...before, w: 300 } }] }, [before]);
    expect(patches).toEqual([{ set: "i", props: { x: 0, y: 0, w: 300, h: 100, angle: 30 } }]);
    const back = patchesOf({ kind: "update", items: [{ before, after: image("i", 0, 0, 200, 100) }] }, [before]);
    expect(back).toEqual([{ set: "i", props: { x: 0, y: 0, w: 200, h: 100, angle: null } }]);
  });
});
