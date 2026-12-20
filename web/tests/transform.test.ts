import { describe, expect, it } from "vitest";
import type { Measure } from "../src/engine/text";
import { bounds, boundsOf, insideBox, insideLoop, pointInLoop, scalingAbout, transform, translation } from "../src/engine/transform";
import type { BoardObject } from "../src/engine/types";

// Every character is half as wide as the font size.
const measure: Measure = (line, size) => line.length * size * 0.5;
const c = { color: "#1e1e1e" };
const stroke: BoardObject = { id: "s", type: "stroke", points: [10, 10, 50, 30, 20, 60], width: 3, ...c };
const line: BoardObject = { id: "l", type: "connector", x1: 100, y1: 0, x2: 0, y2: 50, width: 3, ...c };
const arrow: BoardObject = { id: "a", type: "connector", endHead: "arrow", x1: 0, y1: 0, x2: 100, y2: 0, width: 4, ...c };
const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 10, y: 20, w: 100, h: 50, width: 3, ...c };
const ellipse: BoardObject = { id: "e", type: "shape", shape: "ellipse", x: 0, y: 0, w: 200, h: 100, width: 3, ...c };
const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "hello", size: 24, ...c };
const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 300, w: 300, h: 100, source: "graph TD" };

describe("bounds", () => {
  it("is the box of a stroke's and a line's points", () => {
    expect(bounds(stroke, measure)).toEqual({ x: 10, y: 10, w: 40, h: 50 });
    expect(bounds(line, measure)).toEqual({ x: 0, y: 0, w: 100, h: 50 });
  });

  it("includes an arrow's head", () => {
    // Head lines 20 long at 30 degrees: they reach 10 above and below the shaft.
    const box = bounds(arrow, measure);
    expect(box.y).toBeCloseTo(-10);
    expect(box.h).toBeCloseTo(20);
  });

  it("is the box itself for rectangles, ellipses and notes, and the text box for text", () => {
    expect(bounds(rect, measure)).toEqual({ x: 10, y: 20, w: 100, h: 50 });
    expect(bounds(ellipse, measure)).toEqual({ x: 0, y: 0, w: 200, h: 100 });
    expect(bounds(note, measure)).toEqual({ x: 0, y: 0, w: 200, h: 200 });
    expect(bounds(text, measure)).toEqual({ x: 0, y: 0, w: 60, h: 30 });
    expect(bounds(diagram, measure)).toEqual({ x: 0, y: 300, w: 300, h: 100 });
  });

  it("covers several objects", () => {
    expect(boundsOf([rect, stroke], measure)).toEqual({ x: 10, y: 10, w: 100, h: 60 });
    expect(boundsOf([], measure)).toBeNull();
  });
});

describe("insideBox", () => {
  it("needs the whole object inside", () => {
    expect(insideBox(rect, { x: 0, y: 0, w: 120, h: 80 }, measure)).toBe(true);
    expect(insideBox(rect, { x: 0, y: 0, w: 60, h: 80 }, measure)).toBe(false);
    expect(insideBox(stroke, { x: 0, y: 0, w: 60, h: 60 }, measure)).toBe(true);
    expect(insideBox(stroke, { x: 0, y: 0, w: 60, h: 55 }, measure)).toBe(false);
  });

  it("uses the outline of an ellipse, not its box", () => {
    // The ellipse's box corners lie outside this box, its outline does not.
    expect(insideBox(ellipse, { x: -1, y: -1, w: 202, h: 102 }, measure)).toBe(true);
  });

  it("uses the text's box", () => {
    expect(insideBox(text, { x: -1, y: -1, w: 62, h: 32 }, measure)).toBe(true);
    expect(insideBox(text, { x: -1, y: -1, w: 50, h: 32 }, measure)).toBe(false);
  });
});

describe("lasso", () => {
  const square = [0, 0, 100, 0, 100, 100, 0, 100];

  it("tests points with even-odd", () => {
    expect(pointInLoop(50, 50, square)).toBe(true);
    expect(pointInLoop(150, 50, square)).toBe(false);
    // A U shape: the gap between its arms is outside.
    const u = [0, 0, 30, 0, 30, 70, 70, 70, 70, 0, 100, 0, 100, 100, 0, 100];
    expect(pointInLoop(50, 30, u)).toBe(false);
    expect(pointInLoop(15, 30, u)).toBe(true);
  });

  it("needs the whole object inside the loop", () => {
    expect(insideLoop({ ...stroke, points: [10, 10, 90, 90] }, square, measure)).toBe(true);
    expect(insideLoop({ ...stroke, points: [10, 10, 190, 90] }, square, measure)).toBe(false);
    expect(insideLoop(stroke, [0, 0, 100, 0], measure)).toBe(false);
  });
});

describe("transform", () => {
  it("moves every type", () => {
    const t = translation(5, -5);
    expect(transform(stroke, t)).toMatchObject({ points: [15, 5, 55, 25, 25, 55] });
    expect(transform(line, t)).toMatchObject({ x1: 105, y1: -5, x2: 5, y2: 45 });
    expect(transform(rect, t)).toMatchObject({ x: 15, y: 15, w: 100, h: 50 });
    expect(transform(text, t)).toMatchObject({ x: 5, y: -5, size: 24 });
    expect(transform(note, t)).toMatchObject({ x: 5, y: -5, w: 200, h: 200 });
    expect(transform(diagram, t)).toEqual({ ...diagram, x: 5, y: 295 });
  });

  it("scales a diagram's box and keeps its source", () => {
    expect(transform(diagram, scalingAbout(0, 300, 2, 2))).toEqual({ ...diagram, w: 600, h: 200 });
  });

  it("scales about a point and keeps line widths", () => {
    const t = scalingAbout(10, 20, 2, 3);
    expect(transform(rect, t)).toEqual({ ...rect, x: 10, y: 20, w: 200, h: 150 });
    expect(transform(stroke, t)).toMatchObject({ points: [10, -10, 90, 50, 30, 140], width: 3 });
    expect(transform(arrow, t)).toMatchObject({ width: 4 });
    expect(transform(ellipse, t)).toMatchObject({ w: 400, h: 300, width: 3 });
  });

  it("scales a text's size", () => {
    expect(transform(text, scalingAbout(0, 0, 2, 2))).toMatchObject({ size: 48, x: 0, y: 0 });
  });

  it("leaves the original alone", () => {
    transform(rect, translation(1, 1));
    expect(rect).toMatchObject({ x: 10, y: 20 });
  });
});
