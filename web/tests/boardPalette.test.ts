// The palette of a board (drawing-style spec, "The palette of the board"), without a browser.
import { describe, expect, it } from "vitest";
import { Board } from "../src/engine/board";
import { checkedPalette, DEFAULT_PALETTE, ownPaletteColors, paletteRows, withBuiltIns, withoutPaletteColor, withPaletteColor } from "../src/engine/boardPalette";
import { replaceAll } from "../src/engine/commands";
import { checkedEntry, parseBoard, serializeBoard } from "../src/engine/format";
import { gridEntry } from "../src/engine/grid";
import { applyPatches, type Patch } from "../src/engine/patch";
import type { BoardEntry, BoardObject, PaletteEntry } from "../src/engine/types";
import { drawablePatches } from "../src/room/session";
import { box as black } from "./fakeToolContext";

const VIOLET = "#7048e8";
const TEAL = "#0ca678";
const RED = "#e03131";
const box = (id: string) => ({ ...black(id, 0, 0), color: "#1e1e1e" }) as BoardEntry & BoardObject;

function boardOf(entries: BoardEntry[]): Board {
  const board = new Board();
  board.replace(entries);
  return board;
}
/** Changes the palette of `board` as the controls do. */
const change = (board: Board, to: (now: PaletteEntry) => PaletteEntry): Patch[] => board.commit({ kind: "palette", to: to(board.palette()) });
const names = (palette: PaletteEntry) => paletteRows(palette).flatMap((row) => row.colors.map((c) => c.name));

describe("the palette", () => {
  it("has malzeit's eighteen colours in three rows on a board without an entry", () => {
    expect(paletteRows(boardOf([]).palette()).map((row) => [row.name, row.colors.length])).toEqual([["Strong colours", 6], ["Light colours", 6], ["Note colours", 6]]);
  });

  it("shows added colours in the order they came, by name or by value, also after a new name", () => {
    let palette = withPaletteColor(withPaletteColor(DEFAULT_PALETTE, VIOLET, " Brand "), TEAL, "");
    expect(ownPaletteColors(palette)).toEqual([{ value: VIOLET, name: "Brand" }, { value: TEAL, name: TEAL }]);
    palette = withPaletteColor(palette, VIOLET, "Violet");
    expect(ownPaletteColors(palette).map((c) => c.name)).toEqual(["Violet", TEAL]);
    expect(ownPaletteColors(withPaletteColor(palette, TEAL, TEAL))[1].name).toBe(TEAL);
    expect(ownPaletteColors(withoutPaletteColor(palette, VIOLET)).map((c) => c.value)).toEqual([TEAL]);
  });

  it("gives malzeit's colours another name, takes them out and brings them back", () => {
    const changed = withPaletteColor(withoutPaletteColor(withPaletteColor(DEFAULT_PALETTE, RED, "Late"), "#1971c2"), VIOLET, "Brand");
    expect(names(changed)).toContain("Late");
    expect(names(changed)).not.toContain("Blue");
    expect(names(changed)).toHaveLength(18);
    expect(names(withPaletteColor(changed, RED, ""))).toContain("Red");
    expect(names(withPaletteColor(changed, "#1971c2", ""))).toContain("Blue");
    expect(names(withBuiltIns(changed))).toEqual([...names(DEFAULT_PALETTE), "Brand"]);
  });

  it("shows no row without colours", () => {
    const rows = paletteRows(DEFAULT_PALETTE);
    const palette = rows[0].colors.reduce((p, c) => withoutPaletteColor(p, c.value), DEFAULT_PALETTE);
    expect(paletteRows(palette).map((row) => row.name)).toEqual(["Light colours", "Note colours"]);
  });
});

