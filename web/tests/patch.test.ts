import { describe, expect, it } from "vitest";
import type { Op } from "../src/engine/board";
import { applyPatches, diff, IndexedObjects, patchesOf, type Patch } from "../src/engine/patch";
import type { BoardEntry, BoardObject, ConnectorObject } from "../src/engine/types";

const w = (o: BoardObject, props: Record<string, unknown>) => ({ ...o, ...props }) as BoardObject;

const note = (id: string, x = 0): BoardObject => ({ id, type: "note", x, y: 0, w: 100, h: 100, text: "", color: "#ffe066" });
const arrow = (id: string): ConnectorObject => ({ id, type: "connector", endHead: "arrow", x1: 0, y1: 0, x2: 10, y2: 0, color: "#1e1e1e", width: 3 });
const ids = (objects: BoardObject[]) => objects.map((o) => o.id);

describe("diff", () => {
  it("names the changed properties, and null for one that is gone", () => {
    const bound = { ...arrow("a"), end: { id: "n", fx: 0, fy: 0.5 } };
    expect(diff(bound, { ...arrow("a"), x2: 20 })).toEqual({ x2: 20, end: null });
    expect(diff(note("n"), note("n"))).toEqual({});
  });
});

describe("patchesOf", () => {
  it("makes a move and a recolour sets of different properties", () => {
    const base = [note("n")];
    const move: Op = { kind: "update", items: [{ before: base[0], after: w(base[0], { x: 30, y: 40 }) }] };
    const recolour: Op = { kind: "update", items: [{ before: base[0], after: w(base[0], { color: "#a5d8ff" }) }] };
    expect(patchesOf(move, base)).toEqual([{ set: "n", props: { x: 30, y: 40, w: 100, h: 100 } }]);
    expect(patchesOf(recolour, base)).toEqual([{ set: "n", props: { color: "#a5d8ff" } }]);
  });

  it("turns a batch with a connector follow-up into one list in order", () => {
    const base: BoardObject[] = [note("n"), { ...arrow("a"), end: { id: "n", fx: 0, fy: 0.5 } }];
    const op: Op = {
      kind: "batch",
      ops: [
        { kind: "update", items: [{ before: base[0], after: w(base[0], { x: 50 }) }] },
        { kind: "update", items: [{ before: base[1], after: { ...base[1], x2: 50 } as BoardObject }] },
      ],
    };
    expect(patchesOf(op, base)).toEqual([
      { set: "n", props: { x: 50, y: 0, w: 100, h: 100 } },
      { set: "a", props: { x1: 0, y1: 0, x2: 50, y2: 0, end: { id: "n", fx: 0, fy: 0.5 } } },
    ]);
  });

  it("adds on top without an index, and in the middle with one", () => {
    const base = [note("a"), note("b")];
    expect(patchesOf({ kind: "add", items: [{ object: note("c"), index: 2 }] }, base)).toEqual([{ add: note("c") }]);
    expect(patchesOf({ kind: "add", items: [{ object: note("c"), index: 1 }] }, base)).toEqual([{ add: note("c"), index: 1 }]);
  });

  it("leaves out updates of objects that are gone and updates that change nothing", () => {
    const n = note("n");
    expect(patchesOf({ kind: "update", items: [{ before: n, after: w(n, { x: 5 }) }] }, [])).toEqual([]);
    expect(patchesOf({ kind: "update", items: [{ before: n, after: n }] }, [n])).toEqual([]);
    expect(patchesOf({ kind: "remove", items: [{ object: n, index: 0 }] }, [])).toEqual([]);
  });

  it("gives a move that changes only y the whole place, so two moves never mix", () => {
    const base = [note("n", 10)];
    const down: Op = { kind: "update", items: [{ before: base[0], after: w(base[0], { y: 300 }) }] };
    expect(patchesOf(down, base)).toEqual([{ set: "n", props: { x: 10, y: 300, w: 100, h: 100 } }]);
  });

  it("drops a line end's binding with the rest of its geometry", () => {
    const bound = { ...arrow("a"), end: { id: "n", fx: 0, fy: 0.5 } };
    const loose = { ...arrow("a"), x2: 30 };
    expect(patchesOf({ kind: "update", items: [{ before: bound, after: loose }] }, [bound])).toEqual([
      { set: "a", props: { x1: 0, y1: 0, x2: 30, y2: 0, end: null } },
    ]);
  });
});

