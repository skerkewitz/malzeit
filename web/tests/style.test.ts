import { describe, expect, it } from "vitest";
import { COLORS, DEFAULT_STYLE, headsFor, NOTE_COLORS, reconnected, realigned, recoloured, refilled, refitted, remarked, reoutlined, repapered, reradiused, reshaped, retextSized, rewidened, rewritten, LINE_WIDTHS, MARK_WIDTHS, widthOf } from "../src/engine/style";
import type { BoardObject } from "../src/engine/types";

describe("style", () => {
  it("has the six colours of the spec", () => {
    expect(COLORS.map((c) => c.value)).toEqual(["#1e1e1e", "#e03131", "#1971c2", "#2f9e44", "#f08c00", "#868e96"]);
  });

  it("has the ten width stops of the spec, the three widths of before among them", () => {
    expect(LINE_WIDTHS.stops).toEqual([1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24]);
  });

  it("takes any width between 0.5 and 50, to a tenth", () => {
    expect([0.1, 0.5, 2.345, 49.99, 80].map((w) => widthOf(w))).toEqual([0.5, 0.5, 2.3, 50, 50]);
    expect([NaN, Infinity].map((w) => widthOf(w))).toEqual([null, null]);
  });

  it("has the six note colours of the spec, yellow first", () => {
    expect(NOTE_COLORS.map((c) => c.value)).toEqual(["#ffec99", "#ffd8a8", "#fcc2d7", "#d0bfff", "#a5d8ff", "#b2f2bb"]);
  });

  it("starts with black, medium and a yellow note that reads Markdown", () => {
    expect(DEFAULT_STYLE).toEqual({ textSize: 24, shapeTextSize: 24, connectorTextSize: 16, font: "sans", weight: "regular", letterSpacing: 0, color: "#1e1e1e", width: 3, highlightColor: "#ffeb3b", highlightWidth: 30, noteColor: "#ffec99", noteMarkdown: true, textMarkdown: true, fill: null, gradient: null, outline: "solid", shadow: null, ends: "round", shapeKind: "rect", connector: { startHead: "none", endHead: "arrow", dash: "solid", route: "straight" }, connectorKind: "arrow" });
  });

});

describe("remarked (formatted-text spec, 'Markdown switch')", () => {
  const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "**a**", color: "#ffec99" };

  it("turns Markdown on and off for notes, leaving the property out when off", () => {
    expect(remarked(note, true)).toEqual({ ...note, markdown: true });
    expect(remarked({ ...note, markdown: true }, false)).toEqual(note);
    expect(remarked(note, false)).toBe(note);
  });

  it("turns it on and off for texts and shapes too, and leaves everything else as it is", () => {
    const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "a", size: 24, color: "#1e1e1e" };
    const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 10, h: 10, width: 3, color: "#1e1e1e" };
    for (const o of [text, rect]) {
      expect(remarked(o, true)).toEqual({ ...o, markdown: true });
      expect(remarked({ ...o, markdown: true } as BoardObject, false)).toEqual(o);
    }
    const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 0, w: 10, h: 10, source: "a" };
    expect(remarked(diagram, true)).toBe(diagram);
  });
});

describe("rewritten (shape-text spec, 'Text colour')", () => {
  const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 10, h: 10, width: 3, color: "#1e1e1e" };

  it("gives the text of a shape a colour, leaving the property out for that of the outline", () => {
    const white = { ...rect, textColor: "#ffffff" } as BoardObject;
    expect(rewritten(rect, "#ffffff")).toEqual(white);
    expect(recoloured(white, "#e03131")).toEqual({ ...white, color: "#e03131" });
    expect(rewritten(white, null)).toEqual(rect);
  });

  it("leaves other objects as they are, and shapes for what is no colour", () => {
    const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "a", size: 24, color: "#1e1e1e" };
    expect(rewritten(text, "#ffffff")).toBe(text);
    expect(rewritten(rect, "white")).toBe(rect);
  });
});

describe("realigned (shape-text spec, 'Text alignment')", () => {
  const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 10, h: 10, width: 3, color: "#1e1e1e" };

  it("aligns the text of shapes, leaving the property out when centred", () => {
    expect(realigned(rect, "left")).toEqual({ ...rect, textAlign: "left" });
    expect(realigned({ ...rect, textAlign: "left" } as BoardObject, "right")).toEqual({ ...rect, textAlign: "right" });
    for (const textAlign of ["left", "right"]) expect(realigned({ ...rect, textAlign } as BoardObject, "center")).toEqual(rect);
    expect(realigned(rect, "end" as never)).toBe(rect);
  });

  it("leaves texts as they are", () => {
    const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "a", size: 24, color: "#1e1e1e" };
    expect(realigned(text, "left")).toBe(text);
  });
});