describe("a board's palette", () => {
  it("comes back with undo and redo, never as an object, and leaves new objects on top", () => {
    const board = boardOf([gridEntry({ on: true, step: 20 }), box("a"), box("b")]);
    change(board, (p) => withPaletteColor(p, VIOLET, "Brand"));
    change(board, (p) => withoutPaletteColor(p, RED));
    expect(board.objects.map((o) => o.id)).toEqual(["a", "b"]);
    board.commit({ kind: "add", items: [{ object: box("c"), index: 2 }] });
    board.reset();
    expect(board.objects.map((o) => o.id)).toEqual(["a", "b", "c"]);
    board.undo();
    board.undo();
    expect(names(board.palette())).toContain("Red");
    board.undo();
    expect(names(board.palette())).toEqual(names(DEFAULT_PALETTE));
    board.redo();
    expect(names(board.palette())).toContain("Brand");
  });

  it.each([[0, 1], [1, 0], [0, 3], [3, 0], [2, 1]])("puts an object where it belongs with the two entries at %i and %i", (grid, palette) => {
    const list: BoardEntry[] = [box("a"), box("b")];
    list.splice(grid, 0, gridEntry({ on: true, step: 20 }));
    list.splice(palette, 0, withPaletteColor(DEFAULT_PALETTE, VIOLET, ""));
    const board = boardOf(list);
    board.commit({ kind: "add", items: [{ object: box("c"), index: 1 }] });
    board.reset();
    expect(board.objects.map((o) => o.id)).toEqual(["a", "c", "b"]);
  });

  it("makes no step in the history when it stays as it is", () => {
    const board = boardOf([]);
    expect(change(board, (p) => withPaletteColor(p, RED, "Red"))).toEqual([]);
    expect(board.canUndo).toBe(false);
  });

  it("keeps both colours when two people add the first ones at once", () => {
    const anna = change(boardOf([]), (p) => withPaletteColor(p, VIOLET, "Brand"));
    const ben = change(boardOf([]), (p) => withPaletteColor(p, TEAL, "Teal"));
    const both = [[anna, ben], [ben, anna]].map((order) => {
      const room: BoardEntry[] = [];
      for (const patches of order) applyPatches(room, drawablePatches(room, patches));
      return ownPaletteColors(room[0] as PaletteEntry).map((c) => c.name);
    });
    expect(both).toEqual([["Teal", "Brand"], ["Teal", "Brand"]]);
  });

  it("keeps a colleague's colour when the change that made the palette is undone", () => {
    const board = boardOf([]);
    change(board, (p) => withPaletteColor(p, VIOLET, "Brand"));
    board.receive([withPaletteColor(board.palette(), TEAL, "Teal")]);
    board.undo();
    expect(ownPaletteColors(board.palette()).map((c) => c.name)).toEqual(["Teal"]);
    board.redo();
    expect(ownPaletteColors(board.palette()).map((c) => c.name).sort()).toEqual(["Brand", "Teal"]);
  });

  it("is replaced with the board as one step", () => {
    const board = boardOf([withPaletteColor(DEFAULT_PALETTE, VIOLET, "Brand"), box("a")]);
    board.commit(replaceAll(board.objects, [withPaletteColor(DEFAULT_PALETTE, TEAL, "Teal"), box("b")]));
    expect(ownPaletteColors(board.palette()).map((c) => c.name)).toEqual(["Teal"]);
    board.undo();
    expect(ownPaletteColors(board.palette()).map((c) => c.name)).toEqual(["Brand"]);
  });

  it("is in the file and comes back, and one with malzeit's colours only is left out", () => {
    const board = boardOf([box("a")]);
    change(board, (p) => withoutPaletteColor(withPaletteColor(p, VIOLET, "Brand"), RED));
    const read = parseBoard(serializeBoard(board.entries()));
    expect("error" in read ? null : read.objects[0]).toEqual(board.palette());
    board.undo();
    expect(board.entries().map((e) => e.id)).toEqual(["a"]);
  });
});

describe("a palette from outside", () => {
  const good = { id: "palette", type: "palette", [VIOLET]: { name: "Brand", place: 1 }, [RED]: false };

  it("is taken with its colours only", () => {
    expect(checkedEntry({ ...good, extra: 1, "#FFF": { name: "x" } })).toEqual(good);
  });

  it("is refused with a colour that is none, or another id", () => {
    for (const wrong of [true, "Brand", { name: 1 }, { name: "x".repeat(41) }, { name: "x", place: "1" }, { name: "x", place: Infinity }]) {
      expect(checkedPalette({ ...good, [TEAL]: wrong })).toBeNull();
    }
    expect(checkedEntry({ ...good, id: "x" })).toBeNull();
    expect(checkedEntry({ ...box("a"), id: "palette" })).toBeNull();
    expect(drawablePatches([good as BoardEntry], [{ set: "palette", props: { [TEAL]: 5 } }])).toEqual([]);
  });
});
