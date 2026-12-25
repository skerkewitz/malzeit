// The position and size of a selection as numbers, and what a typed value changes (inspector spec, "Position
// and size" and the requirements after it).
import { describe, expect, it } from "vitest";
import { applyOp } from "../src/engine/board";
import { followUps } from "../src/engine/connectors";
import { place, placeOf, type PlaceField } from "../src/engine/place";
import { SelectTool } from "../src/engine/tools/select";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { box, drag, fakeToolContext, measure, segment } from "./fakeToolContext";

const frame = (id: string, x: number, y: number, w: number, h: number, more: Partial<BoardObject> = {}) => ({ id, type: "frame", x, y, w, h, name: `Frame ${id}`, ...more }) as BoardObject;
const inside = (o: BoardObject, id: string) => ({ ...o, frame: id }) as BoardObject;
const kept = (o: BoardObject) => ({ ...o, keepRatio: true }) as BoardObject;
const text: BoardObject = { id: "t", type: "text", x: 10, y: 20, text: "hello there", size: 20, color: "#000" };
const stuck = { ...(segment("l", 300, 50, 100, 50) as ConnectorObject), end: { id: "a", fx: 1, fy: 0.5 } } as BoardObject;

const at = (objects: BoardObject[], ...ids: string[]) => placeOf(objects, new Set(ids), measure);

/** The objects after `value` was typed into `field` for `ids`; null when that changes nothing. */
function typed(objects: BoardObject[], ids: string[], field: PlaceField, value: number): BoardObject[] | null {
  const op = place(objects, new Set(ids), field, value, measure);
  if (!op) return null;
  const out = [...objects];
  applyOp(out, op);
  return out;
}

describe("placeOf", () => {
  it("gives the box around the selection, from the board's origin", () => {
    expect(at([box("a", -30, 20, 200, 100)], "a")).toEqual({ x: -30, y: 20, w: 200, h: 100, angle: null, frame: null, fixed: null });
    expect(at([box("a", 0, 0), box("b", 200, 50)], "a", "b")).toMatchObject({ x: 0, y: 0, w: 300, h: 150 });
    expect(at([], "a")).toBeNull();
  });

  it("counts from the innermost frame that all selected objects are in", () => {
    const objects = [frame("f", 100, 200, 500, 500), frame("g", 150, 250, 200, 200, { frame: "f" }), inside(box("a", 160, 270), "g"), inside(box("b", 400, 300), "f"), box("c", 900, 0)];
    expect(at(objects, "a")).toMatchObject({ x: 10, y: 20, frame: { name: "Frame g" } });
    expect(at(objects, "g")).toMatchObject({ x: 50, y: 50, frame: { name: "Frame f" } });
    expect(at(objects, "a", "b")).toMatchObject({ x: 60, y: 70, frame: { name: "Frame f" } });
    expect(at(objects, "a", "c")).toMatchObject({ x: 160, y: 0, frame: null });
    // A frame selected with what it holds counts as it does alone.
    expect(at(objects, "f", "a")).toMatchObject({ x: 100, y: 200, frame: null });
    expect(at(objects, "g", "a")).toMatchObject({ x: 50, y: 50, frame: { name: "Frame f" } });
  });

  it("says what cannot be changed, and gives no length to a flat line", () => {
    expect(at([{ ...box("a", 0, 0), locked: true } as BoardObject], "a")!.fixed).toBe("locked");
    expect(at([box("a", 0, 0), stuck], "l")!.fixed).toBe("stuck");
    expect(at([box("a", 0, 0), stuck], "l", "a")!.fixed).toBeNull();
    expect(at([segment("s", 0, 5, 100, 5)], "s")).toMatchObject({ w: 100, h: 0, fixed: null });
  });
});

