import { describe, expect, it } from "vitest";
import { applyOp, Board, type Op } from "../src/engine/board";
import { add, remove, replaceAll, restyle } from "../src/engine/commands";
import { TEXT_SIZES } from "../src/engine/shapes";
import { COLORS, NOTE_COLORS } from "../src/engine/style";
import type { BoardObject } from "../src/engine/types";
import { box, measure, segment } from "./fakeToolContext";

const RED = COLORS[1].value;
const note = (id: string): BoardObject => ({ id, type: "note", x: 0, y: 0, w: 160, h: 160, text: "", color: NOTE_COLORS[0].value });

function after(objects: BoardObject[], op: Op | null): BoardObject[] {
  const out = [...objects];
  if (op) applyOp(out, op);
  return out;
}

describe("restyle", () => {
  it("changes only the given objects, and only those that take the style", () => {
    const objects = [box("a", 0, 0), box("b", 0, 0), note("n")];
    const out = after(objects, restyle(objects, new Set(["a", "n"]), { color: RED, fill: "#ffffff" }, measure));
    expect(out[0]).toMatchObject({ color: RED, fill: "#ffffff" });
    expect(out[1]).toBe(objects[1]);
    expect(out[2]).toBe(objects[2]);
  });

  it("gives several changes as one operation", () => {
    const objects = [segment("l", 0, 0, 100, 0)];
    const op = restyle(objects, new Set(["l"]), { color: RED, connector: { endHead: "triangle" } }, measure);
    expect(op).toMatchObject({ kind: "update", items: [{ after: { color: RED, endHead: "triangle" } }] });
  });

  it("gives nothing when nothing changes", () => {
    const objects = [{ ...box("a", 0, 0), color: RED } as BoardObject];
    expect(restyle(objects, new Set(["a"]), { color: RED }, measure)).toBeNull();
    expect(restyle(objects, new Set(), { color: COLORS[0].value }, measure)).toBeNull();
  });

  it("keeps a growing shape as tall as its text needs", () => {
    const objects = [{ ...box("a", 0, 0, 100, 40), text: "one two three four five", fit: "grow" } as BoardObject];
    const [out] = after(objects, restyle(objects, new Set(["a"]), { textSize: TEXT_SIZES[TEXT_SIZES.length - 1].value }, measure));
    expect(out.type === "shape" && out.h).toBeGreaterThan(40);
  });
});

describe("remove, add and replaceAll", () => {
  it("removes the given objects, and undo puts them back in their places", () => {
    const board = new Board();
    board.replace([box("a", 0, 0), box("b", 0, 0), box("c", 0, 0)]);
    board.commit(remove(board.objects, new Set(["a", "c", "gone"]))!);
    expect(board.objects.map((o) => o.id)).toEqual(["b"]);
    board.undo();
    expect(board.objects.map((o) => o.id)).toEqual(["a", "b", "c"]);
  });

  it("gives nothing for objects that are not there or none to add", () => {
    expect(remove([box("a", 0, 0)], new Set(["b"]))).toBeNull();
    expect(add([box("a", 0, 0)], [])).toBeNull();
  });

  it("adds on top, in order", () => {
    const objects = [box("a", 0, 0)];
    expect(after(objects, add(objects, [box("b", 0, 0), box("c", 0, 0)])).map((o) => o.id)).toEqual(["a", "b", "c"]);
  });

  it("replaces everything as one step", () => {
    const board = new Board();
    board.replace([box("a", 0, 0), box("b", 0, 0)]);
    board.commit(replaceAll(board.objects, [box("c", 0, 0)]));
    expect(board.objects.map((o) => o.id)).toEqual(["c"]);
    board.undo();
    expect(board.objects.map((o) => o.id)).toEqual(["a", "b"]);
  });
});
