import { describe, expect, it } from "vitest";
import type { Progress } from "../src/engine";
import { progressChanged } from "../src/engine/presence";
import type { BoardObject } from "../src/engine/types";

const stroke = (id: string): BoardObject => ({ id, type: "stroke", points: [0, 0, 10, 10], color: "#1e1e1e", width: 3 });
const NONE: Progress = { objects: [], hidden: [] };

describe("when the others' update draws the board again", () => {
  const drawing: Progress = { objects: [stroke("s1")], hidden: [] };

  it("not when only a pointer moved", () => {
    const before = [{ id: "anna", pointer: { x: 1, y: 2 }, progress: drawing }];
    const after = [{ id: "anna", pointer: { x: 50, y: 60 }, progress: drawing }];
    expect(progressChanged(before, after)).toBe(false);
  });

  it("not when someone without work in progress comes, goes or points", () => {
    const anna = { id: "anna", pointer: null, progress: drawing };
    const bert = { id: "bert", pointer: { x: 0, y: 0 }, progress: NONE };
    expect(progressChanged([anna], [anna, bert])).toBe(false);
    expect(progressChanged([anna, { id: "bert", pointer: null, progress: { objects: [], hidden: [] } }], [anna])).toBe(false);
  });

  it("when someone's work in progress changed, started or ended", () => {
    const next: Progress = { objects: [stroke("s1")], hidden: [] };
    expect(progressChanged([{ id: "anna", progress: drawing }], [{ id: "anna", progress: next }])).toBe(true);
    expect(progressChanged([{ id: "anna", progress: NONE }], [{ id: "anna", progress: drawing }])).toBe(true);
    expect(progressChanged([{ id: "anna", progress: drawing }], [{ id: "anna", progress: NONE }])).toBe(true);
    expect(progressChanged([{ id: "anna", progress: { objects: [], hidden: ["n"] } }], [])).toBe(true);
  });

  it("when work in progress moves to another person", () => {
    expect(progressChanged([{ id: "anna", progress: drawing }], [{ id: "bert", progress: drawing }])).toBe(true);
  });
});
