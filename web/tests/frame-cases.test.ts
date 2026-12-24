// The cases in testdata/frames/, which agent/tests/test_frames.py runs against the coding agent's tool as
// well: which frame each object is in, also where frames hold each other in a circle, and the
// drawing order (ADR-6J0YKWCT).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { holders, withContents } from "../src/engine/frameTree";
import { inOrder } from "../src/engine/order";
import type { BoardObject } from "../src/engine/types";

interface Case {
  name: string;
  objects: BoardObject[];
  held: Record<string, string>;
  contents: Record<string, string[]>;
  drawn: string[];
}
const cases = JSON.parse(readFileSync(new URL("../../testdata/frames/cases.json", import.meta.url), "utf8")) as Case[];

describe("the boards in testdata/frames/", () => {
  it.each(cases.map((c) => [c.name, c] as const))("%s", (_, { objects, held, contents, drawn }) => {
    expect(Object.fromEntries(holders(objects))).toEqual(held);
    for (const [frame, inside] of Object.entries(contents)) expect([...withContents(objects, [frame])].sort()).toEqual([frame, ...inside].sort());
    const order = inOrder(objects);
    expect(order.map((o) => o.id)).toEqual(drawn);
    // The board on screen is a list in drawing order already, and stays as it is.
    expect(inOrder(order)).toEqual(order);
  });

  it("a very deep nesting", () => {
    const deep = Array.from({ length: 3000 }, (_, i) => ({ id: String(i).padStart(5, "0"), type: "frame", layer: true, frame: String(i + 1).padStart(5, "0") }) as BoardObject);
    expect(inOrder(deep)).toHaveLength(3000);
  });
});
