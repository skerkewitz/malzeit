// The board's one grid (layout spec, "One grid for the board"), without a browser.
import { describe, expect, it } from "vitest";
import { Board, type Op } from "../src/engine/board";
import { replaceAll } from "../src/engine/commands";
import { fromHtml, toClipboard } from "../src/engine/clipboard";
import { checkedEntry, parseBoard, serializeBoard } from "../src/engine/format";
import { gridEntry, newBoard } from "../src/engine/grid";
import { applyPatches, type Patch } from "../src/engine/patch";
import type { BoardEntry, BoardObject } from "../src/engine/types";
import { drawablePatches } from "../src/room/session";
import { box as black } from "./fakeToolContext";

/** In a colour the file format takes. */
const box = (id: string, x: number, y: number) => ({ ...black(id, x, y), color: "#1e1e1e" }) as BoardEntry & BoardObject;
const LARGE = gridEntry({ on: true, step: 40 });
const change = (changes: { on?: boolean; step?: number }): Op => ({ kind: "grid", changes });

function boardOf(entries: BoardEntry[]): Board {
  const board = new Board();
  board.replace(entries);
  return board;
}

describe("a new board", () => {
  it("has the grid on at 20, no objects, and nothing to undo (layout spec, \"A new board has the grid\")", () => {
    const board = boardOf(newBoard());
    expect(board.grid()).toEqual({ on: true, step: 20 });
    expect(board.objects).toEqual([]);
    expect(board.undo()).toEqual([]);
    expect(board.grid()).toEqual({ on: true, step: 20 });
  });

  it("is saved with its grid, and a board saved without one opens with the grid off", () => {
    const saved = parseBoard(serializeBoard(boardOf(newBoard()).entries()));
    expect("error" in saved ? null : saved.objects).toEqual([gridEntry({ on: true, step: 20 })]);
    const old = parseBoard(serializeBoard([box("a", 0, 0)]));
    expect(boardOf("error" in old ? [] : old.objects).grid()).toEqual({ on: false, step: 20 });
  });
});

describe("a board's grid", () => {
  it("is off without an entry, changes, and comes back with undo and redo, never as an object", () => {
    const board = boardOf([box("a", 0, 0)]);
    expect(board.grid()).toEqual({ on: false, step: 20 });
    board.commit(change({ on: true }));
    board.commit(change({ step: 40 }));
    expect(board.grid()).toEqual({ on: true, step: 40 });
    expect(board.objects.map((o) => o.id)).toEqual(["a"]);
    expect(board.live()).toEqual({ objects: [], hidden: [] });
    board.undo();
    expect(board.grid()).toEqual({ on: true, step: 20 });
    board.undo();
    expect(board.grid()).toEqual({ on: false, step: 20 });
    board.redo();
    expect(board.grid()).toEqual({ on: true, step: 20 });
  });

  it("makes no step in the history when it stays as it is", () => {
    const board = boardOf([]);
    expect(board.commit(change({ on: false, step: 20 }))).toEqual([]);
    expect(board.canUndo).toBe(false);
  });

  it.each([[[LARGE, box("a", 0, 0), box("b", 0, 0)]], [[box("a", 0, 0), LARGE, box("b", 0, 0)]], [[box("a", 0, 0), box("b", 0, 0), LARGE]]])(
    "leaves new objects on top, wherever its entry is",
    (entries) => {
      const board = boardOf(entries);
      board.commit({ kind: "add", items: [{ object: box("c", 0, 0), index: 2 }] });
      board.reset();
      expect(board.objects.map((o) => o.id)).toEqual(["a", "b", "c"]);
      board.commit({ kind: "add", items: [{ object: box("d", 0, 0), index: 1 }] });
      board.reset();
      expect(board.objects.map((o) => o.id)).toEqual(["a", "d", "b", "c"]);
    },
  );

  it("keeps both changes when two people make the first ones at once", () => {
    const anna = boardOf([]).commit(change({ on: true }));
    const stefan = boardOf([]).commit(change({ on: true, step: 40 }));
    const room: BoardEntry[] = [];
    for (const patches of [stefan, anna]) applyPatches(room, drawablePatches(room, patches));
    expect(room).toEqual([LARGE]);
  });

  it("is replaced with the board as one step", () => {
    const board = boardOf([LARGE, box("a", 0, 0)]);
    board.commit(replaceAll(board.objects, [box("b", 0, 0)]));
    expect(board.grid()).toEqual({ on: false, step: 20 });
    board.undo();
    expect(board.grid()).toEqual({ on: true, step: 40 });
    expect(board.objects.map((o) => o.id)).toEqual(["a"]);
  });
});

describe("the grid's entry", () => {
  it("is in the file and comes back", () => {
    const text = serializeBoard(boardOf([box("a", 0, 0), LARGE]).entries());
    expect(parseBoard(text)).toEqual({ objects: [LARGE, expect.objectContaining({ id: "a" })], pictures: [] });
  });

  it("is checked: the grid alone has its id, and its size is a size", () => {
    expect(checkedEntry({ ...LARGE, extra: 1 })).toEqual(LARGE);
    for (const wrong of [{ ...LARGE, id: "x" }, { ...box("a", 0, 0), id: "grid" }, { ...LARGE, on: 1 }, { ...LARGE, step: 0 }, { ...LARGE, step: NaN }, { ...LARGE, step: 1e9 }]) {
      expect(checkedEntry(wrong)).toBeNull();
    }
  });

  it("does not take a size from the room that is none", () => {
    const wrong: Patch = { set: "grid", props: { step: -1 } };
    expect(drawablePatches([LARGE], [wrong])).toEqual([]);
  });

  it("is not pasted", () => {
    const { html } = toClipboard([box("a", 0, 0)]);
    const withGrid = html.replace(/data-malzeit="[^"]*"/, `data-malzeit="${encodeURIComponent(serializeBoard([LARGE, box("a", 0, 0)]))}"`);
    expect(fromHtml(withGrid)!.objects.map((o) => o.id)).toEqual(["a"]);
  });
});
