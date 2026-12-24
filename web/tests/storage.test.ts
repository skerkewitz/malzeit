// Which tab's board the browser keeps (board-storage spec, "Several tabs", "Saving and renaming in
// several tabs").
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BoardKeeper, restoreBoard, WRITE_DELAY, type KeptBoard } from "../src/ui/storage";

const note = (id: string) => ({ id, type: "note" as const, x: 0, y: 0, w: 100, h: 100, text: "", color: "#ffec99" });

let full = false;
beforeEach(() => {
  vi.useFakeTimers();
  full = false;
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (full) throw new Error("full");
      kept.set(key, value);
    },
    removeItem: (key: string) => kept.delete(key),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A tab that shows the board the browser keeps, as App.svelte opens it. */
function tab() {
  const kept = restoreBoard();
  const board: KeptBoard = kept ?? { objects: [], name: null, unsaved: false, view: { x: 0, y: 0, zoom: 1 } };
  const keeper = new BoardKeeper(() => board, () => {});
  if (kept) keeper.claim();
  return {
    keeper,
    board,
    draw(id: string) {
      board.objects = [...board.objects, note(id)];
      keeper.changed();
    },
    rename(name: string) {
      board.name = name;
      keeper.detailsChanged();
    },
  };
}
const written = () => vi.advanceTimersByTime(WRITE_DELAY);
const kept = () => {
  const board = restoreBoard();
  return board && [board.name, ...board.objects.map((o) => o.id)];
};

describe("BoardKeeper", () => {
  it("keeps the name of a board that nothing was drawn on yet", () => {
    tab().rename("plan");
    written();
    expect(kept()).toEqual(["plan"]);
  });

  it("keeps the newer board when a tab that is behind is renamed, and the name with its next change", () => {
    const a = tab();
    a.draw("a");
    written();
    const b = tab();
    b.draw("b");
    written();
    a.rename("older");
    written();
    a.rename("still older");
    a.keeper.flush();
    expect(kept()).toEqual([null, "a", "b"]);
    a.draw("c");
    written();
    expect(kept()).toEqual(["still older", "a", "c"]);
  });

  it("asks which board is kept when it writes, not when the name was given", () => {
    const a = tab();
    a.draw("a");
    written();
    const b = tab();
    b.draw("b");
    a.rename("older");
    b.keeper.flush();
    written();
    expect(kept()).toEqual([null, "a", "b"]);
  });

  it("keeps a drawing that a rename follows at once, also in a tab that was behind", () => {
    const a = tab();
    a.draw("a");
    written();
    tab().draw("b");
    written();
    a.draw("c");
    a.rename("plan");
    written();
    expect(kept()).toEqual(["plan", "a", "c"]);
  });

  it("keeps the name given in any tab that shows the kept board", () => {
    const a = tab();
    a.draw("a");
    written();
    const b = tab();
    a.rename("one");
    written();
    expect(kept()).toEqual(["one", "a"]);
    b.rename("two");
    written();
    expect(kept()).toEqual(["two", "a"]);
  });

  it("does not replace the board another tab kept after the browser refused this one's", () => {
    const a = tab();
    a.draw("a");
    written();
    const b = tab();
    full = true;
    a.draw("large");
    written();
    full = false;
    b.draw("b");
    written();
    a.rename("older");
    written();
    expect(kept()).toEqual([null, "a", "b"]);
  });
});
