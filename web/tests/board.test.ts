import { describe, expect, it } from "vitest";
import { applyOp, Board, placesOf, type Op } from "../src/engine/board";
import { EditSession } from "../src/engine/editSession";
import type { Patch } from "../src/engine/patch";
import type { BoardObject, ConnectorObject } from "../src/engine/types";

const w = (o: BoardObject, props: Record<string, unknown>) => ({ ...o, ...props }) as BoardObject;

const line = (id: string): BoardObject => ({ id, type: "connector", x1: 0, y1: 0, x2: 1, y2: 1, color: "#000", width: 3 });
const ids = (objects: BoardObject[]) => objects.map((o) => o.id);

describe("operations", () => {
  it("add puts objects at their index", () => {
    const objects = [line("a"), line("c")];
    applyOp(objects, { kind: "add", items: [{ object: line("b"), index: 1 }, { object: line("d"), index: 3 }] });
    expect(ids(objects)).toEqual(["a", "b", "c", "d"]);
  });

  it("remove takes objects out by id", () => {
    const objects = ["a", "b", "c", "d", "e"].map(line);
    applyOp(objects, { kind: "remove", items: placesOf(objects, ["b", "d"]) });
    expect(ids(objects)).toEqual(["a", "c", "e"]);
  });

  it("update changes several objects", () => {
    const objects = ["a", "b", "c"].map(line);
    const items = [objects[0], objects[2]].map((before) => ({ before, after: w(before, { width: 6 }) }));
    applyOp(objects, { kind: "update", items });
    expect(objects.map((o) => (o.type === "connector" ? o.width : 0))).toEqual([6, 3, 6]);
  });

  it("a batch applies in order", () => {
    const objects = ["a", "b", "c"].map(line);
    const moved = w(objects[1], { x1: 5 });
    applyOp(objects, {
      kind: "batch",
      ops: [
        { kind: "update", items: [{ before: objects[1], after: moved }] },
        { kind: "remove", items: [{ object: moved, index: 1 }] },
      ],
    });
    expect(ids(objects)).toEqual(["a", "c"]);
  });
});

describe("history", () => {
  it("undoes and redoes", () => {
    const board = new Board();
    expect(board.canUndo).toBe(false);
    expect(board.canRedo).toBe(false);
    board.commit({ kind: "add", items: [{ object: line("a"), index: 0 }] });
    expect(board.canUndo).toBe(true);
    board.undo();
    expect(ids(board.objects)).toEqual([]);
    expect(board.canRedo).toBe(true);
    board.redo();
    expect(ids(board.objects)).toEqual(["a"]);
  });

  it("a new change ends redo", () => {
    const board = new Board();
    board.commit({ kind: "add", items: [{ object: line("a"), index: 0 }] });
    board.undo();
    board.commit({ kind: "add", items: [{ object: line("b"), index: 0 }] });
    expect(board.canRedo).toBe(false);
    expect(board.redo()).toEqual([]);
    expect(ids(board.objects)).toEqual(["b"]);
  });

  it("undoes an eraser drag that removed several objects in one step", () => {
    const board = new Board();
    for (const [i, id] of ["a", "b", "c", "d"].entries()) board.commit({ kind: "add", items: [{ object: line(id), index: i }] });
    // The eraser removes objects as it goes and records them as one op on release.
    const removed = placesOf(board.objects, ["a", "c", "d"]);
    applyOp(board.objects, { kind: "remove", items: removed });
    board.record({ kind: "remove", items: removed });
    expect(ids(board.objects)).toEqual(["b"]);
    board.undo();
    expect(ids(board.objects)).toEqual(["a", "b", "c", "d"]);
  });
});

const add = (o: BoardObject): Op => ({ kind: "add", items: [{ object: o, index: Number.MAX_SAFE_INTEGER }] });
const note = (id: string, x = 0): BoardObject => ({ id, type: "note", x, y: 0, w: 100, h: 100, text: "", color: "#ffe066" });
const at = (board: Board, id: string) => board.objects.find((o) => o.id === id) as Record<string, unknown> | undefined;

