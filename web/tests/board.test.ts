import { describe, expect, it } from "vitest";
import { applyOp, Board, invertOp, placesOf, type Op } from "../src/engine/board";
import type { BoardObject } from "../src/engine/types";

const line = (id: string): BoardObject => ({ id, type: "line", x1: 0, y1: 0, x2: 1, y2: 1, color: "#000", width: 3 });
const ids = (objects: BoardObject[]) => objects.map((o) => o.id);

describe("operations", () => {
  it("add puts objects at their index", () => {
    const objects = [line("a"), line("c")];
    applyOp(objects, { kind: "add", items: [{ object: line("b"), index: 1 }, { object: line("d"), index: 3 }] });
    expect(ids(objects)).toEqual(["a", "b", "c", "d"]);
  });

  it("remove and its inverse restore the drawing order", () => {
    const objects = ["a", "b", "c", "d", "e"].map(line);
    const op: Op = { kind: "remove", items: placesOf(objects, ["b", "d"]) };
    applyOp(objects, op);
    expect(ids(objects)).toEqual(["a", "c", "e"]);
    applyOp(objects, invertOp(op));
    expect(ids(objects)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("update replaces the object and its inverse brings the old one back", () => {
    const before = { ...line("a"), color: "#000" };
    const after = { ...line("a"), color: "#e03131" };
    const objects: BoardObject[] = [before];
    const op: Op = { kind: "update", items: [{ before, after }] };
    applyOp(objects, op);
    expect(objects[0]).toBe(after);
    applyOp(objects, invertOp(op));
    expect(objects[0]).toBe(before);
  });

  it("update changes several objects", () => {
    const objects = ["a", "b", "c"].map(line);
    const items = [objects[0], objects[2]].map((before) => ({ before, after: { ...before, width: 6 } }));
    applyOp(objects, { kind: "update", items });
    expect(objects.map((o) => (o.type === "line" ? o.width : 0))).toEqual([6, 3, 6]);
  });

  it("a batch applies in order and its inverse undoes in reverse order", () => {
    const objects = ["a", "b", "c"].map(line);
    const start = objects.slice();
    const moved = { ...objects[1], x1: 5 };
    // Change b, then remove it: the inverse must add the changed b back, then restore it.
    const op: Op = {
      kind: "batch",
      ops: [
        { kind: "update", items: [{ before: objects[1], after: moved }] },
        { kind: "remove", items: [{ object: moved, index: 1 }] },
      ],
    };
    applyOp(objects, op);
    expect(ids(objects)).toEqual(["a", "c"]);
    applyOp(objects, invertOp(op));
    expect(objects).toEqual(start);
    expect(objects[1]).toBe(start[1]);
  });

  it("an op followed by its inverse leaves the list unchanged", () => {
    const start = ["a", "b", "c"].map(line);
    for (const op of [
      { kind: "add", items: [{ object: line("x"), index: 2 }] },
      { kind: "remove", items: placesOf(start, ["a", "c"]) },
    ] as Op[]) {
      const objects = [...start];
      applyOp(objects, op);
      applyOp(objects, invertOp(op));
      expect(ids(objects)).toEqual(["a", "b", "c"]);
    }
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
    expect(board.redo()).toBe(false);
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
