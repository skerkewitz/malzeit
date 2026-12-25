// Copying a style and pasting it onto others (copy-style spec), without a browser.
import { describe, expect, it } from "vitest";
import { differences, hasStyle, pasteStyle, styleOf, type CopiedStyle, type StyleAttribute } from "../src/engine/copiedStyle";
import type { BoardObject, ConnectorObject, MermaidObject, NoteObject, ShapeObject, TextObject } from "../src/engine/types";
import { measure } from "./fakeToolContext";

const shape = (props: Partial<ShapeObject> = {}): ShapeObject => ({ id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 60, color: "#1e1e1e", width: 3, ...props });
const line = (props: Partial<ConnectorObject> = {}): ConnectorObject => ({ id: "c", type: "connector", x1: 0, y1: 0, x2: 200, y2: 0, color: "#1e1e1e", width: 3, ...props });
const text = (props: Partial<TextObject> = {}): TextObject => ({ id: "t", type: "text", x: 0, y: 0, text: "hello", size: 20, color: "#1e1e1e", ...props });
const note: NoteObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "hi", color: "#a5d8ff" };
const stroke = { id: "p", type: "stroke", points: [0, 0, 10, 10], color: "#2f9e44", width: 8 } as BoardObject;
const diagram: MermaidObject = { id: "d", type: "mermaid", x: 0, y: 0, w: 100, h: 60, source: "graph" };
const image = { id: "i", type: "image", x: 0, y: 0, w: 80, h: 40, picture: "p" } as BoardObject;

/** `target` after a paste of the style of `source`. */
function pasted(source: BoardObject, target: BoardObject, only?: StyleAttribute[]): BoardObject {
  const op = pasteStyle([target], new Set([target.id]), styleOf([source])!, context, only);
  return op?.kind === "update" ? op.items[0].after : target;
}

/** A diagram in another look is drawn half as large again here. */
const context = { measure, resized: (_: MermaidObject, after: MermaidObject) => ({ ...after, w: 150 }) };

describe("styleOf", () => {
  it("holds the attributes an object has, defaults included", () => {
    expect(styleOf([line({ endHead: "arrow" })])).toEqual({ color: "#1e1e1e", width: 3, dash: "solid", startHead: "none", endHead: "arrow", route: "straight", ends: "round", textSize: expect.any(Number), font: null });
    expect(styleOf([shape({ radius: 8, outline: "dotted" })])).toEqual({ color: "#1e1e1e", width: 3, dash: "dotted", fill: null, gradient: null, corners: [8, 8, 8, 8], shadow: null, textSize: expect.any(Number), font: null, weight: "regular", letterSpacing: 0, textColor: null });
    expect(styleOf([shape({ shape: "ellipse" })])).not.toHaveProperty("corners");
    expect(styleOf([note])).toEqual({ noteColor: "#a5d8ff", font: null });
    expect(styleOf([stroke])).toEqual({ color: "#2f9e44", width: 8 });
    expect(styleOf([text()])).toEqual({ color: "#1e1e1e", textSize: 20, font: null, weight: "regular", letterSpacing: 0 });
    expect(styleOf([diagram])).toEqual({ look: "plain" });
  });

  it("is null for what has no style, and holds what several share", () => {
    expect(styleOf([image])).toBeNull();
    expect([hasStyle(image), hasStyle(note), hasStyle(diagram)]).toEqual([false, true, true]);
    expect(styleOf([])).toBeNull();
    expect(styleOf([stroke, { ...stroke, id: "q", color: "#e03131" } as BoardObject])).toEqual({ width: 8 });
    expect(styleOf([note, stroke, image])).toEqual({ noteColor: "#a5d8ff", font: null, color: "#2f9e44", width: 8 });
  });
});

describe("the opacity in a style", () => {
  const faded = { ...image, opacity: 0.4 } as BoardObject;
  const group = [shape({ groups: ["g"], groupOpacity: { g: 0.4 } }), shape({ id: "s2", groups: ["g"], groupOpacity: { g: 0.4 } })];

  it("is what the selection has as a whole, and an image has a style only by it", () => {
    expect(styleOf([image], [1])).toBeNull();
    expect(styleOf([faded], [0.4])).toEqual({ opacity: 0.4 });
    expect([hasStyle(image), hasStyle(faded)]).toEqual([false, true]);
    expect(styleOf([stroke], [1])).toEqual({ color: "#2f9e44", width: 8, opacity: 1 });
    expect(styleOf([stroke, faded], [1, 0.4])).not.toHaveProperty("opacity");
  });

  it("goes to a group as the group's, and can be left out", () => {
    const style: CopiedStyle = { color: "#e03131", opacity: 0.7 };
    const paste = (only?: StyleAttribute[]) => {
      const op = pasteStyle(group, new Set(["s", "s2"]), style, context, only);
      return op?.kind === "update" ? op.items.map(({ after }) => after) : null;
    };
    expect(paste()).toEqual(group.map((o) => ({ ...o, color: "#e03131", groupOpacity: { g: 0.7 } })));
    expect(paste(["color"])).toEqual(group.map((o) => ({ ...o, color: "#e03131" })));
    expect(paste(["opacity"])).toEqual(group.map((o) => ({ ...o, groupOpacity: { g: 0.7 } })));
  });

  it("is listed when it changes something, and does not fit by itself when it is the same", () => {
    expect(differences([image], new Set(["i"]), { opacity: 0.4 })).toEqual({ fits: true, changes: [{ name: "opacity", from: 1, to: 0.4 }] });
    expect(differences([image], new Set(["i"]), { color: "#e03131", opacity: 1 })).toEqual({ fits: false, changes: [] });
  });
});