describe("the widths of the highlighter (highlighter spec, 'Widths for marks')", () => {
  it("has the height of a line in each text size among its stops, and that of the usual size first", () => {
    expect(MARK_WIDTHS.stops).toEqual([16, 20, 24, 30, 45, 60, 80, 120]);
    for (const size of [16, 24, 36, 64, 96]) expect(MARK_WIDTHS.stops).toContain(size * 1.25);
    expect(MARK_WIDTHS.usual).toBe(24 * 1.25);
  });
});

describe("recoloured and rewidened (drawing-style spec, 'Style applies to the selection')", () => {
  const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 10, h: 10, width: 3, color: "#1e1e1e" };
  const text: BoardObject = { id: "t", type: "text", x: 0, y: 0, text: "API", size: 16, color: "#1e1e1e" };
  const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 200, h: 200, text: "", color: "#ffec99" };
  const diagram: BoardObject = { id: "m", type: "mermaid", x: 0, y: 0, w: 10, h: 10, source: "flowchart LR\nA-->B" };
  const image: BoardObject = { id: "i", type: "image", x: 0, y: 0, w: 10, h: 10, picture: "sha256-00" };

  it("gives a line colour to shapes and texts, not to notes, diagrams or images", () => {
    expect(recoloured(rect, "#e03131")).toMatchObject({ color: "#e03131" });
    expect(recoloured(text, "#e03131")).toMatchObject({ color: "#e03131" });
    for (const o of [note, diagram, image]) expect(recoloured(o, "#e03131")).toBe(o);
  });

  it("gives a note colour to notes only", () => {
    expect(repapered(note, "#e03131")).toMatchObject({ color: "#e03131" });
    expect(repapered(rect, "#fcc2d7")).toBe(rect);
  });

  it("takes any colour, and leaves everything as it is for what is none", () => {
    expect(recoloured(rect, "#7048E880")).toMatchObject({ color: "#7048e880" });
    for (const bad of ["red", "#123", "#1234567", 'url("x")', "#e03131;x"]) {
      expect(recoloured(rect, bad)).toBe(rect);
      expect(repapered(note, bad)).toBe(note);
    }
  });

  it("gives lines and shapes the width, and leaves texts, notes, diagrams and images", () => {
    expect(rewidened(rect, 6)).toMatchObject({ width: 6 });
    expect(rewidened(rect, 4.25)).toMatchObject({ width: 4.3 });
    for (const o of [text, note, diagram, image]) expect(rewidened(o, 6)).toBe(o);
    expect(rewidened(rect, NaN)).toBe(rect);
    // A stroke of the highlighter can be wider than one of the pen (highlighter spec, "Widths for marks").
    const pen: BoardObject = { id: "p", type: "stroke", points: [0, 0, 9, 0], color: "#1e1e1e", width: 3 };
    expect([0.1, 120, 300].map((w) => rewidened({ ...pen, highlight: true }, w))).toMatchObject([{ width: 0.5 }, { width: 120 }, { width: 200 }]);
    expect(rewidened(pen, 120)).toMatchObject({ width: 50 });
  });

  it("gives a text any size, in tenths and within the limits", () => {
    expect(retextSized(text, 36)).toMatchObject({ size: 36 });
    expect(retextSized(text, 30.26)).toMatchObject({ size: 30.3 });
    expect(retextSized(text, 0)).toMatchObject({ size: 4 });
    expect(retextSized(text, 1000)).toMatchObject({ size: 400 });
    expect(retextSized(text, NaN)).toBe(text);
    expect(retextSized(note, 36)).toBe(note);
  });
});

