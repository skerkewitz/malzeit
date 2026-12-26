import { describe, expect, it } from "vitest";
import type { BoardObject } from "../src/engine/types";
import { barStyle, objectsStyle, toolStyle } from "../src/ui/styleChoice";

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
  it("offers line colours and widths, with what shapes and a text share, and the text's size", () => {
    expect(objectsStyle([rect, text])).toMatchObject({ kind: "line", color: red, widths: true, width: 3, texts: { size: 24 } });
    expect(objectsStyle([text])).toMatchObject({ kind: "line", color: red, widths: false, texts: { size: 24 } });
    expect(objectsStyle([text, { ...text, size: 16 }]).texts).toEqual({ size: null });
  });

  it("shows no width when the widths differ", () => {
    expect(objectsStyle([rect, thick])).toMatchObject({ kind: "line", color: red, width: null });
  });

  it("shows no colour when the colours differ", () => {
    expect(objectsStyle([rect, { ...text, color: black }]).color).toBeNull();
  });

  it("offers note colours for notes only", () => {
    expect(objectsStyle([note])).toMatchObject({ kind: "note", color: null, paper: { value: "#ffec99" }, width: null });
    expect(objectsStyle([note, pink]).paper).toEqual({ value: null });
  });

  it("shows whether the notes read Markdown, and nothing when they differ", () => {
    expect(objectsStyle([note]).markdown).toEqual({ on: false });
    expect(objectsStyle([{ ...note, markdown: true }]).markdown).toEqual({ on: true });
    expect(objectsStyle([{ id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 9, h: 9, color: red, width: 3, markdown: true }, { id: "t", type: "text", x: 0, y: 0, text: "a", size: 24, color: red }]).markdown).toEqual({ on: null });
    expect(objectsStyle([{ id: "s", type: "stroke", points: [0, 0], color: red, width: 3 }]).markdown).toBeNull();
    expect(objectsStyle([note, { ...pink, markdown: true }]).markdown).toEqual({ on: null });
  });

  it("offers line colours beside a diagram or an image, which keep their look", () => {
    expect(objectsStyle([rect, diagram])).toMatchObject({ kind: "line", color: red, width: 3 });
    expect(objectsStyle([image, thick])).toMatchObject({ kind: "line", color: red, width: 6 });
  });

  it("keeps the paper of a note and the line of a rectangle apart, and offers the quick bar neither", () => {
    expect(objectsStyle([note, rect])).toMatchObject({ kind: null, paper: { value: "#ffec99" }, color: red, widths: true, width: 3 });
    expect(barStyle([note, rect]).kind).toBeNull();
  });

  it("offers no colours for only diagrams and images, or nothing selected", () => {
    expect(objectsStyle([diagram]).kind).toBeNull();
    expect(objectsStyle([diagram, image]).kind).toBeNull();
    expect(objectsStyle([]).kind).toBeNull();
  });

  it("offers every other setting that one of the objects has (inspector spec, 'Settings of a mixed selection')", () => {
    const written: BoardObject = { ...rect, text: "API", textColor: "#ffffff", markdown: true, font: "sans" };
    const line: BoardObject = { id: "l", type: "connector", x1: 0, y1: 0, x2: 9, y2: 0, color: black, width: 3, endHead: "arrow" };
    expect(objectsStyle([note, written, text, line])).toMatchObject({
      markdown: { on: null },
      font: { value: null },
      texts: { size: null },
      textWidth: { value: "auto" },
      area: { fill: "none", outline: "solid" },
      shape: { kind: "rect", textColor: { value: "#ffffff" }, corners: [0, 0, 0, 0] },
      connector: { endHead: "arrow", route: "straight" },
    });
    expect(objectsStyle([{ ...note, font: "mono", markdown: true }, { ...text, font: "mono", markdown: true }])).toMatchObject({ font: { value: "mono" }, markdown: { on: true } });
    const code = "```\na\n```";
    expect(objectsStyle([{ ...note, text: code, markdown: true }, { ...written, text: code, cutCode: true }]).wrapCode).toEqual({ on: null });
  });

  it("tells the outline that those with one share, and that others have none (inspector spec, 'One row for each property')", () => {
    const dashed: BoardObject = { ...rect, fill: "#a5d8ff", outline: "dashed" };
    const none: BoardObject = { ...rect, fill: "#a5d8ff", outline: "none" };
    expect(objectsStyle([dashed, none]).area).toMatchObject({ outline: "dashed", edge: null });
    expect(objectsStyle([dashed, rect]).area).toMatchObject({ outline: null, edge: "plain" });
    expect(objectsStyle([none]).area).toMatchObject({ outline: "none", edge: "none" });
  });

  it("offers note colours beside a diagram or an image, but not in the quick bar", () => {
    for (const other of [diagram, image]) {
      expect(objectsStyle([note, other])).toMatchObject({ kind: "note", paper: { value: "#ffec99" } });
      expect(barStyle([note, other]).kind).toBeNull();
    }
    expect(barStyle([note]).kind).toBe("note");
    expect(barStyle([rect, diagram]).kind).toBe("line");
  });
});

