// Align and distribute (layout spec), without a browser.
import { describe, expect, it } from "vitest";
import { align, type AlignCommand } from "../src/engine/align";
import { applyOp } from "../src/engine/board";
import type { BoardObject } from "../src/engine/types";
import { box, measure, segment } from "./fakeToolContext";

function run(command: AlignCommand, objects: BoardObject[], ids = objects.map((o) => o.id)): Record<string, [number, number]> | null {
  const op = align(command, objects, new Set(ids), measure);
  if (!op) return null;
  const board = [...objects];
  applyOp(board, op);
  return Object.fromEntries(board.map((o) => [o.id, "x" in o ? [o.x, o.y] : "x1" in o ? [o.x1, o.y1] : [0, 0]]));
}

const at = (id: string, x: number, y: number, w: number, h: number, more: Partial<BoardObject> = {}): BoardObject => ({ ...box(id, x, y, w, h), ...more }) as BoardObject;

describe("align", () => {
  const two = () => [at("a", 0, 10, 100, 40), at("b", 50, 200, 20, 80)];

  it.each<[AlignCommand, number[], number[]]>([
    ["left", [0, 10], [0, 200]],
    ["center", [0, 10], [40, 200]],
    ["right", [0, 10], [80, 200]],
    ["top", [0, 10], [50, 10]],
    ["middle", [0, 125], [50, 105]],
    ["bottom", [0, 240], [50, 200]],
  ])("%s", (command, a, b) => {
    expect(run(command, two())).toEqual({ a, b });
  });

  it("does nothing for one object, or when all are in line", () => {
    expect(run("left", two(), ["a"])).toBeNull();
    expect(run("top", [at("a", 0, 0, 10, 10), at("b", 50, 0, 10, 30)])).toBeNull();
  });

  it("moves a group as one", () => {
    const group = { groups: ["g"] };
    const objects = [at("a", 100, 0, 10, 10, group), at("b", 150, 50, 10, 10, group), at("c", 0, 200, 10, 10)];
    expect(run("left", objects)).toEqual({ a: [0, 0], b: [50, 50], c: [0, 200] });
  });

  it("aligns the members of a group when they are picked inside it", () => {
    const group = { groups: ["g"] };
    const objects = [at("a", 100, 0, 10, 10, group), at("b", 150, 50, 10, 10, group), at("c", 0, 200, 10, 10, group)];
    expect(run("left", objects, ["a", "b"])).toEqual({ a: [100, 0], b: [100, 50], c: [0, 200] });
  });

  it("leaves out locked objects and connectors that stick", () => {
    const stuck = { ...segment("s", -50, 0, 200, 0), start: { id: "a", fx: 0.5, fy: 0.5 } } as BoardObject;
    const objects = [at("a", 100, 0, 10, 10), at("b", 150, 50, 10, 10), at("l", 0, 0, 10, 10, { locked: true }), stuck];
    expect(run("left", objects)).toEqual({ a: [100, 0], b: [100, 50], l: [0, 0], s: [-50, 0] });
  });
});

describe("distribute", () => {
  it("makes the gaps equal, whatever the order on the board, and leaves the outermost", () => {
    const objects = [at("c", 200, 0, 40, 10), at("a", 0, 5, 20, 10), at("b", 30, 90, 60, 10)];
    // 240 across, 120 of it taken: two gaps of 60.
    expect(run("across", objects)).toEqual({ a: [0, 5], b: [80, 90], c: [200, 0] });
  });

  it("spaces overlapping objects evenly too", () => {
    const objects = [at("a", 0, 0, 10, 100), at("b", 0, 10, 10, 100), at("c", 0, 100, 10, 100)];
    expect(run("down", objects)).toEqual({ a: [0, 0], b: [0, 50], c: [0, 100] });
  });

  it("needs three", () => {
    expect(run("down", [at("a", 0, 0, 10, 10), at("b", 0, 50, 10, 10)])).toBeNull();
  });
});
