// What the rows of the inspector say (inspector spec, "One row for each property", "The order of the rows", "The value of a colour",
// "Only what is set shows in a value", "Settings of a mixed selection").
import { describe, expect, it } from "vitest";
import { DEFAULT_STYLE, type BoardObject, type ShapeObject } from "../src/engine";
import { inspectorRows, placeExtras, textsFollow } from "../src/ui/inspectorRows";
import { objectsStyle, toolStyle } from "../src/ui/styleChoice";
import { nearAccent } from "../src/ui/styleLists";

const RED = "#e03131";
const BLUE = "#1971c2";
const shape = (more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 100, color: RED, width: 3, font: "sans", ...more });
const arrow: BoardObject = { id: "a", type: "connector", x1: 0, y1: 0, x2: 9, y2: 0, color: RED, width: 3, endHead: "arrow", font: "sans", markdown: true };
const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "a", size: 26, color: RED, font: "sans" };
const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "a", color: "#ffec99", font: "sans" };
const stroke: BoardObject = { id: "p", type: "stroke", points: [0, 0, 9, 9], color: RED, width: 3 };

const rows = (...objects: BoardObject[]) => inspectorRows(objectsStyle(objects), objects);
const names = (...objects: BoardObject[]) => rows(...objects).map((r) => r.name);
const row = (name: string, ...objects: BoardObject[]) => rows(...objects).find((r) => r.name === name);
const value = (name: string, ...objects: BoardObject[]) => row(name, ...objects)?.value;
const ofTool = (tool: "pen" | "shape" | "arrow" | "text" | "note" | "select" | "highlighter", more = {}) => inspectorRows(toolStyle({ tool, ...DEFAULT_STYLE, ...more }), []);

describe("the rows and their order", () => {
  it("are those the objects have", () => {
    expect(names(shape({ text: "API" }))).toEqual(["Fill", "Outline", "Text", "Shape", "Corners", "Stroke", "Shadow", "Font", "Layout", "Format"]);
    expect(names(arrow)).toEqual(["Line", "Stroke", "Route", "Start", "End", "Font", "Format"]);
    expect(names(note)).toEqual(["Paper", "Font", "Format"]);
    expect(names(text)).toEqual(["Text", "Font", "Layout", "Format"]);
    expect(names(stroke)).toEqual(["Line", "Stroke"]);
    expect(names({ id: "f", type: "frame", x: 0, y: 0, w: 9, h: 9, name: "" })).toEqual(["Fill", "Outline", "Stroke"]);
    expect(names({ id: "i", type: "image", x: 0, y: 0, w: 9, h: 9, picture: "p" })).toEqual(["Shadow"]);
  });

  it("keep it for objects of several kinds, with the paper of the note beside the line", () => {
    expect(names(shape(), arrow, note)).toEqual(["Fill", "Line", "Paper", "Shape", "Corners", "Stroke", "Shadow", "Route", "Start", "End", "Font", "Layout", "Format"]);
    expect(names(shape(), text)[1]).toBe("Outline");
  });

  it("are the settings of new objects for a tool", () => {
    expect(ofTool("shape").map((r) => r.name)).toEqual(["Fill", "Outline", "Shape", "Stroke", "Shadow", "Font", "Format"]);
    expect(ofTool("arrow").map((r) => r.name)).toEqual(["Line", "Stroke", "Route", "Start", "End", "Font", "Format"]);
    expect(ofTool("pen").map((r) => r.name)).toEqual(["Line", "Stroke"]);
    expect(ofTool("note").map((r) => r.name)).toEqual(["Paper", "Font", "Format"]);
    expect(ofTool("text").map((r) => r.name)).toEqual(["Text", "Font", "Format"]);
    expect(ofTool("select")).toEqual([]);
    expect(ofTool("shape").find((r) => r.name === "Font")!.value).toBe("Sans 24");
    expect(ofTool("shape", { fill: BLUE, outline: "none" }).map((r) => `${r.name} ${r.value}`).slice(0, 3)).toEqual([`Fill ${BLUE}`, "Outline None", "Shape Rectangle"]);
  });
});

