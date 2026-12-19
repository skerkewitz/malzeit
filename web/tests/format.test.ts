import { describe, expect, it } from "vitest";
import { FORMAT_VERSION, MAX_SOURCE, parseBoard, serializeBoard } from "../src/engine/format";
import type { BoardObject, LineObject } from "../src/engine/types";

const c = { color: "#1e1e1e", width: 3 };
const stroke: BoardObject = { id: "s", type: "stroke", points: [0, 0, 10, 10], ...c };
const line: BoardObject = { id: "l", type: "line", x1: 0, y1: 0, x2: 50, y2: 0, color: "#e03131", width: 6 };
const rect: BoardObject = { id: "r", type: "rect", x: 0, y: 0, w: 100, h: 50, ...c };
const ellipse: BoardObject = { id: "e", type: "ellipse", x: 200, y: 0, w: 100, h: 50, ...c };
const text: BoardObject = { id: "t", type: "text", x: 0, y: 100, text: "hello\nworld", size: 24, color: "#1971c2" };
const note: BoardObject = { id: "n", type: "note", x: 0, y: 200, w: 200, h: 200, text: "API", color: "#fcc2d7" };
const arrow: LineObject = { id: "a", type: "arrow", x1: 100, y1: 25, x2: 100, y2: 300, ...c, start: { id: "r", fx: 1, fy: 0.5 }, end: { id: "n", fx: 0.5, fy: 0.5 } };
const diagram: BoardObject = { id: "m", type: "mermaid", x: 300, y: 0, w: 240, h: 120, source: "flowchart LR\n  A --> B" };

describe("serializeBoard and parseBoard", () => {
  it("round-trip every object type in order, bindings included", () => {
    const all = [stroke, line, rect, ellipse, text, note, arrow, diagram];
    const text_ = serializeBoard(all);
    expect(JSON.parse(text_)).toMatchObject({ malzeit: FORMAT_VERSION });
    expect(parseBoard(text_)).toEqual({ objects: all });
  });

  it("read an empty board", () => {
    expect(parseBoard(serializeBoard([]))).toEqual({ objects: [] });
  });

  it("refuse what is not a malzeit board", () => {
    for (const t of ["\x89PNG\r\n", "", "[]", "null", '{"objects": []}', '{"malzeit": "1", "objects": []}', '{"malzeit": 1}', '{"malzeit": 0, "objects": []}']) {
      expect(parseBoard(t)).toEqual({ error: "not-malzeit" });
    }
  });

  it("refuse a newer version", () => {
    expect(parseBoard(JSON.stringify({ malzeit: FORMAT_VERSION + 1, objects: [rect] }))).toEqual({ error: "newer" });
  });

  it("refuse an object malzeit cannot draw, and two objects with one id", () => {
    expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [rect, { ...rect, id: "x", w: "big" }] }))).toEqual({ error: "invalid" });
    expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [rect, { ...ellipse, id: "r" }] }))).toEqual({ error: "invalid" });
  });

  it("refuse a diagram without a source, with a source too long, or without a size", () => {
    const { source: _, ...noSource } = diagram as Extract<BoardObject, { type: "mermaid" }>;
    for (const bad of [noSource, { ...diagram, source: 7 }, { ...diagram, source: "x".repeat(MAX_SOURCE + 1) }, { ...diagram, w: 0 }, { ...diagram, h: -1 }]) {
      expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [bad] }))).toEqual({ error: "invalid" });
    }
    expect(parseBoard(JSON.stringify({ malzeit: 1, objects: [{ ...diagram, source: "x".repeat(MAX_SOURCE) }] }))).not.toHaveProperty("error");
  });

  it("drop the bindings to objects that are not in the file", () => {
    const result = parseBoard(serializeBoard([rect, arrow]));
    if (!("objects" in result)) throw new Error("refused");
    const a = result.objects[1] as LineObject;
    expect(a.start).toEqual({ id: "r", fx: 1, fy: 0.5 });
    expect(a.end).toBeUndefined();
  });
});
