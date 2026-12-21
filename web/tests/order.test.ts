import { describe, expect, it } from "vitest";
import { Board } from "../src/engine/board";
import { inOrder, isOrderKey, keyBetween, keyOnTop, keysBetween, keysFor, MIDDLE } from "../src/engine/order";
import type { BoardObject } from "../src/engine/types";
import { box } from "./fakeToolContext";

const at = (id: string, order?: string): BoardObject => ({ ...box(id, 0, 0), ...(order !== undefined && { order }) });
const ids = (objects: readonly BoardObject[]) => objects.map((o) => o.id).join("");

describe("order keys", () => {
  it("lie between their neighbours, however often one is put in between", () => {
    // A fixed sequence of places, so that a failure can be repeated.
    const keys = [MIDDLE];
    let seed = 7;
    for (let i = 0; i < 3000; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const place = seed % (keys.length + 1);
      const key = keyBetween(keys[place - 1] ?? null, keys[place] ?? null);
      expect(isOrderKey(key), key).toBe(true);
      if (place > 0) expect(key > keys[place - 1]!).toBe(true);
      if (place < keys.length) expect(key < keys[place]!).toBe(true);
      keys.splice(place, 0, key);
    }
  });

  it("stay short when objects go on top or to the back one after the other", () => {
    let top = MIDDLE;
    let bottom = MIDDLE;
    for (let i = 0; i < 20000; i++) {
      top = keyBetween(top, null);
      bottom = keyBetween(null, bottom);
    }
    expect(top.length).toBeLessThan(6);
    expect(bottom.length).toBeLessThan(6);
  });

  it("never are the middle, where the objects without a key stand", () => {
    expect(keyBetween("Zz", null)).toBe("a1");
    expect(keyBetween(null, "a1")).toBe("Zz");
    expect(keyBetween("Zz", "a1")).not.toBe(MIDDLE);
    expect(isOrderKey(MIDDLE)).toBe(false);
  });

  it("come in ascending order, on any side of the middle", () => {
    for (const [low, high] of [[MIDDLE, null], [null, MIDDLE], ["a1", "a2"], [null, null]] as const) {
      const keys = keysBetween(low, high, 200);
      expect(new Set(keys).size).toBe(200);
      expect([...keys].sort()).toEqual(keys);
      expect(keys.every((k) => isOrderKey(k) && (low === null || k > low) && (high === null || k < high))).toBe(true);
    }
  });

  it("from outside are checked", () => {
    for (const bad of ["", "a", "a10", "b1", "1a", "a-", "a1 ", 5, null, "A" + "0".repeat(26), "a1" + "V".repeat(2000)]) expect(isOrderKey(bad)).toBe(false);
    for (const good of ["a1", "Zz", "a0V", "b00"]) expect(isOrderKey(good)).toBe(true);
  });
});

describe("the drawing order", () => {
  it("keeps the list for objects without a key, between those below and above the middle", () => {
    expect(ids(inOrder([at("a", "a1"), at("b"), at("c", "Zz"), at("d")]))).toBe("cbda");
  });

  it("goes by the ids where two keys are the same", () => {
    expect(ids(inOrder([at("b", "a1"), at("a", "a1")]))).toBe("ab");
    expect(ids(inOrder([at("a", "a1"), at("b", "a1")]))).toBe("ab");
  });

  it("gives a new object a key only when one is needed to be on top", () => {
    expect(keyOnTop([at("a"), at("b", "Zz")])).toBeUndefined();
    expect(keyOnTop([at("a"), at("b", "a5")])! > "a5").toBe(true);
  });
});

describe("keysFor", () => {
  const place = (run: BoardObject[], rest: BoardObject[], index: number) => {
    const keys = keysFor(run, rest, index);
    return { count: keys.size, order: ids(inOrder([...run, ...rest].map((o) => (keys.has(o.id) ? { ...o, order: keys.get(o.id)! } : o)))) };
  };

  it("needs one key at the front or the back", () => {
    const rest = [at("b"), at("c"), at("d")];
    expect(place([at("a")], rest, 3)).toEqual({ count: 1, order: "bcda" });
    expect(place([at("a")], rest, 0)).toEqual({ count: 1, order: "abcd" });
  });

  it("gives the smaller side keys as well where there is no room between two objects", () => {
    const rest = [at("b"), at("c"), at("d"), at("e")];
    expect(place([at("a")], rest, 1)).toEqual({ count: 2, order: "bacde" });
    expect(place([at("a")], rest, 3)).toEqual({ count: 2, order: "bcdae" });
  });

  it("makes room between two objects with the same key", () => {
    const rest = [at("b", "a1"), at("c", "a1"), at("d", "a2")];
    expect(place([at("a")], rest, 1).order).toBe("bacd");
  });
});

describe("the board with order keys", () => {
  it("shows the order, and puts a removed object back in its place", () => {
    const board = new Board();
    board.replace([at("a"), at("b"), at("c")]);
    board.commit({ kind: "update", items: [{ before: board.objects[2], after: at("c", "Zz") }] });
    expect(ids(board.objects)).toBe("cab");
    board.commit({ kind: "remove", items: [{ object: board.objects[1], index: 1 }] });
    expect(ids(board.objects)).toBe("cb");
    board.undo();
    expect(ids(board.objects)).toBe("cab");
    board.undo();
    expect(ids(board.objects)).toBe("abc");
    board.redo();
    expect(ids(board.objects)).toBe("cab");
  });

  it("puts what takes an object's stead in its place, wherever that is in the list", () => {
    const board = new Board();
    board.replace([at("a"), at("b"), at("c", "Zz")]);
    expect(ids(board.objects)).toBe("cab");
    const patches = board.commit({
      kind: "batch",
      ops: [
        { kind: "remove", items: [{ object: board.objects[1], index: 1 }] },
        { kind: "add", items: [{ object: at("x"), index: 1 }] },
      ],
    });
    expect(patches[1]).toMatchObject({ index: 0 });
    expect(ids(board.objects)).toBe("cxb");
  });
});
