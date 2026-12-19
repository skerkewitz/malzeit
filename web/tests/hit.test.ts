import { describe, expect, it } from "vitest";
import { distanceToSegment, hits } from "../src/engine/hit";
import type { Measure } from "../src/engine/text";
import type { BoardObject } from "../src/engine/types";

// Every character is half as wide as the font size.
const measure: Measure = (line, size) => line.length * size * 0.5;
const base = { id: "x", color: "#000", width: 4 };

describe("distanceToSegment", () => {
  it("measures to the nearest point, also past the ends", () => {
    expect(distanceToSegment(5, 3, 0, 0, 10, 0)).toBe(3);
    expect(distanceToSegment(13, 4, 0, 0, 10, 0)).toBe(5);
    expect(distanceToSegment(3, 4, 0, 0, 0, 0)).toBe(5);
  });
});

describe("hits", () => {
  const reach = 6;

  it("touches a stroke within half its width plus the reach", () => {
    const stroke: BoardObject = { ...base, type: "stroke", points: [0, 0, 100, 0, 100, 100] };
    expect(hits(stroke, 50, 8, reach, measure)).toBe(true);
    expect(hits(stroke, 50, 8.1, reach, measure)).toBe(false);
    expect(hits(stroke, 108, 50, reach, measure)).toBe(true);
  });

  it("touches a dot", () => {
    const dot: BoardObject = { ...base, type: "stroke", points: [10, 10] };
    expect(hits(dot, 15, 10, reach, measure)).toBe(true);
    expect(hits(dot, 30, 10, reach, measure)).toBe(false);
  });

  it("touches a line", () => {
    const line: BoardObject = { ...base, type: "line", x1: 0, y1: 0, x2: 100, y2: 100 };
    expect(hits(line, 50, 50, reach, measure)).toBe(true);
    expect(hits(line, 50, 70, reach, measure)).toBe(false);
  });

  it("touches an arrow's head", () => {
    const arrow: BoardObject = { ...base, type: "arrow", x1: 0, y1: 0, x2: 100, y2: 0 };
    // The head lines are 20 long at 30 degrees: one ends near (82.7, -10).
    expect(hits(arrow, 83, -10, 1, measure)).toBe(true);
    expect(hits({ ...arrow, type: "line" }, 83, -10, 1, measure)).toBe(false);
  });

  it("touches a rectangle's outline but not its inside", () => {
    const rect: BoardObject = { ...base, type: "rect", x: 0, y: 0, w: 200, h: 100 };
    expect(hits(rect, 0, 50, reach, measure)).toBe(true);
    expect(hits(rect, 100, 104, reach, measure)).toBe(true);
    expect(hits(rect, 100, 50, reach, measure)).toBe(false);
  });

  it("touches an ellipse's outline but not its inside", () => {
    const ellipse: BoardObject = { ...base, type: "ellipse", x: 0, y: 0, w: 200, h: 100 };
    expect(hits(ellipse, 100, 0, reach, measure)).toBe(true);
    expect(hits(ellipse, 200, 50, reach, measure)).toBe(true);
    expect(hits(ellipse, 100, 50, reach, measure)).toBe(false);
    expect(hits(ellipse, 10, 10, reach, measure)).toBe(false);
  });

  it("touches a text inside its box and within the reach of it", () => {
    // Two lines of 24: the longest is 5 characters, so the box is 60 wide and 60 high.
    const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "hello\nhi", size: 24, color: "#000" };
    expect(hits(text, 30, 30, reach, measure)).toBe(true);
    expect(hits(text, 65, 30, reach, measure)).toBe(true);
    expect(hits(text, 67, 30, reach, measure)).toBe(false);
    expect(hits(text, 30, 67, reach, measure)).toBe(false);
  });

  it("touches a note anywhere inside it and within the reach of its edge", () => {
    const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
    expect(hits(note, 100, 100, reach, measure)).toBe(true);
    expect(hits(note, 205, 100, reach, measure)).toBe(true);
    expect(hits(note, 207, 100, reach, measure)).toBe(false);
    expect(hits(note, 100, 100, 0, measure)).toBe(true);
    expect(hits(note, 201, 100, 0, measure)).toBe(false);
  });

  it("touches a diagram anywhere inside it, like a note", () => {
    const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 0, w: 300, h: 100, source: "graph TD" };
    expect(hits(diagram, 150, 50, 0, measure)).toBe(true);
    expect(hits(diagram, 305, 50, reach, measure)).toBe(true);
    expect(hits(diagram, 307, 50, reach, measure)).toBe(false);
  });
});
