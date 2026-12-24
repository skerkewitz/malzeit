import { describe, expect, it } from "vitest";
import { applyOp, type Op } from "../src/engine/board";
import { copiesAt } from "../src/engine/clipboard";
import { adopted, frameAt, heldAfter, joins, nextFrameName } from "../src/engine/frames";
import { withContents } from "../src/engine/frameTree";
import { inOrder } from "../src/engine/order";
import type { BoardObject, FrameObject } from "../src/engine/types";
import { box, measure } from "./fakeToolContext";

const frame = (id: string, x: number, y: number, w = 200, h = 200, name = id): FrameObject => ({ id, type: "frame", x, y, w, h, name });
const inside = (o: BoardObject, id: string): BoardObject => ({ ...o, frame: id });

/** Which frame each object is in after `op` and what follows from it: "a:f b:-". */
function after(objects: BoardObject[], op: Op): string {
  const out = structuredClone(objects);
  applyOp(out, op);
  for (const { after } of joins(out, op, measure)) out[out.findIndex((o) => o.id === after.id)] = after;
  return out.filter((o) => o.type !== "frame").map((o) => `${o.id}:${o.frame ?? "-"}`).join(" ");
}

/** The op that gives the object `id` the values of `patch`. */
function set(objects: BoardObject[], ...patches: (Partial<FrameObject> & { id: string })[]): Op {
  return {
    kind: "update",
    items: patches.map((patch) => {
      const before = objects.find((o) => o.id === patch.id)!;
      return { before, after: { ...before, ...patch } as BoardObject };
    }),
  };
}

describe("frames", () => {
  it("numbers new names after the highest one taken", () => {
    expect(nextFrameName([])).toBe("Frame 1");
    expect(nextFrameName([frame("f", 0, 0, 1, 1, "Frame 3"), frame("g", 0, 0, 1, 1, "Login")])).toBe("Frame 4");
  });

  it("lie below everything else, whenever they were added", () => {
    const objects = [box("a", 0, 0), frame("f", 0, 0), box("b", 0, 0), frame("g", 0, 0)];
    expect(inOrder(objects).map((o) => o.id)).toEqual(["f", "g", "a", "b"]);
    expect(frameAt(objects, 10, 10)?.id).toBe("g");
    expect(frameAt(objects, 300, 10)).toBeNull();
  });

  it("take in what lies in a new one, but not what is in another frame", () => {
    const objects = [frame("g", 0, 0), inside(box("a", 10, 10), "g"), box("b", 60, 10), inside(box("c", 110, 10), "gone"), box("far", 900, 0)];
    expect(adopted(frame("f", 0, 0), objects, measure).map((c) => [c.after.id, c.after.frame])).toEqual([["b", "f"], ["c", "f"]]);
  });

  it("hold what is moved into them until it is moved out", () => {
    const objects = [frame("f", 0, 0), box("a", 500, 0), inside(box("b", 20, 20), "f")];
    expect(after(objects, set(objects, { id: "a", x: 50 }))).toBe("a:f b:f");
    expect(after(objects, set(objects, { id: "b", x: 500 }))).toBe("a:- b:-");
  });

  it("leave what only changes its look where it belongs", () => {
    // b was dropped into f while someone else moved f away: it lies outside and belongs to f.
    const objects = [frame("f", 0, 0), inside(box("b", 500, 20), "f")];
    expect(after(objects, set(objects, { id: "b", locked: true } as never))).toBe("b:f");
  });

  it("take nothing in when moved, and keep what moves along", () => {
    const objects = [frame("f", 0, 0), box("a", 500, 0), inside(box("b", 180, 20), "f")];
    expect(after(objects, set(objects, { id: "f", x: 400 }, { id: "b", x: 580 }))).toBe("a:- b:f");
  });

  it("take in and let go when resized", () => {
    const objects = [frame("f", 0, 0), box("a", 300, 0), inside(box("b", 20, 20), "f")];
    expect(after(objects, set(objects, { id: "f", w: 500 }))).toBe("a:f b:f");
    expect(after(objects, set(objects, { id: "f", w: 10 }))).toBe("a:- b:-");
  });

  it("say what they will hold before that is so", () => {
    const objects = [frame("f", 0, 0), box("a", 300, 0), inside(box("b", 20, 20), "f")];
    const held = (w: number) => {
      const op = set(objects, { id: "f", w });
      const now = structuredClone(objects);
      applyOp(now, op);
      return heldAfter(now, new Set(["f"]), op, measure).map((o) => o.id);
    };
    expect(held(210)).toEqual(["b"]);
    expect(held(500)).toEqual(["a", "b"]);
    expect(held(10)).toEqual([]);
  });

  it("copy with what they hold, which then belongs to the copy", () => {
    const objects = [frame("f", 0, 0), inside(box("a", 10, 10), "f"), box("b", 0, 0)];
    expect([...withContents(objects, ["f"])]).toEqual(["f", "a"]);
    const copies = copiesAt(objects.slice(0, 2), 0, 0, measure);
    const f = copies.find((o) => o.type === "frame")!;
    expect(f.id).not.toBe("f");
    expect(copies.find((o) => o.type !== "frame")!.frame).toBe(f.id);
  });
});