describe("pasteStyle", () => {
  it("maps a connector's line style to a shape's outline and back", () => {
    expect(pasted(line({ dash: "dashed", color: "#e03131" }), shape({ fill: "#a5d8ff" }))).toEqual(shape({ outline: "dashed", color: "#e03131", fill: "#a5d8ff", textSize: expect.any(Number) }));
    expect(pasted(shape({ outline: "dotted", fill: "#a5d8ff" }), line())).toEqual(line({ dash: "dotted", textSize: expect.any(Number) }));
  });

  it("takes defaults: no fill, no head, solid", () => {
    expect(pasted(shape(), shape({ id: "x", fill: "#a5d8ff", outline: "dashed" }))).toEqual(shape({ id: "x" }));
    expect(pasted(line(), line({ id: "x", endHead: "arrow", dash: "dotted" }))).toEqual(line({ id: "x", endHead: "none" }));
  });

  it("keeps the place, the text, the bindings and what is no part of the look", () => {
    const target = line({ id: "x", text: "calls", markdown: true, start: { id: "a", fx: 1, fy: 0.5 } });
    expect(pasted(line({ color: "#e03131", text: "no" }), target)).toEqual({ ...target, color: "#e03131" });
  });

  it("takes a text's size as it is, also one that is none of the choices", () => {
    expect(pasted(text({ size: 33 }), text({ id: "x" }))).toEqual(text({ id: "x", size: 33 }));
    // The system's font, which an object without one has, is pasted as well.
    expect(pasted(text({ font: "serif" }), text({ id: "x" }))).toEqual(text({ id: "x", font: "serif" }));
    expect(pasted(text(), text({ id: "x", font: "hand" }))).toEqual(text({ id: "x" }));
    expect(pasted(text({ size: 33 }), shape())).toMatchObject({ textSize: 33 });
  });

  it("takes the width of a text only for one that has a width", () => {
    expect(pasted(text({ w: 200 }), text({ id: "x", w: 300 }))).toEqual(text({ id: "x", w: 200 }));
    expect(pasted(text({ size: 33, w: 200 }), text({ id: "x" }))).toEqual(text({ id: "x", size: 33 }));
    expect(pasted(text({ size: 33 }), text({ id: "x", w: 300 }))).toEqual(text({ id: "x", size: 33, w: 300 }));
  });

  it("takes the colour of a shape's text, and that it has none", () => {
    expect(pasted(shape({ textColor: "#ffffff" }), shape({ id: "x" }))).toEqual(shape({ id: "x", textColor: "#ffffff" }));
    expect(pasted(shape(), shape({ id: "x", textColor: "#ffffff" }))).toEqual(shape({ id: "x" }));
    expect(pasted(shape({ textColor: "#ffffff" }), text())).not.toHaveProperty("textColor");
  });

  it("gives round corners to plain rectangles, and never takes a meaning away", () => {
    const round = shape({ radius: [4, 0, 4, 0] });
    expect(pasted(round, shape({ id: "x" }))).toMatchObject({ radius: [4, 0, 4, 0] });
    const system = shape({ id: "x", meaning: "system" });
    const after = pasted({ ...round, color: "#e03131" }, system);
    expect(after).toMatchObject({ meaning: "system", color: "#e03131" });
    expect(after).not.toHaveProperty("radius");
  });

  it("changes only the attributes asked for, and no locked object", () => {
    expect(pasted(line({ color: "#e03131", width: 6 }), shape(), ["color"])).toEqual(shape({ color: "#e03131" }));
    expect(pasteStyle([shape({ locked: true })], new Set(["s"]), { color: "#e03131" }, context)).toBeNull();
  });

  it("takes the look of a diagram, with the size that gives it, and Plain too", () => {
    const board: MermaidObject = { ...diagram, look: "board" };
    expect(pasted(board, diagram)).toEqual({ ...board, w: 150 });
    expect(pasted(diagram, board)).toEqual({ ...diagram, w: 150 });
    expect(pasted(board, { ...board, id: "e" })).toEqual({ ...board, id: "e" });
    expect(pasted(board, shape())).toEqual(shape());
  });

  it("does nothing where nothing fits or changes", () => {
    expect(pasteStyle([line()], new Set(["c"]), styleOf([note])!, context)).toBeNull();
    expect(pasteStyle([line()], new Set(["c"]), styleOf([line()])!, context)).toBeNull();
  });

  it("lets a shape that grows grow with its text", () => {
    const small = shape({ fit: "grow", text: "a long text that runs over several lines", h: 40, w: 100 });
    expect((pasted(text({ size: 60 }), small) as ShapeObject).h).toBeGreaterThan(40);
  });
});

describe("differences", () => {
  const style: CopiedStyle = { color: "#e03131", width: 6, fill: null };

  it("lists what would change, with mixed for objects that differ", () => {
    const board = [shape({ id: "a", width: 6 }), shape({ id: "b", width: 6, color: "#1971c2" })];
    expect(differences(board, new Set(["a", "b"]), style)).toEqual({ fits: true, changes: [{ name: "color", from: "mixed", to: "#e03131" }] });
    expect(differences([shape({ fill: "#a5d8ff" })], new Set(["s"]), { fill: null })).toEqual({ fits: true, changes: [{ name: "fill", from: "#a5d8ff", to: null }] });
  });

  it("tells what does not fit from what is alike", () => {
    expect(differences([note], new Set(["n"]), style)).toEqual({ fits: false, changes: [] });
    expect(differences([shape({ color: "#e03131", width: 6 })], new Set(["s"]), style)).toEqual({ fits: true, changes: [] });
  });
});