describe("place", () => {
  it("scales from the top left corner, and only the side that was typed", () => {
    expect(typed([box("a", 10, 20, 200, 100)], ["a"], "w", 320)![0]).toMatchObject({ x: 10, y: 20, w: 320, h: 100 });
    expect(typed([box("a", 10, 20, 200, 100)], ["a"], "h", 50)![0]).toMatchObject({ x: 10, y: 20, w: 200, h: 50 });
  });

  it("keeps the proportions both ways, and both sides at the smallest size", () => {
    const o = kept(box("a", 0, 0, 200, 100));
    expect(typed([o], ["a"], "w", 300)![0]).toMatchObject({ w: 300, h: 150 });
    expect(typed([o], ["a"], "h", 50)![0]).toMatchObject({ w: 100, h: 50 });
    expect(typed([o], ["a"], "w", 1)![0]).toMatchObject({ w: 2, h: 1 });
    // One that is flatter than that already does not grow when it is made narrower.
    expect(typed([kept(box("a", 0, 0, 200, 0.5))], ["a"], "w", 150)).toBeNull();
  });

  it("scales several objects to a typed size of 1, and none of them turns over or is lost", () => {
    const [a, b] = typed([box("a", 0, 0, 100, 50), box("b", 900, 0, 100, 50)], ["a", "b"], "w", 1)! as ShapeObject[];
    expect(a).toMatchObject({ x: 0, h: 50 });
    expect(a.w).toBeCloseTo(0.1, 9);
    expect(b.x).toBeCloseTo(0.9, 9);
    expect(b.w).toBeCloseTo(0.1, 9);
  });

  it("raises what is too small, and takes no value that is shown or no number", () => {
    expect(typed([box("a", 0, 0)], ["a"], "w", 0.2)![0]).toMatchObject({ x: 0, w: 1, h: 100 });
    expect(typed([box("a", 0, 0)], ["a"], "w", -5)![0]).toMatchObject({ x: 0, w: 1, h: 100 });
    expect(typed([box("a", 0, 0, 100.04, 50)], ["a"], "w", 100)).toBeNull();
    expect(typed([box("a", 33.333, 0)], ["a"], "x", 33.3)).toBeNull();
    expect(typed([box("a", 0, 0)], ["a"], "x", Infinity)).toBeNull();
  });

  it("changes nothing that is locked, a stuck connector or a side without a length", () => {
    expect(typed([{ ...box("a", 0, 0), locked: true } as BoardObject], ["a"], "x", 5)).toBeNull();
    expect(typed([box("a", 0, 0), stuck], ["l"], "x", 5)).toBeNull();
    expect(typed([segment("s", 0, 5, 100, 5)], ["s"], "h", 40)).toBeNull();
    expect(typed([segment("s", 0, 5, 100, 5)], ["s"], "w", 40)![0]).toMatchObject({ x1: 0, x2: 40, y2: 5 });
  });

  it("moves within the frame, and a frame with all it holds", () => {
    const objects = [frame("f", 100, 200, 500, 500), inside(box("a", 140, 260), "f")];
    expect(typed(objects, ["a"], "x", 70)![1]).toMatchObject({ x: 170, y: 260 });
    const moved = typed(objects, ["f"], "x", 0)!;
    expect(moved.map((o) => (o as ShapeObject).x)).toEqual([0, 40]);
    expect(at(moved, "a")).toMatchObject({ x: 40, y: 60 });
  });

  it("wraps a single text at a typed width, and scales it to a typed height", () => {
    const h = at([text], "t")!.h;
    expect(typed([text], ["t"], "w", 60)![0]).toMatchObject({ x: 10, w: 60, size: 20 });
    expect(typed([text], ["t"], "w", 1)![0]).toMatchObject({ w: 20 });
    expect(typed([text], ["t"], "h", 2 * h)![0]).toMatchObject({ x: 10, y: 20, size: 40 });
  });

  it("does what a drag of the same length does", () => {
    const objects = [box("a", 0, 0), kept(box("b", 200, 50, 60, 60)), { ...stuck, start: { id: "b", fx: 0, fy: 0.5 }, x1: 200, y1: 80 } as BoardObject, box("c", 600, 0)];
    const ids = ["a", "b"];
    const ctx = fakeToolContext(objects.map((o) => ({ ...o })));
    for (const id of ids) ctx.selection.add(id);
    // The handle is 4 pixels outside the corner at (260, 110).
    drag(new SelectTool(ctx, false), [{ x: 264, y: 114 }, { x: 394, y: 114 }]);
    const out = typed(objects, ids, "w", 390)!;
    for (const { after } of followUps(out, new Set(ids), measure)) out[out.findIndex((o) => o.id === after.id)] = after;
    out.forEach((o, i) => {
      for (const [key, value] of Object.entries(o)) {
        const dragged = (ctx.board.objects[i] as unknown as Record<string, unknown>)[key];
        if (typeof value === "number") expect(dragged, `${o.id}.${key}`).toBeCloseTo(value, 6);
        else expect(dragged, `${o.id}.${key}`).toEqual(value);
      }
    });
    expect((out[0] as ShapeObject).w).toBe(150);
  });
});
