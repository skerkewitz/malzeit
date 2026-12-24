import { describe, expect, it } from "vitest";
import { applyOp } from "../src/engine/board";
import { arrange, framesLeftOut, type ArrangeCommand } from "../src/engine/arrange";
import { copiesAt } from "../src/engine/clipboard";
import { Groups, MAX_GROUPS } from "../src/engine/groups";
import { inOrder } from "../src/engine/order";
import type { BoardObject } from "../src/engine/types";
import { box, measure } from "./fakeToolContext";

const member = (id: string, ...groups: string[]): BoardObject => ({ ...box(id, 0, 0), ...(groups.length && { groups }) });
const set = (s: string) => new Set(s);
const text = (ids: Iterable<string> | null) => (ids ? [...ids].sort().join("") : null);

/** `objects` after the command on the objects `ids`, in drawing order. */
function after(objects: BoardObject[], command: ArrangeCommand, ids: string): BoardObject[] {
  const out = [...objects];
  const op = arrange(command, objects, set(ids), measure);
  if (op) applyOp(out, op);
  return inOrder(out);
}

describe("Groups", () => {
  // a and b in x, which is with c in y; d alone.
  const nested = [member("a", "x", "y"), member("b", "x", "y"), member("c", "y"), member("d")];

  it("picks the outermost group, and further in from inside a group", () => {
    const groups = new Groups(nested);
    expect(text(groups.unit("a"))).toBe("abc");
    expect(text(groups.unit("d"))).toBe("d");
    expect(text(groups.unit("a", groups.unit("a")))).toBe("ab");
    expect(text(groups.unit("a", set("ab")))).toBe("a");
    expect(text(groups.unit("d", set("ab")))).toBe("d");
  });

  it("finds the group a selection is in", () => {
    const groups = new Groups(nested);
    expect(text(groups.context(set("a")))).toBe("ab");
    expect(text(groups.context(set("ab")))).toBe("abc");
    expect(text(groups.context(set("ac")))).toBe("abc");
    expect(groups.context(set("abc"))).toBeNull();
    expect(groups.context(set("ad"))).toBeNull();
    expect(groups.context(set(""))).toBeNull();
  });

  it("ignores a group with one object, and one no larger than the group in it", () => {
    const groups = new Groups([member("a", "x", "y"), member("b", "x", "y"), member("c", "z")]);
    expect(text(groups.unit("c"))).toBe("c");
    expect(groups.context(set("c"))).toBeNull();
    expect(text(groups.unit("a", groups.unit("a")))).toBe("a");
  });

  it("takes groups that share only some members as one", () => {
    const groups = new Groups([member("a", "g", "x"), member("b", "g"), member("c", "x"), member("d")]);
    for (const id of "abc") expect(text(groups.unit(id))).toBe("abc");
    expect(text(groups.context(set("a")))).toBe("ab");
  });

  it("locks the whole outermost group with one member", () => {
    const groups = new Groups([{ ...member("a", "x", "y"), locked: true }, member("b", "x", "y"), member("c", "y"), member("d")]);
    expect([..."abcd"].map((id) => groups.locked(id))).toEqual([true, true, true, false]);
    expect(text(groups.free("abcd"))).toBe("d");
  });
});

describe("group and ungroup", () => {
  const plain = [member("a"), member("b"), member("c"), member("d")];

  it("group, nest and take apart again", () => {
    const one = after(plain, "group", "ab");
    expect(text(new Groups(one).unit("a"))).toBe("ab");
    const two = after(one, "group", "abc");
    expect(two[0].groups).toHaveLength(2);
    expect(text(new Groups(two).unit("a"))).toBe("abc");
    const apart = after(two, "ungroup", "abc");
    expect(text(new Groups(apart).unit("a"))).toBe("ab");
    expect(text(new Groups(apart).unit("c"))).toBe("c");
    expect(after(apart, "ungroup", "ab")).toEqual(plain);
  });

  it("group inside a group, leaving the outer one", () => {
    const outer = after(plain, "group", "abc");
    const inner = after(outer, "group", "ab");
    const groups = new Groups(inner);
    expect(text(groups.unit("a"))).toBe("abc");
    expect(text(groups.unit("a", groups.unit("a")))).toBe("ab");
    expect(inner[2]).toEqual(outer[2]);
    expect(after(inner, "ungroup", "ab")).toEqual(outer);
  });

  it("take whole groups where the selection holds a part of one and something else", () => {
    const one = after(plain, "group", "ab");
    expect(text(new Groups(after(one, "group", "ac")).unit("b"))).toBe("abc");
  });

  it("do nothing for one object, one group, or nothing to take apart", () => {
    const one = after(plain, "group", "ab");
    expect(arrange("group", plain, set("a"), measure)).toBeNull();
    expect(arrange("group", one, set("ab"), measure)).toBeNull();
    expect(arrange("ungroup", plain, set("ab"), measure)).toBeNull();
  });
});

