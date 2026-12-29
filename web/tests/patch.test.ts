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

/** The rules of applying patches as plainly as they read, on an array: a search of the board for
 * each patch. Gives the patches that take them back, null for one that does not apply. The
 * server's tests check its Board against the same rules. */
function applyBySearch(objects: BoardEntry[], patches: readonly Patch[]): (Patch | null)[] {
  return patches.map((p) => {
    const id = "add" in p ? p.add.id : "remove" in p ? p.remove : p.set;
    const at = objects.findIndex((o) => o.id === id);
    if ("add" in p) {
      if (at >= 0) return null;
      // Not the bare index: splice reads one below 0 from the end.
      objects.splice(Math.max(0, p.index ?? objects.length), 0, p.add);
      return { remove: id };
    }
    if (at < 0) return null;
    const before = objects[at];
    if ("remove" in p) {
      objects.splice(at, 1);
      return { add: before, index: at };
    }
    objects[at] = { ...before, ...p.props } as BoardObject;
    return { set: id, props: Object.fromEntries(Object.keys(p.props).map((key) => [key, (before as unknown as Record<string, unknown>)[key]])) };
  });
}

describe("IndexedObjects", () => {
  // Boards of one, some and many of the runs that hold the order.
  it.each([0, 300, 3000])("applies random patches to %i objects as an array does, and takes them back", (size) => {
    // A small random generator, so that a failure comes back the same.
    let seed = 36;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const some = () => `o${random(size + 200)}`;
    const add = (id: string): Patch => (random(10) < 7 ? { add: note(id, random(9)), index: random(size + 100) - 20 } : { add: note(id, random(9)) });
    let made = 0;
    /** A few patches that belong together, on the board as it is in `now`. */
    const step = (now: readonly BoardEntry[]): Patch[] => {
      const [id, from] = [some(), random(now.length + 1)];
      switch (random(12)) {
        case 0: // a stretch goes, from the front or from the back
          return ((gone) => (random(2) ? gone : gone.reverse()))(now.slice(from, from + random(700)).map((o) => ({ remove: o.id })));
        case 1: // many come to one place
          return Array.from({ length: random(700) }, () => ({ add: note(`new${made++}`), index: from }));
        case 2: // the same id goes and comes again, twice
          return [{ remove: id }, add(id), { set: id, props: { x: random(9) } }, { remove: id }, add(id)];
        case 3:
        case 4:
        case 5:
          return [{ remove: id }];
        case 6:
        case 7:
        case 8:
          return [add(id)];
        default:
          return [{ set: id, props: { x: random(9) } }];
      }
    };

    const board = new IndexedObjects(Array.from({ length: size }, (_, i) => note(`o${i}`)));
    const expected = board.list();
    for (let change = 0; change < 40; change++) {
      const before = [...expected];
      // The first of all goes below the bottom, which on an empty board is its end too.
      const patches: Patch[] = change ? [] : [{ add: note("first"), index: -1 }];
      for (let n = random(20) + 1; n > 0; n--) patches.push(...step(before));
      const back = applyBySearch(expected, patches);
      expect(patches.map((p) => board.apply(p))).toEqual(back);
      expect(board.list()).toEqual(expected);
      expect(board.length).toBe(expected.length);
      const undone = board.list();
      const { inverse } = applyPatches(undone, back.filter((p) => p !== null).reverse());
      expect(undone).toEqual(before);
      applyPatches(undone, inverse);
      expect(undone).toEqual(expected);
    }
  });

  it("takes an index below 0 as the bottom, on an empty board too", () => {
    const board = new IndexedObjects([]);
    expect(board.apply({ add: note("a"), index: -1 })).toEqual({ remove: "a" });
    expect(board.apply({ add: note("b"), index: -1 })).toEqual({ remove: "b" });
    expect(board.list()).toEqual([note("b"), note("a")]);
  });

  // Measured against as many changes that move nothing, on the same machine at the same time: how
  // fast the machine is, or how busy, does not matter. The shortest of several runs counts. It takes 0.5 to 1.4
  // times as long; with one list for the whole order it took 16 to 40 times.
  it("replaces a full board in about the time of changing every object, in any order (issue #564)", () => {
    const old = Array.from({ length: 20_000 }, (_, i) => note(`o${i}`));
    const added: Patch[] = old.map((_, i) => ({ add: note(`n${i}`) }));
    const removed: Patch[] = old.map((o) => ({ remove: o.id }));
    const inPlace: Patch[] = old.flatMap((_, i) => [removed[i], { ...added[i], index: i }]);
    const time = (objects: BoardEntry[], patches: readonly Patch[]) => {
      const started = performance.now();
      const { inverse } = applyPatches(objects, patches);
      return { took: performance.now() - started, inverse };
    };
    const shortest = { change: Infinity, firstToLast: Infinity, lastToFirst: Infinity, inPlace: Infinity, back: Infinity };
    const keep = (which: keyof typeof shortest, took: number) => (shortest[which] = Math.min(shortest[which], took));
    const changed: Patch[] = [1, 2].flatMap((x) => old.map((o) => ({ set: o.id, props: { x } })));
    for (let run = 0; run < 5; run++) {
      keep("change", time([...old], changed).took);
      keep("firstToLast", time([...old], [...removed, ...added]).took);
      keep("lastToFirst", time([...old], [...removed].reverse().concat(added)).took);
      const objects = [...old];
      const { took, inverse } = time(objects, inPlace);
      keep("inPlace", took);
      keep("back", time(objects, inverse).took);
      expect(objects).toHaveLength(old.length);
    }
    const { change, ...replacing } = shortest;
    for (const [which, took] of Object.entries(replacing)) expect(took / change, which).toBeLessThan(5);
  });
});
