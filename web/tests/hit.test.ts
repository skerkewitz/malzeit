import { describe, expect, it } from "vitest";
import { distanceToSegment } from "../src/engine/box";
import { hits, insideShape } from "../src/engine/hit";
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
    const line: BoardObject = { ...base, type: "connector", x1: 0, y1: 0, x2: 100, y2: 100 };
    expect(hits(line, 50, 50, reach, measure)).toBe(true);
    expect(hits(line, 50, 70, reach, measure)).toBe(false);
  });

  it("touches an arrow's head", () => {
    const arrow: BoardObject = { ...base, type: "connector", endHead: "arrow", x1: 0, y1: 0, x2: 100, y2: 0 };
    // The head lines are 20 long at 30 degrees: one ends near (82.7, -10).
    expect(hits(arrow, 83, -10, 1, measure)).toBe(true);
    const { endHead: _, ...line } = arrow;
    expect(hits(line, 83, -10, 1, measure)).toBe(false);
  });

  it("touches a rectangle's outline but not its inside", () => {
    const rect: BoardObject = { ...base, type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 100 };
    expect(hits(rect, 0, 50, reach, measure)).toBe(true);
    expect(hits(rect, 100, 104, reach, measure)).toBe(true);
    expect(hits(rect, 100, 50, reach, measure)).toBe(false);
  });

  it("touches an ellipse's outline but not its inside", () => {
    const ellipse: BoardObject = { ...base, type: "shape", shape: "ellipse", x: 0, y: 0, w: 200, h: 100 };
    expect(hits(ellipse, 100, 0, reach, measure)).toBe(true);
    expect(hits(ellipse, 200, 50, reach, measure)).toBe(true);
    expect(hits(ellipse, 100, 50, reach, measure)).toBe(false);
    expect(hits(ellipse, 10, 10, reach, measure)).toBe(false);
  });

  it("touches a filled diamond anywhere inside, an unfilled one only at its outline (eraser spec)", () => {
    const diamond: BoardObject = { ...base, type: "shape", shape: "diamond", x: 0, y: 0, w: 200, h: 100 };
    expect(hits(diamond, 100, 50, reach, measure)).toBe(false);
    expect(hits(diamond, 50, 25, reach, measure)).toBe(true);
    // The corner of the box lies outside the diamond.
    expect(hits(diamond, 5, 5, reach, measure)).toBe(false);
    const filled: BoardObject = { ...diamond, fill: "#d0ebff" };
    expect(hits(filled, 100, 50, reach, measure)).toBe(true);
    expect(hits(filled, 5, 5, reach, measure)).toBe(false);
  });

  it("touches a cylinder at the front of its top, also without a fill", () => {
    // 200 by 120: the top ellipse is 20 high on each side of y = 20, its front at y = 40.
    const cylinder: BoardObject = { ...base, type: "shape", shape: "cylinder", x: 0, y: 0, w: 200, h: 120 };
    expect(hits(cylinder, 100, 40, reach, measure)).toBe(true);
    expect(hits(cylinder, 100, 70, reach, measure)).toBe(false);
  });

  it("knows whether a point is inside a shape, filled or not", () => {
    const ellipse = { ...base, type: "shape" as const, shape: "ellipse" as const, x: 0, y: 0, w: 200, h: 100 };
    expect(insideShape(ellipse, 100, 50)).toBe(true);
    expect(insideShape(ellipse, 5, 5)).toBe(false);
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