describe("framesLeftOut", () => {
  const frame = (id: string, more: object = {}): BoardObject => ({ id, type: "frame", x: 0, y: 0, w: 400, h: 300, name: id, ...more });
  const objects = [frame("f"), frame("g"), member("a"), member("b"), member("c", "x"), member("d", "x")];
  const said = (ids: string, all = objects) => framesLeftOut(all, set(ids), arrange("group", all, set(ids), measure) !== null);

  it("says how many frames a group was made without", () => {
    expect(said("fab")).toBe("Frames cannot be grouped, so the frame was left out.");
    expect(said("fgab")).toBe("Frames cannot be grouped, so the frames were left out.");
  });

  it("says why nothing was grouped: fewer than two others, a group counting as one", () => {
    for (const ids of ["f", "fg", "fa", "fcd"]) expect(said(ids)).toBe("Frames cannot be grouped, so nothing was grouped.");
  });

  it("says nothing without a frame, for a locked one, and when something else is in the way", () => {
    expect(said("ab")).toBeNull();
    expect(said("a")).toBeNull();
    expect(said("f", [frame("f", { locked: true })])).toBeNull();
    const deep = Array.from({ length: MAX_GROUPS }, (_, i) => `x${i}`);
    expect(said("fab", [frame("f"), member("a", ...deep), member("b")])).toBeNull();
  });
});

describe("lock", () => {
  it("lock and unlock the whole group, and keep other commands off", () => {
    const one = after([member("a"), member("b"), member("c")], "group", "ab");
    const locked = after(one, "lock", "a");
    expect(locked.map((o) => o.locked)).toEqual([true, true, undefined]);
    for (const command of ["front", "ungroup", "group", "lock"] as const) expect(arrange(command, locked, set("ab"), measure)).toBeNull();
    expect(after(locked, "unlock", "b")).toEqual(one);
  });
});

describe("the drawing order", () => {
  // a, b and c overlap; f is far from them.
  const objects = [box("a", 0, 0), box("f", 900, 900), box("b", 50, 50), box("c", 90, 90)];
  const order = (command: ArrangeCommand, ids: string, on = objects) => after(on, command, ids).map((o) => o.id).join("");

  it("goes to the front and back, keeping the order of several objects", () => {
    expect(order("front", "a")).toBe("fbca");
    expect(order("back", "c")).toBe("cafb");
    expect(order("front", "ab")).toBe("fcab");
    expect(order("front", "ac")).toBe("fbac");
    expect(order("back", "bc")).toBe("bcaf");
  });

  it("steps past the next object that overlaps, over those that do not", () => {
    expect(order("forward", "a")).toBe("fbac");
    expect(order("backward", "b")).toBe("bafc");
    expect(order("forward", "ab")).toBe("fcab");
    expect(order("backward", "bc")).toBe("bcaf");
  });

  it("steps again from where the last step led", () => {
    const once = after(objects, "forward", "a");
    expect(order("forward", "a", once)).toBe("fbca");
    expect(order("backward", "a", once)).toBe("fabc");
  });

  it("does nothing where nothing would change", () => {
    for (const [command, ids] of [["front", "c"], ["back", "a"], ["forward", "f"], ["backward", "f"], ["forward", "c"], ["front", "bc"], ["front", "afbc"]] as const)
      expect(arrange(command, objects, set(ids), measure), `${command} ${ids}`).toBeNull();
  });
});

describe("copies", () => {
  it("are in groups of their own, for the groups copied whole, unlocked and without a place", () => {
    const objects: BoardObject[] = [
      { ...member("a", "x", "y"), locked: true, order: "a1" },
      { ...member("b", "x", "y"), locked: true },
      member("c", "y"),
    ];
    const copies = copiesAt(new Groups(objects).forCopy(objects.slice(0, 2)), 0, 0, measure);
    expect(copies[0].groups).toHaveLength(1);
    expect(copies[0].groups).toEqual(copies[1].groups);
    expect(copies[0].groups).not.toEqual(["x"]);
    expect(copies.some((o) => "locked" in o || "order" in o)).toBe(false);
  });
});