/** The shared board with `patches` from someone else applied, as a room would hand it over. */
function fromOthers(board: Board, patches: Patch[]): BoardObject[] {
  const shared = [...board.sharedObjects()];
  for (const p of patches) {
    if ("add" in p) shared.push(p.add as BoardObject);
    else if ("remove" in p) shared.splice(shared.findIndex((o) => o.id === p.remove), 1);
    else {
      const i = shared.findIndex((o) => o.id === p.set);
      shared[i] = { ...shared[i], ...p.props } as BoardObject;
    }
  }
  return shared;
}

describe("a change that belongs to an earlier step", () => {
  const widen = (board: Board, width: number): Op => ({ kind: "update", items: [{ before: board.objects[0], after: w(board.objects[0], { width }) }] });

  it("is undone and redone with it, also after another step", () => {
    const board = new Board();
    board.replace([line("a")]);
    board.commit({ kind: "update", items: [{ before: board.objects[0], after: w(board.objects[0], { color: "#f00" }) }] });
    const step = board.lastStep()!;
    board.commit({ kind: "add", items: [{ object: line("b"), index: 1 }] });
    expect(board.amend(step, widen(board, 9))).toEqual([{ set: "a", props: { width: 9 } }]);
    expect(board.objects[0]).toMatchObject({ color: "#f00", width: 9 });
    board.undo();
    expect(board.objects).toMatchObject([{ id: "a", color: "#f00", width: 9 }]);
    board.undo();
    expect(board.objects).toEqual([line("a")]);
    expect(board.canUndo).toBe(false);
    board.redo();
    expect(board.objects[0]).toMatchObject({ color: "#f00", width: 9 });
  });

  it("is left out once the step is undone", () => {
    const board = new Board();
    board.commit({ kind: "add", items: [{ object: line("a"), index: 0 }] });
    const step = board.lastStep()!;
    board.commit(widen(board, 5));
    board.undo();
    board.undo();
    board.commit({ kind: "add", items: [{ object: line("a"), index: 0 }] });
    expect(board.amend(step, widen(board, 9))).toEqual([]);
    expect(board.objects).toEqual([line("a")]);
  });
});

describe("history over others' changes", () => {
  it("records a recolour as the changed property only", () => {
    const board = new Board();
    board.commit(add(note("n")));
    const before = board.objects[0];
    expect(board.commit({ kind: "update", items: [{ before, after: w(before, { color: "#a5d8ff" }) }] })).toEqual([{ set: "n", props: { color: "#a5d8ff" } }]);
  });

  it("undoing a move keeps a colleague's recolour (Undo a move after a colleague's change)", () => {
    const board = new Board();
    board.commit(add(note("n", 0)));
    const before = board.objects[0];
    board.commit({ kind: "update", items: [{ before, after: w(before, { x: 200 }) }] });
    board.receive(fromOthers(board, [{ set: "n", props: { color: "#a5d8ff" } }]));
    expect(board.undo()).toEqual([{ set: "n", props: { x: 0, y: 0, w: 100, h: 100 } }]);
    expect(at(board, "n")).toMatchObject({ x: 0, color: "#a5d8ff" });
  });

  it("undoing a move of an object erased since does nothing (The object is gone)", () => {
    const board = new Board();
    board.commit(add(note("n")));
    board.commit(add(line("l")));
    const before = board.objects[0];
    board.commit({ kind: "update", items: [{ before, after: w(before, { x: 200 }) }] });
    board.receive(fromOthers(board, [{ remove: "n" }]));
    expect(board.undo()).toEqual([]);
    expect(ids(board.objects)).toEqual(["l"]);
    expect(board.canRedo).toBe(false);
  });

  it("undoing an erase brings a colleague's stroke back (Undo erasing a colleague's stroke)", () => {
    const board = new Board();
    board.receive([line("theirs")]);
    board.commit({ kind: "remove", items: placesOf(board.objects, ["theirs"]) });
    expect(ids(board.objects)).toEqual([]);
    board.undo();
    expect(ids(board.objects)).toEqual(["theirs"]);
  });

  it("others' changes do not end redo, and redo keeps them (Others do not end my redo)", () => {
    const board = new Board();
    board.commit(add(line("mine")));
    board.undo();
    board.receive(fromOthers(board, [{ add: line("theirs") }]));
    expect(board.canRedo).toBe(true);
    board.redo();
    expect(ids(board.objects).sort()).toEqual(["mine", "theirs"]);
  });

  it("redo is taken from the board at the time of undoing", () => {
    const board = new Board();
    board.commit(add(note("n", 0)));
    const before = board.objects[0];
    board.commit({ kind: "update", items: [{ before, after: w(before, { x: 100 }) }] });
    board.undo();
    // A colleague moves it after the undo; redo puts back my x of 100.
    board.receive(fromOthers(board, [{ set: "n", props: { x: 300, color: "#a5d8ff" } }]));
    board.redo();
    expect(at(board, "n")).toMatchObject({ x: 100, color: "#a5d8ff" });
  });

  it("a change made during a gesture does not take in what others changed meanwhile", () => {
    const board = new Board();
    board.commit(add(note("n", 0)));
    const original = board.objects[0];
    // The note tool writes in the note while a colleague moves it.
    board.receive(fromOthers(board, [{ set: "n", props: { x: 500 } }]));
    const current = board.objects[0];
    expect(board.commit({ kind: "update", items: [{ before: original, after: w(current, { text: "API" }) }] })).toEqual([
      { set: "n", props: { text: "API" } },
    ]);
    board.undo();
    expect(at(board, "n")).toMatchObject({ x: 500, text: "" });
  });
});