describe("shape styles (drawing-style and shape-tools specs)", () => {
  const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 10, h: 10, width: 3, color: "#1e1e1e", text: "ok?" };
  const stroke: BoardObject = { id: "s", type: "stroke", points: [0, 0, 10, 10], width: 3, color: "#1e1e1e" };

  it("turns a shape into another kind and keeps everything else", () => {
    expect(reshaped(rect, "diamond")).toEqual({ ...rect, shape: "diamond" });
    expect(reshaped(stroke, "diamond")).toBe(stroke);
  });

  it("makes a rounded box a rectangle with 16, keeps the radius it has, and takes it away for other kinds: Ellipse to rounded box", () => {
    const ellipse: BoardObject = { ...rect, shape: "ellipse", fill: "#d0ebff" } as BoardObject;
    const rounded = reshaped(ellipse, "roundrect");
    expect(rounded).toEqual({ ...ellipse, shape: "rect", radius: 16 });
    const own = { ...rect, radius: [0, 4, 0, 4] } as BoardObject;
    expect(reshaped(own, "roundrect")).toEqual(own);
    expect(reshaped(rounded, "rect")).toEqual({ ...ellipse, shape: "rect" });
    expect(reshaped(rounded, "cloud")).not.toHaveProperty("radius");
  });

  it("gives rectangles corners, one or each, and nothing else", () => {
    expect(reradiused(rect, 12)).toEqual({ ...rect, radius: 12 });
    expect(reradiused({ ...rect, radius: 12 } as BoardObject, [0, null, null, null])).toEqual({ ...rect, radius: [0, 12, 12, 12] });
    expect(reradiused({ ...rect, radius: [0, 12, 12, 12] } as BoardObject, [12, null, null, null])).toEqual({ ...rect, radius: 12 });
    expect(reradiused({ ...rect, radius: 12 } as BoardObject, 0)).toEqual(rect);
    expect(reradiused(rect, -1)).toBe(rect);
    expect(reradiused(stroke, 8)).toBe(stroke);
    const ellipse = { ...rect, shape: "ellipse" } as BoardObject;
    expect(reradiused(ellipse, 8)).toBe(ellipse);
  });

  it("fills a shape, takes any colour with transparency, and takes the fill away with null", () => {
    const filled = refilled(rect, "#D0EBFF");
    expect(filled).toEqual({ ...rect, fill: "#d0ebff" });
    expect(refilled(rect, "#1971c240")).toMatchObject({ fill: "#1971c240" });
    expect(refilled(filled, null)).toEqual(rect);
    expect(refilled(rect, "blue")).toBe(rect);
    expect(refilled(stroke, "#ffffff")).toBe(stroke);
  });

  it("gives shapes an outline style, solid by leaving it out", () => {
    const dashed = reoutlined(rect, "dashed");
    expect(dashed).toEqual({ ...rect, outline: "dashed" });
    expect(reoutlined(dashed, "solid")).toEqual(rect);
    expect(reoutlined(stroke, "dotted")).toBe(stroke);
  });

  it("sets a shape's text size and fit, the defaults by leaving them out", () => {
    expect(retextSized(rect, 36)).toEqual({ ...rect, textSize: 36 });
    expect(retextSized({ ...rect, textSize: 36 } as BoardObject, 24)).toEqual(rect);
    expect(retextSized(rect, 30)).toEqual({ ...rect, textSize: 30 });
    expect(refitted(rect, "grow")).toEqual({ ...rect, fit: "grow" });
    expect(refitted({ ...rect, fit: "grow" } as BoardObject, "shrink")).toEqual(rect);
  });
});

describe("connector style (drawing-style spec, 'Connector style')", () => {
  const arrow: BoardObject = { id: "a", type: "connector", x1: 0, y1: 0, x2: 100, y2: 0, color: "#1e1e1e", width: 3, endHead: "arrow" };
  const rect: BoardObject = { id: "r", type: "shape", shape: "rect", x: 0, y: 0, w: 10, h: 10, color: "#1e1e1e", width: 3 };

  it("changes the heads, dash and route of a connector and nothing else", () => {
    expect(reconnected(arrow, { startHead: "circle", dash: "dashed" })).toEqual({ ...arrow, startHead: "circle", dash: "dashed" });
    expect(reconnected(rect, { startHead: "circle" })).toBe(rect);
    expect(reconnected(arrow, { dash: "solid", endHead: "arrow" })).toBe(arrow);
  });

  it("writes none where a head was, and leaves it out where there was none (ADR-6J5CE00R)", () => {
    expect(reconnected(arrow, { endHead: "none" })).toEqual({ ...arrow, endHead: "none" });
    expect(reconnected(arrow, { startHead: "none" })).toBe(arrow);
  });

  it("starts an elbow without a bend and a curve without points with one a fifth of its length off the middle (connectors spec, 'Control points and the route')", () => {
    const curved = reconnected(arrow, { route: "curve" });
    expect(curved).toMatchObject({ route: "curve", via: [{ t: 0.5, dx: -0, dy: 20 }] });
    expect(reconnected({ ...arrow, route: "elbow", bend: 30 }, { route: "straight" })).toEqual(arrow);
  });

  it("keeps the points between straight and curve, and drops them for an elbow", () => {
    const via = [{ t: 0.3, dx: 0, dy: 10 }, { t: 0.6, dx: 0, dy: -10 }];
    const curve = reconnected({ ...arrow, via }, { route: "curve" });
    expect(curve).toEqual({ ...arrow, via, route: "curve" });
    expect(reconnected(curve, { route: "straight" })).toEqual({ ...arrow, via });
    expect(reconnected(curve, { route: "elbow" })).toEqual({ ...arrow, route: "elbow" });
    // An elbow drops its own segments when it becomes something else.
    expect(reconnected({ ...arrow, route: "elbow", legs: [{ axis: "y", t: 0.5, d: 40 }] }, { route: "straight" })).toEqual(arrow);
  });

  it("writes the bend of an old curve as a point when it becomes straight", () => {
    expect(reconnected({ ...arrow, route: "curve", bend: 15 }, { route: "straight" })).toEqual({ ...arrow, via: [{ t: 0.5, dx: -0, dy: 15 }] });
  });

  it("gives Line no heads and Arrow an open arrow at the end (shape-tools spec, 'Choose Line or Arrow')", () => {
    expect(headsFor("line")).toEqual({ startHead: "none", endHead: "none" });
    expect(headsFor("arrow")).toEqual({ startHead: "none", endHead: "arrow" });
  });
});
