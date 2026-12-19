import { describe, expect, it } from "vitest";
import type { BoardObject } from "../src/engine/types";
import { objectsStyle, toolStyle } from "../src/ui/styleChoice";

const red = "#e03131";
const black = "#1e1e1e";
const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 50, width: 3, color: red };
const thick: BoardObject = { id: "e", type: "shape", shape: "ellipse", x: 0, y: 0, w: 100, h: 50, width: 6, color: red };
const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "API", size: 24, color: red };
const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
const pink: BoardObject = { id: "p", type: "note", x: 0, y: 0, w: 200, h: 200, text: "", color: "#fcc2d7" };
const image: BoardObject = { id: "i", type: "image", x: 0, y: 0, w: 100, h: 50, picture: "sha256-00" };
const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 0, w: 100, h: 50, source: "flowchart LR\nA-->B" };

describe("objectsStyle (quick-bar spec, 'What the quick bar holds')", () => {
  it("offers line colours and widths, with what shapes and a text share", () => {
    expect(objectsStyle([rect, text])).toMatchObject({ kind: "line", color: red, width: 3 });
  });

  it("shows no width when the widths differ", () => {
    expect(objectsStyle([rect, thick])).toMatchObject({ kind: "line", color: red, width: null });
  });

  it("shows no colour when the colours differ", () => {
    expect(objectsStyle([rect, { ...text, color: black }]).color).toBeNull();
  });

  it("offers note colours for notes only", () => {
    expect(objectsStyle([note])).toMatchObject({ kind: "note", color: "#ffec99", width: null });
    expect(objectsStyle([note, pink]).color).toBeNull();
  });

  it("offers line colours beside a diagram or an image, which keep their look", () => {
    expect(objectsStyle([rect, diagram])).toMatchObject({ kind: "line", color: red, width: 3 });
    expect(objectsStyle([image, thick])).toMatchObject({ kind: "line", color: red, width: 6 });
  });

  it("offers nothing for a note and a rectangle, only diagrams and images, or nothing selected", () => {
    expect(objectsStyle([note, rect]).kind).toBeNull();
    expect(objectsStyle([note, diagram]).kind).toBeNull();
    expect(objectsStyle([diagram]).kind).toBeNull();
    expect(objectsStyle([diagram, image]).kind).toBeNull();
    expect(objectsStyle([]).kind).toBeNull();
  });
});

describe("toolStyle (inspector spec, 'Style in the inspector')", () => {
  const style = { color: red, width: 6, noteColor: "#a5d8ff", fill: null, outline: "solid", shapeKind: "rect" } as const;

  it("gives a drawing tool its line colour and width", () => {
    expect(toolStyle({ tool: "pen", ...style })).toMatchObject({ kind: "line", color: red, width: 6 });
    expect(toolStyle({ tool: "text", ...style }).kind).toBe("line");
  });

  it("gives the note tool the note colour and no width", () => {
    expect(toolStyle({ tool: "note", ...style })).toMatchObject({ kind: "note", color: "#a5d8ff", width: null });
  });

  it("gives select, lasso and eraser nothing", () => {
    for (const tool of ["select", "lasso", "eraser"] as const) expect(toolStyle({ tool, ...style }).kind).toBeNull();
  });
});
