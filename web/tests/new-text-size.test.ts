// The text size of new shapes and connectors, on the ways to one that are not a drag with their tool
// (drawing-style spec, "A text size for each kind").
import { describe, expect, it } from "vitest";
import type { Recognized } from "../src/engine/recognize";
import { DEFAULT_STYLE, newTextOn, type Style } from "../src/engine/style";
import { shapeObject } from "../src/engine/tidy";
import { addedAt } from "../src/engine/tools/dots";
import type { NoteObject, ShapeObject } from "../src/engine/types";
import { measure } from "./fakeToolContext";

const style: Style = { ...DEFAULT_STYLE, textSize: 96, shapeTextSize: 36, connectorTextSize: 20 };

describe("the text size of new objects", () => {
  it("is left out where it is the usual one", () => {
    for (const type of ["shape", "connector"] as const) expect(newTextOn(type, DEFAULT_STYLE)).toEqual({ markdown: true, font: "sans" });
    // Each kind has its own usual size.
    expect(newTextOn("shape", { ...DEFAULT_STYLE, shapeTextSize: 16 }).textSize).toBe(16);
    expect(newTextOn("connector", { ...DEFAULT_STYLE, connectorTextSize: 24 }).textSize).toBe(24);
  });

  it("goes to what a stroke becomes", () => {
    const made = (shape: Recognized) => shapeObject(shape, "new", "#1e1e1e", 3, (type) => newTextOn(type, style));
    expect(made({ type: "rect", x: 0, y: 0, w: 10, h: 10 })).toMatchObject({ type: "shape", textSize: 36 });
    expect(made({ type: "arrow", x1: 0, y1: 0, x2: 10, y2: 0 })).toMatchObject({ type: "connector", textSize: 20 });
    expect(made({ type: "corners", points: [[0, 0], [10, 0], [10, 10]] })).toMatchObject({ type: "connector", textSize: 20 });
  });

  it("goes to a shape at the end of an arrow from a note, and not to one from a shape, which looks like that", () => {
    const [from, to] = [{ x: 0, y: 0 }, { x: 500, y: 0 }];
    const note: NoteObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
    const box: ShapeObject = { id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 100, color: "#1e1e1e", width: 3, textSize: 64 };
    expect(addedAt("ellipse", note, from, to, style, measure).object).toMatchObject({ type: "shape", textSize: 36 });
    expect(addedAt("ellipse", box, from, to, style, measure).object).toMatchObject({ type: "shape", textSize: 64 });
    expect(addedAt("text", note, from, to, style, measure).object).toMatchObject({ type: "text", size: 96 });
  });
});