describe("applyPatches", () => {
  it("applies each kind and gives the patches that take them back", () => {
    const objects = [note("a", 0), note("b"), note("c")];
    const start = [...objects];
    const { applied, inverse } = applyPatches(objects, [{ set: "a", props: { x: 9 } }, { remove: "b" }, { add: note("d"), index: 0 }]);
    expect(applied).toHaveLength(3);
    expect(ids(objects)).toEqual(["d", "a", "c"]);
    expect(objects[1]).toMatchObject({ x: 9 });
    expect(inverse).toEqual([{ remove: "d" }, { add: start[1], index: 1 }, { set: "a", props: { x: 0 } }]);
    applyPatches(objects, inverse);
    expect(objects).toEqual(start);
  });

  it("removes a property set to null and puts it back on the way back", () => {
    const bound = { ...arrow("a"), end: { id: "n", fx: 0, fy: 0.5 } };
    const objects: BoardObject[] = [bound];
    const { inverse } = applyPatches(objects, [{ set: "a", props: { end: null } }]);
    expect("end" in objects[0]).toBe(false);
    applyPatches(objects, inverse);
    expect(objects[0]).toEqual(bound);
  });

  it("leaves out what does not apply", () => {
    const objects = [note("a")];
    const { applied } = applyPatches(objects, [{ set: "x", props: { x: 1 } }, { remove: "x" }, { add: note("a") }, { set: "a", props: { id: "b", type: "rect" } }]);
    expect(applied).toHaveLength(1);
    expect(objects[0]).toMatchObject({ id: "a", type: "note" });
  });
});

/** The rules of applying patches as plainly as they read: a search of the board for each
 * patch. The server's tests check its Board against the same rules. */
function applyBySearch(objects: BoardEntry[], patches: readonly Patch[]): void {
  for (const p of patches) {
    if ("add" in p) {
      if (objects.some((o) => o.id === p.add.id)) continue;
      if (p.index === undefined || p.index >= objects.length) objects.push(p.add);
      else objects.splice(p.index, 0, p.add);
    } else {
      const at = objects.findIndex((o) => o.id === ("remove" in p ? p.remove : p.set));
      if (at < 0) continue;
      if ("remove" in p) objects.splice(at, 1);
      else objects[at] = { ...objects[at], ...p.props } as BoardObject;
    }
  }
}

describe("IndexedObjects", () => {
  it("applies random patches as a search of the board does, and takes them back", () => {
    // A small random generator, so that a failure comes back the same.
    let seed = 36;
    const random = (n: number) => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed % n);
    const board = new IndexedObjects(Array.from({ length: 300 }, (_, i) => note(`o${i}`)));
    const expected = board.list();
    for (let change = 0; change < 60; change++) {
      const before = board.list();
      const patches: Patch[] = [];
      const inverse: Patch[] = [];
      for (let n = random(40) + 1; n > 0; n--) {
        const id = `o${random(400)}`;
        const kind = random(10);
        const patch: Patch =
          kind < 3 ? { remove: id } : kind < 6 ? (random(10) < 7 ? { add: note(id, random(9)), index: random(400) } : { add: note(id, random(9)) }) : { set: id, props: { x: random(9) } };
        patches.push(patch);
        const back = board.apply(patch);
        if (back) inverse.unshift(back);
      }
      applyBySearch(expected, patches);
      expect(board.list()).toEqual(expected);
      const undone = board.list();
      applyPatches(undone, inverse);
      expect(undone).toEqual(before);
    }
  });

  it("removes 8,000 objects of 8,000 quickly, the last one first", () => {
    const objects = Array.from({ length: 8000 }, (_, i) => note(`o${i}`));
    const patches: Patch[] = objects.map((o) => ({ remove: o.id })).reverse();
    const started = performance.now();
    applyPatches(objects, patches);
    expect(objects).toEqual([]);
    expect(performance.now() - started).toBeLessThan(500);
  });
});