describe("toolStyle (inspector spec, 'Style in the inspector')", () => {
  const style = { color: red, width: 6, highlightColor: "#faa2c1", highlightWidth: 16, textSize: 36, shapeTextSize: 64, connectorTextSize: 30, font: "serif", weight: "medium", letterSpacing: 0.1, noteColor: "#a5d8ff", noteMarkdown: false, textMarkdown: true, fill: null, gradient: null, outline: "solid", shadow: null, ends: "round", shapeKind: "rect", connector: { startHead: "none", endHead: "arrow", dash: "solid", route: "straight" } } as const;

  it("gives a drawing tool its line colour and width", () => {
    expect(toolStyle({ tool: "pen", ...style })).toMatchObject({ kind: "line", color: red, width: 6 });
    expect(toolStyle({ tool: "text", ...style })).toMatchObject({ kind: "line", widths: false, texts: { size: 36 } });
  });

  it("gives the highlighter its own colours, colour and width (highlighter spec)", () => {
    expect(toolStyle({ tool: "highlighter", ...style })).toMatchObject({ kind: "line", highlights: true, marks: true, colors: true, color: "#faa2c1", widths: true, width: 16 });
    expect(toolStyle({ tool: "pen", ...style }).highlights).toBe(false);
  });

  it("offers the highlighter's colours for its strokes alone", () => {
    const mark: BoardObject = { id: "m", type: "stroke", points: [0, 0, 9, 0], color: "#ffeb3b", width: 24, highlight: true };
    const pen: BoardObject = { id: "p", type: "stroke", points: [0, 0, 9, 0], color: red, width: 3 };
    expect(objectsStyle([mark, { ...mark, id: "n" }])).toMatchObject({ highlights: true, color: "#ffeb3b", width: 24 });
    expect(objectsStyle([mark, pen]).highlights).toBe(false);
    // Its widths only while nothing else at all is selected.
    expect(objectsStyle([mark, { ...mark, id: "n" }]).marks).toBe(true);
    for (const other of [pen, note, image]) expect(objectsStyle([mark, other]).marks).toBe(false);
    expect(objectsStyle([])).toMatchObject({ highlights: false, marks: false });
  });

  it("gives the note tool the note colour and no width", () => {
    expect(toolStyle({ tool: "note", ...style })).toMatchObject({ kind: "note", paper: { value: "#a5d8ff" }, width: null });
  });

  it("gives the note tool whether new notes read Markdown (formatted-text spec, 'Markdown switch')", () => {
    expect(toolStyle({ tool: "note", ...style }).markdown).toEqual({ on: false });
    expect(toolStyle({ tool: "note", ...style, noteMarkdown: true }).markdown).toEqual({ on: true });
  });

  it("gives each kind the size of its own text, and no fit or alignment for new shapes", () => {
    expect(toolStyle({ tool: "shape", ...style })).toMatchObject({ texts: null, shape: { textSize: 64, text: null } });
    for (const tool of ["line", "arrow"] as const) expect(toolStyle({ tool, ...style })).toMatchObject({ texts: { size: 30 }, shape: null });
    expect(toolStyle({ tool: "pen", ...style }).texts).toBeNull();
  });

  it("gives the font to what can hold text", () => {
    for (const tool of ["text", "note", "shape", "arrow"] as const) expect(toolStyle({ tool, ...style }).font).toEqual({ value: "serif" });
    expect(toolStyle({ tool: "pen", ...style }).font).toBeNull();
  });

  it("gives select, lasso and eraser nothing", () => {
    for (const tool of ["select", "lasso", "eraser"] as const) expect(toolStyle({ tool, ...style }).kind).toBeNull();
  });
});