describe("receiving a board during a gesture", () => {
  it("keeps the objects a drag moves and shows the others' new objects", () => {
    const board = new Board();
    board.commit(add(note("n", 0)));
    board.objects[0] = { ...board.objects[0], x: 40 } as BoardObject; // a drag in progress
    const received = board.receive(fromOthers(board, [{ add: line("theirs") }]));
    expect(received.lost).toEqual([]);
    expect(ids(board.objects)).toEqual(["n", "theirs"]);
    expect(at(board, "n")).toMatchObject({ x: 40 });
    expect(board.live()).toEqual({ objects: [board.objects[0]], hidden: [] });
  });

  it("reports a moved object that someone erased", () => {
    const board = new Board();
    board.commit(add(note("n", 0)));
    board.objects[0] = { ...board.objects[0], x: 40 } as BoardObject;
    expect(board.receive(fromOthers(board, [{ remove: "n" }])).lost).toEqual(["n"]);
    expect(ids(board.objects)).toEqual([]);
  });

  it("keeps objects an eraser drag took away, and new objects not recorded yet", () => {
    const board = new Board();
    board.commit(add(line("a")));
    board.commit(add(line("b")));
    board.objects.splice(0, 1); // erased so far
    board.objects.push(note("open")); // a note being written
    board.receive(fromOthers(board, [{ add: line("c") }]));
    expect(ids(board.objects)).toEqual(["b", "c", "open"]);
    expect(board.live()).toEqual({ objects: [board.objects[2]], hidden: ["a"] });
  });

  it("shows the shared board once the gesture is recorded", () => {
    const board = new Board();
    board.commit(add(note("n", 0)));
    const original = board.objects[0];
    board.objects[0] = { ...original, x: 40 } as BoardObject;
    board.receive(fromOthers(board, [{ set: "n", props: { color: "#a5d8ff" } }]));
    // The drag shows its own copy until it ends; its record keeps only the move.
    board.record({ kind: "update", items: [{ before: original, after: board.objects[0] }] });
    expect(at(board, "n")).toMatchObject({ x: 40, color: "#a5d8ff" });
    expect(board.live()).toEqual({ objects: [], hidden: [] });
  });
});