describe("the value of a colour", () => {
  it("is its hex value, with the opacity only when it is see-through", () => {
    const linear = { kind: "linear", from: [0.5, 0], to: [0.5, 1], stops: [[1, BLUE]] } as ShapeObject["gradient"];
    expect([{ fill: "#d0ebff" }, { fill: "#d0ebff80" }, { fill: "#d0ebff", gradient: linear! }, {}].map((more) => value("Fill", shape(more)))).toEqual(["#d0ebff", "#d0ebff80", "Linear", "None"]);
    expect(row("Fill", shape({ fill: "#d0ebff", gradient: linear! }))!.dots).toEqual([`linear-gradient(180deg, #d0ebff, ${BLUE})`]);
    expect(value("Outline", shape({ fill: BLUE, outline: "none" }))).toBe("None");
    expect(value("Text", shape({ text: "a" }))).toBe("As the outline");
    expect(value("Text", shape({ text: "a", textColor: "#ffffff" }))).toBe("#ffffff");
  });

  it("counts several and shows a dot of each", () => {
    expect(row("Outline", shape(), shape({ color: BLUE }))).toMatchObject({ value: "2 colours", dots: [RED, BLUE], says: `${RED}, ${BLUE}` });
    expect(row("Outline", shape(), shape({ fill: BLUE, outline: "none" }))).toMatchObject({ value: `${RED}, None`, dots: [RED, "none"] });
    expect(value("Fill", shape(), shape({ fill: BLUE }), shape({ fill: RED }))).toBe("3 values");
  });

  it("parts a mark from colours close to the accent", () => {
    expect([BLUE, RED, "#a5d8ff", "#1e1e1e"].map(nearAccent)).toEqual([true, false, false, false]);
  });

  it("says when texts take it from the outline or line", () => {
    expect(textsFollow([shape({ text: "a" })])).toBe(false);
    expect(textsFollow([text])).toBe(false);
    expect(textsFollow([text, shape()])).toBe(true);
    expect(textsFollow([arrow])).toBe(false);
    expect(textsFollow([{ ...arrow, endText: "1" } as BoardObject])).toBe(true);
  });
});

describe("the other values", () => {
  it("name what is set, and of several the values or their number", () => {
    expect(row("Stroke", shape({ width: 6, outline: "dashed" }))).toMatchObject({ value: "6", says: "6, dashed", line: { width: 6, dash: "dashed" } });
    expect(value("Stroke", { ...arrow, endHead: undefined, ends: "flat" } as unknown as BoardObject)).toBe("3, flat");
    expect(value("Stroke", shape({ width: 6 }), shape({ width: 2 }), arrow)).toBe("2, 3, 6");
    expect(value("Stroke", ...[1, 2, 3, 4].map((width) => shape({ width })))).toBe("4 widths");
    expect(value("Stroke", shape({ width: 6 }), shape({ fill: BLUE, outline: "none", width: 2 }))).toBe("6");
    expect(names(shape({ fill: BLUE, outline: "none" }))).not.toContain("Stroke");
  });

  it("name the weight and the letter spacing of a font only when they are set", () => {
    expect(value("Font", text)).toBe("Sans 26");
    expect(value("Font", { ...text, weight: "semibold", letterSpacing: 0.08 })).toBe("Sans 26, Semibold, 8%");
    expect(value("Font", note)).toBe("Sans");
    expect(value("Font", note, { ...text, font: "serif" })).toBe("2 fonts, 26");
    expect(value("Font", shape(), text)).toBe("Sans, 2 sizes");
    expect(value("Font", { ...note, font: undefined } as unknown as BoardObject)).toBe("System font");
  });

  it("name corners, arcs and layouts", () => {
    expect(value("Corners", shape())).toBe("0");
    expect(value("Corners", shape({ radius: 14 }))).toBe("14");
    expect(value("Corners", shape({ radius: [14, 14, 0, 0] }))).toBe("14, 14, 0, 0");
    expect(value("Corners", shape({ shape: "polygon", corners: [[0, 0], [1, 0], [0, 1]], smooth: [0, 1, 2] }))).toBe("Smooth");
    expect(value("Arc", shape({ shape: "arc" }))).toBe("225° to 135°");
    expect(value("Arc", shape({ shape: "arc", fill: BLUE, hole: 0.4 }))).toBe("225° to 135°, hole 40%");
    expect(value("Layout", shape())).toBe("Centred, shrinks");
    expect(value("Layout", shape({ textAlign: "left", fit: "grow" }))).toBe("Left, grows");
    expect(value("Layout", shape({ textAlign: "right" }))).toBe("Right, shrinks");
    expect([value("Layout", text), value("Layout", { ...text, w: 200 })]).toEqual(["Auto width", "200 wide"]);
  });

  it("name shapes, heads, shadows and the format", () => {
    expect(row("Shape", shape())).toMatchObject({ value: "Rectangle", icon: "rect" });
    expect(row("Shape", shape(), shape({ shape: "ellipse" }))!.icon).toBeUndefined();
    expect([row("Start", arrow), row("End", arrow)]).toMatchObject([{ value: "None" }, { value: "Arrow", icon: "endArrow" }]);
    expect(value("Shadow", shape({ shadow: { x: 0, y: 6, blur: 7, color: "#0000003d" } }))).toBe("Custom");
    expect(value("Shadow colour", shape({ shadow: { x: 0, y: 6, blur: 7, color: "#0000003d" } }))).toBe("#0000003d");
    expect(value("Format", note, { ...text, markdown: true })).toBe("Markdown, Plain");
    expect(value("Format", { ...note, text: "```\na\n```", markdown: true, cutCode: true })).toBe("Markdown, code cut off");
  });

  it("add the angle and the opacity to the position only when they are set", () => {
    expect(placeExtras(0, [1])).toEqual([]);
    expect(placeExtras(null, [])).toEqual([]);
    expect(placeExtras(30, [0.4])).toEqual(["30°", "40%"]);
    expect(placeExtras(null, [1, 0.4])).toEqual(["2 opacities"]);
  });
});