describe("connectors in the quick bar and the inspector (quick-bar and inspector specs)", () => {
  const straight: BoardObject = { id: "s", type: "connector", x1: 0, y1: 0, x2: 10, y2: 0, color: red, width: 3, endHead: "arrow" };
  const curved: BoardObject = { ...straight, id: "c", route: "curve", bend: 4 };
  const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 10, h: 10, color: red, width: 3 };

  it("shows the heads, dash and route the connectors share, and offers the menus only for connectors alone", () => {
    expect(objectsStyle([straight, curved])).toMatchObject({ kind: "line", onlyConnectors: true, connector: { startHead: "none", endHead: "arrow", dash: "solid", route: null } });
    expect(objectsStyle([straight, rect])).toMatchObject({ onlyConnectors: false, connector: { endHead: "arrow" } });
    expect(objectsStyle([rect]).connector).toBeNull();
  });

  it("offers where a stuck end stops, only for ends that stick to an object that is there and no frame (inspector spec)", () => {
    const find = (id: string): BoardObject | undefined => (id === "r" ? rect : id === "f" ? { id, type: "frame", x: 0, y: 0, w: 9, h: 9, name: "F" } : undefined);
    const to = (id: string, exact: boolean): BoardObject => ({ ...straight, end: { id, fx: 0.5, fy: 0.2, ...(exact && { exact: true }) } });
    const choice = (...objects: BoardObject[]) => objectsStyle(objects, find).connector;
    expect(choice(to("r", false))).toMatchObject({ endExact: { on: false } });
    expect(choice(to("r", true), curved)).toMatchObject({ endExact: { on: true } });
    expect(choice(to("r", true), to("r", false))).toMatchObject({ endExact: { on: null } });
    for (const o of [straight, to("f", false), to("gone", false)]) expect(choice(o)).not.toHaveProperty("endExact");
    expect(choice(to("r", true))).not.toHaveProperty("startExact");
  });

  it("shows the style of new connectors for the connector tool", () => {
    const style = { color: red, width: 3, highlightColor: "#ffeb3b", highlightWidth: 24, textSize: 24, shapeTextSize: 24, connectorTextSize: 16, font: "sans", weight: "regular", letterSpacing: 0, noteColor: "#ffec99", noteMarkdown: true, textMarkdown: false, fill: null, gradient: null, outline: "solid", shadow: null, ends: "round", shapeKind: "rect", connector: { startHead: "none", endHead: "none", dash: "dashed", route: "elbow" } } as const;
    expect(toolStyle({ tool: "line", ...style })).toMatchObject({ onlyConnectors: true, connector: { endHead: "none", dash: "dashed", route: "elbow" } });
    expect(toolStyle({ tool: "pen", ...style }).connector).toBeNull();
  });

  it("shows the size that shapes share with the texts and connectors selected with them", () => {
    const box: BoardObject = { id: "b", type: "shape", shape: "rect", x: 0, y: 0, w: 9, h: 9, color: red, width: 3 };
    expect(objectsStyle([box, text]).shape?.textSize).toBe(24);
    expect(objectsStyle([box, { ...text, size: 64 }]).shape?.textSize).toBeNull();
    expect(objectsStyle([box, straight]).shape?.textSize).toBeNull();
  });

  it("shows the size and Markdown of connectors' texts, 16 without one of their own", () => {
    const large: BoardObject = { ...straight, id: "g", textSize: 36, markdown: true };
    expect(objectsStyle([straight])).toMatchObject({ texts: { size: 16 }, markdown: { on: false } });
    expect(objectsStyle([large])).toMatchObject({ texts: { size: 36 }, markdown: { on: true } });
    expect(objectsStyle([straight, large])).toMatchObject({ texts: { size: null }, markdown: { on: null } });
  });
});

describe("what the inspector's rows need (inspector spec, 'The order of the rows')", () => {
  const stroke: BoardObject = { id: "s", type: "stroke", points: [0, 0, 9, 9], color: red, width: 3 };

  it("tells whether lines are among the objects or are what the tool draws", () => {
    expect(objectsStyle([rect, stroke]).lines).toBe(true);
    expect(objectsStyle([rect, text, image]).lines).toBe(false);
  });

  it("shares Keep proportions, also where no style is offered, with texts and diagrams always on", () => {
    expect(objectsStyle([note, { ...rect, keepRatio: true }])).toMatchObject({ kind: null, keepRatio: { on: null, always: false } });
    expect(objectsStyle([{ ...image, keepRatio: true }, stroke]).keepRatio).toEqual({ on: true, always: false });
    expect(objectsStyle([stroke, text]).keepRatio).toEqual({ on: true, always: true });
    expect(objectsStyle([rect, text]).keepRatio).toEqual({ on: null, always: false });
    expect(objectsStyle([stroke]).keepRatio).toBeNull();
  });
});
