import { describe, expect, it } from "vitest";
import { definitionNamed, definitionOf } from "../src/engine/objects";
import type { Painter } from "../src/engine/painter";
import type { Measure } from "../src/engine/text";
import type { BoardObject } from "../src/engine/types";

const measure: Measure = (line, size) => line.length * size * 0.5;
const line = { color: "#1e1e1e", width: 3 };
const box = { x: 10, y: 20, w: 100, h: 50 };

/** One object of each type, all in the box from (10, 20) to (110, 70) but the text. */
const samples: { [K in BoardObject["type"]]: Extract<BoardObject, { type: K }> } = {
  stroke: { id: "a", type: "stroke", points: [10, 20, 110, 70], ...line },
  connector: { id: "b", type: "connector", x1: 10, y1: 20, x2: 110, y2: 70, ...line },
  shape: { id: "c", type: "shape", shape: "rect", ...box, ...line, text: "in it" },
  text: { id: "d", type: "text", x: 10, y: 20, text: "words", size: 20, color: "#1e1e1e" },
  note: { id: "e", type: "note", ...box, text: "todo", color: "#ffec99" },
  mermaid: { id: "f", type: "mermaid", ...box, source: "graph TD" },
  frame: { id: "h", type: "frame", ...box, name: "Login", grids: [{ kind: "squares", step: 20, color: "#1e1e1e", opacity: 0.1 }] },
  image: { id: "g", type: "image", ...box, picture: `sha256-${"0".repeat(64)}` },
};
const all = Object.values(samples) as BoardObject[];

/** Which of a painter's methods drawing `o` calls. */
function drawn(o: BoardObject, withoutText = false): string[] {
  const calls: string[] = [];
  const painter: Painter = new Proxy({} as Painter, {
    get: (_, name) => (name === "faded" ? (_opacity: number, _box: unknown, draw: (p: Painter) => void) => draw(painter) : () => void calls.push(String(name))),
  });
  definitionOf(o).draw(painter, o, measure, withoutText);
  return calls;
}

describe("the definitions of the types", () => {
  it.each(all)("takes a $type from outside as it is, without fields it does not know", (o) => {
    expect(definitionNamed(o.type)?.check({ ...o, extra: 1 })).toEqual(o);
  });

  it.each(all)("moves a $type and its box alike", (o) => {
    const type = definitionOf(o);
    const before = type.bounds(o, measure);
    const moved = type.transform(o, { sx: 1, sy: 1, tx: 7, ty: -3 });
    expect(type.bounds(moved, measure)).toEqual({ ...before, x: before.x + 7, y: before.y - 3 });
    expect(type.distance(o, o.type === "text" ? 11 : 10, o.type === "text" ? 21 : 20, measure)).toBe(0);
  });

  it("finds a type only by its own name or the one it had in older versions", () => {
    expect(definitionNamed("rect")).toBe(definitionOf(samples.shape));
    expect(definitionNamed("arrow")).toBe(definitionOf(samples.connector));
    for (const name of ["toString", "constructor", "cloud", "", 7, undefined]) expect(definitionNamed(name)).toBeUndefined();
  });

  it("draws a see-through arrow with an open head in one stroke, without the slow second canvas", () => {
    const arrow = { id: "a", type: "connector", x1: 0, y1: 0, x2: 100, y2: 0, color: "#1971c280", width: 4, endHead: "arrow" } as const;
    const calls = (o: BoardObject): string[] => {
      const names: string[] = [];
      const painter = new Proxy({} as Painter, { get: (_, name) => () => void names.push(String(name)) });
      definitionOf(o).draw(painter, o, measure, false);
      return names;
    };
    expect(calls(arrow)).toEqual(["path"]);
    expect(calls({ ...arrow, endHead: "triangle" })).toEqual(["faded"]);
    expect(calls({ ...arrow, dash: "dashed" })).toEqual(["faded"]);
  });

  it("leaves the text out while it is being written", () => {
    expect(drawn(samples.shape)).toEqual(["path", "text"]);
    expect(drawn(samples.shape, true)).toEqual(["path"]);
    expect(drawn(samples.note)).toEqual(["paper", "text"]);
    expect(drawn(samples.note, true)).toEqual(["paper"]);
  });
});