describe("ticking a box (undo-history spec, \"Ticks in the history\")", () => {
  const list = (text: string): BoardObject => ({ id: "n", type: "note", x: 0, y: 0, w: 100, h: 100, text, color: "#ffec99", markdown: true });
  const text = (board: Board) => (board.objects[0] as { text: string }).text;

  it("is one change, and undo and redo change only that box in the text of the moment", () => {
    const board = new Board();
    board.replace([list("- [ ] a\n- [ ] b")]);
    expect(board.tick("n", 0)).toMatchObject([{ set: "n", props: { text: "- [x] a\n- [ ] b" } }]);
    board.receive([list("new\n- [x] a\n- [x] b")]);
    board.undo();
    expect(text(board)).toBe("new\n- [ ] a\n- [x] b");
    board.redo();
    expect(text(board)).toBe("new\n- [x] a\n- [x] b");
  });

  it("changes one of a connector's three texts and leaves the others, also when it is undone", () => {
    const arrow = (texts: Partial<ConnectorObject>): BoardObject => ({ id: "l", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, color: "#1e1e1e", width: 3, markdown: true, ...texts });
    const board = new Board();
    board.replace([arrow({ text: "- [ ] a", startText: "- [ ] a", endText: "- [ ] a" })]);
    expect(board.tick("l", 0, "endText")).toMatchObject([{ set: "l", props: { endText: "- [x] a" } }]);
    board.tick("l", 0);
    expect(board.objects).toEqual([arrow({ text: "- [x] a", startText: "- [ ] a", endText: "- [x] a" })]);
    board.undo();
    board.receive([arrow({ text: "- [ ] a", startText: "- [x] a", endText: "new\n- [x] a" })]);
    board.undo();
    expect(board.objects).toEqual([arrow({ text: "- [ ] a", startText: "- [x] a", endText: "new\n- [ ] a" })]);
    board.redo();
    expect(board.objects).toEqual([arrow({ text: "- [ ] a", startText: "- [x] a", endText: "new\n- [x] a" })]);
  });

  it("does nothing on a line without a box, and its undo nothing once the line is gone", () => {
    const board = new Board();
    board.replace([list("a\n- [ ] b")]);
    expect(board.tick("n", 0)).toEqual([]);
    expect(board.tick("gone", 0)).toEqual([]);
    expect(board.canUndo).toBe(false);
    board.tick("n", 1);
    board.receive([list("a")]);
    expect(board.undo()).toEqual([]);
    expect(text(board)).toBe("a");
  });

  it("shares the history with an edit of a diagram, also when a box is ticked while that is open", () => {
    const map = (source: string): BoardObject => ({ id: "m", type: "mermaid", x: 200, y: 0, w: 100, h: 100, source });
    const board = new Board();
    board.replace([list("- [ ] a\n- [ ] b"), map("one")]);
    const edit = new EditSession(board.objects, (line, size) => line.length * size * 0.5);
    const seen = () => [text(board), (board.objects[1] as { source: string }).source];
    edit.begin("m");
    edit.change(map("two"));
    board.tick("n", 0);
    // The edit still shows, and is a step of its own when it ends.
    expect(seen()).toEqual(["- [x] a\n- [ ] b", "two"]);
    board.record(edit.end()!);
    board.tick("n", 1);
    const steps = [["- [ ] a\n- [ ] b", "one"], ["- [x] a\n- [ ] b", "one"], ["- [x] a\n- [ ] b", "two"], ["- [x] a\n- [x] b", "two"]];
    for (const step of [2, 1, 0]) {
      board.undo();
      expect(seen()).toEqual(steps[step]);
    }
    for (const step of [1, 2, 3]) {
      board.redo();
      expect(seen()).toEqual(steps[step]);
    }
  });
});

it("a reset takes back what a drag showed, and leaves what other work in progress did and what others changed", () => {
  const board = new Board();
  const [a, b, c] = ["a", "b", "c"].map(line);
  board.replace([a, b, c]);
  const edited = w(a, { width: 9 });
  board.objects[0] = edited;
  const { objects: live } = board.live();
  expect(live).toEqual([edited]);
  // The drag moves the edited one and another, and takes the third away; meanwhile someone recolours that and adds one.
  board.objects.splice(0, 3, w(edited, { x1: 50 }), w(b, { x1: 50 }));
  board.receive([a, w(b, { color: "#00f" }), w(c, { color: "#00f" }), line("d")]);
  board.reset(live);
  expect(board.objects).toEqual([edited, w(b, { color: "#00f" }), w(c, { color: "#00f" }), line("d")]);
  expect(board.canUndo).toBe(false);
});
