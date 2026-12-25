// Gradients as the fill of shapes (drawing-style spec, "Gradient as a fill"): what is kept, what the controls make of one, what is
// drawn, and the handles on the board (move-and-resize spec, "Set a gradient by its handles").
import { describe, expect, it } from "vitest";
import { Board } from "../src/engine/board";
import { restyledObject, styleAfter } from "../src/engine/commands";
import { pasteStyle, styleOf } from "../src/engine/copiedStyle";
import { toSvg } from "../src/engine/export";
import { checkedGradient, directionOf, fillOf, reachOf, toneOf } from "../src/engine/gradient";
import { isSeeThrough } from "../src/engine/shapes";
import { DEFAULT_STYLE, newFormIn } from "../src/engine/style";
import type { Measure } from "../src/engine/text";
import { gradientDragged, gradientEndAt, gradientLine } from "../src/engine/tools/gradientLine";
import { frameCorners, HANDLE_REACH, polygonHandles, selectionFrame } from "../src/engine/tools/handles";
import type { BoardObject, Gradient, ShapeObject } from "../src/engine/types";
import { objectsStyle } from "../src/ui/styleChoice";

const measure: Measure = (line, size) => line.length * size * 0.5;
const BLUE = "#a5d8ff";
const DARK = "#1971c2";
const linear: Gradient = { kind: "linear", from: [0.5, 0], to: [0.5, 1], stops: [[1, DARK]] };
const radial: Gradient = { kind: "radial", from: [0.5, 0.5], to: [1, 0.5], stops: [[1, DARK]] };
const shape = (more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "s", type: "shape", shape: "rect", x: 100, y: 100, w: 200, h: 100, color: "#1e1e1e", width: 2, fill: BLUE, ...more });
const plain = shape();
const graded = (gradient: Gradient = linear, more: Partial<ShapeObject> = {}) => shape({ gradient, ...more });
const svg = (...objects: BoardObject[]) => toSvg(objects, measure, (size) => size * 0.8, "transparent")!;
const changed = (o: ShapeObject, gradient: object) => restyledObject(o, { gradient });

describe("a gradient in a file", () => {
  it("is kept as it is, and refused when it is none", () => {
    expect(checkedGradient(linear)).toEqual(linear);
    for (const bad of [null, "red", { ...linear, kind: "conic" }, { ...linear, to: linear.from }, { ...linear, stops: [] }, { ...linear, stops: [[0.5, DARK]] }, { ...linear, stops: [[1, "red"]] }, { ...linear, to: [0, 11] }])
      expect(checkedGradient(bad)).toBeNull();
  });
});

describe("what the controls make of a fill", () => {
  it("starts a linear one from top to bottom and a radial one from the middle to the edges, to a darker tone", () => {
    expect(changed(plain, { kind: "linear" })).toEqual(graded({ ...linear, stops: [[1, toneOf(BLUE)]] }));
    expect(changed(plain, { kind: "radial" })).toEqual(graded({ ...radial, stops: [[1, toneOf(BLUE)]] }));
    const sum = (c: string) => [1, 3, 5].reduce((s, i) => s + parseInt(c.slice(i, i + 2), 16), 0);
    for (const c of ["#ffffff", BLUE, "#ffe3e3", DARK]) expect(sum(toneOf(c))).toBeLessThan(sum(c) - 100);
    expect(sum(toneOf("#1e1e1e"))).toBeGreaterThan(sum("#1e1e1e") + 100);
    expect(toneOf("#ffffff80")).toMatch(/80$/);
  });

  it("gives a shape without a fill one, and leaves what is no shape alone", () => {
    const { fill: _, ...empty } = plain;
    expect(changed(empty, { kind: "linear" })).toMatchObject({ fill: expect.any(String), gradient: { kind: "linear" } });
    const note: BoardObject = { id: "n", type: "note", x: 0, y: 0, w: 9, h: 9, text: "", color: BLUE };
    expect(restyledObject(note, { gradient: { kind: "linear" } })).toEqual(note);
  });

  it("keeps the second colour from one kind to the other, and goes with Plain and with No fill", () => {
    expect(changed(graded(), { kind: "radial" })).toEqual(graded(radial));
    expect(changed(graded(), { kind: "plain" })).toEqual(plain);
    const { fill: _, ...empty } = plain;
    expect(restyledObject(graded(), { fill: null })).toEqual(empty);
    // A colour picked in the quick bar is the first one.
    expect(restyledObject(graded(), { fill: "#ffffff" })).toEqual(graded(linear, { fill: "#ffffff" }));
  });

  it("sets the second colour and swaps the two; a plain fill has none", () => {
    expect(changed(graded(), { second: "#ffffff" })).toEqual(graded({ ...linear, stops: [[1, "#ffffff"]] }));
    expect(changed(graded(), { swap: true })).toEqual(graded({ ...linear, stops: [[1, BLUE]] }, { fill: DARK }));
    expect(changed(plain, { second: "#ffffff", swap: true })).toBe(plain);
  });

  it("turns a linear one about its middle, over all of the shape", () => {
    expect(directionOf(plain, linear)).toBe(180);
    expect(changed(graded(), { angle: 90 })).toEqual(graded({ ...linear, from: [0, 0.5], to: [1, 0.5] }));
    const slanted = changed(graded(), { angle: 45 }) as ShapeObject;
    expect(directionOf(slanted, slanted.gradient!)).toBeCloseTo(45, 1);
    expect(changed(slanted, { angle: 180 })).toEqual(graded());
    expect(changed(graded(), { angle: NaN })).toEqual(graded());
  });

  it("moves the centre with the whole gradient, and sets the reach", () => {
    const moved = changed(graded(radial), { centreX: 0.3 }) as ShapeObject;
    expect(moved.gradient).toEqual({ ...radial, from: [0.3, 0.5], to: [0.8, 0.5] });
    expect(changed(moved, { reach: 1 })).toEqual(graded({ ...radial, from: [0.3, 0.5], to: [1.3, 0.5] }));
    expect(reachOf((changed(moved, { reach: 0 }) as ShapeObject).gradient!)).toBeCloseTo(0.01);
  });

  it("is the start of new shapes, colour and gradient together", () => {
    const of = new Set(["shape"] as const);
    const after = styleAfter({ ...DEFAULT_STYLE }, { gradient: { second: DARK } }, of, graded());
    expect(newFormIn(after)).toEqual({ fill: BLUE, gradient: linear });
    expect(newFormIn(styleAfter(after, { fill: null }, of))).toEqual({});
    expect(newFormIn(styleAfter(after, { gradient: { kind: "plain" } }, of, plain))).toEqual({ fill: BLUE });
    // With the shape tool, before there is a shape.
    expect(newFormIn(styleAfter(after, { gradient: { kind: "radial" } }, of))).toEqual({ fill: BLUE, gradient: radial });
  });

  it("shows what the shapes share", () => {
    expect(objectsStyle([graded()]).shape!.gradient).toEqual({ kind: "linear", second: { value: DARK }, linear: { angle: 180 }, radial: null });
    expect(objectsStyle([graded(radial)]).shape!.gradient).toMatchObject({ radial: { x: 50, y: 50, reach: 50 } });
    expect(objectsStyle([graded(), plain]).shape!.gradient).toMatchObject({ kind: null, second: { value: DARK } });
    expect(objectsStyle([plain]).shape!.gradient).toEqual({ kind: "plain", second: null, linear: null, radial: null });
  });
});

describe("a copied style", () => {
  it("holds the gradient, and a plain fill takes one away", () => {
    const style = styleOf([graded()])!;
    expect(style).toMatchObject({ fill: BLUE, gradient: linear });
    expect(styleOf([plain])).toMatchObject({ gradient: null });
    const on = (o: ShapeObject, from: ShapeObject, only?: ("fill" | "gradient")[]) => {
      const board = new Board();
      board.replace([o]);
      const op = pasteStyle(board.objects, new Set(["s"]), styleOf([from])!, { measure, resized: (all) => all }, only);
      if (op) board.commit(op);
      return board.objects[0];
    };
    const white = shape({ fill: "#ffffff" });
    expect(on(white, graded())).toEqual(graded());
    expect(on(graded(), white)).toEqual(white);
    expect(on(white, graded(), ["gradient"])).toEqual(graded(linear, { fill: "#ffffff" }));
    // There is nothing for it to go on from.
    const { fill: _, ...empty } = plain;
    expect(on(empty, graded(), ["gradient"])).toEqual(empty);
  });
});

describe("what is drawn", () => {
  it("lets something through when one of its colours does", () => {
    const glass = { ...linear, stops: [[1, "#1971c280"]] } as Gradient;
    expect([plain, graded(), graded(glass), shape({ fill: "#a5d8ff80" })].map(isSeeThrough)).toEqual([false, false, true, true]);
    const { fill: _, ...empty } = graded(glass);
    expect(isSeeThrough(empty)).toBe(false);
  });

  it("follows the box", () => {
    expect(fillOf(graded())).toMatchObject({ kind: "linear", from: { x: 200, y: 100 }, to: { x: 200, y: 200 } });
    expect(fillOf(graded(radial, { w: 400 }))).toMatchObject({ centre: { x: 300, y: 150 }, radii: { x: 200, y: 50 } });
    expect(fillOf(graded(linear, { h: 0 }))).toBe(DARK);
  });

  it("is a definition in an SVG, shared by what is filled alike", () => {
    const out = svg(graded({ ...linear, stops: [[1, "#1971c280"]] }), graded({ ...linear, stops: [[1, "#1971c280"]] }, { id: "t" }), graded(radial, { id: "u" }));
    expect(out.match(/<linearGradient /g)).toHaveLength(1);
    expect(out).toContain('<stop offset="1" stop-color="#1971c2" stop-opacity="0.5"/>');
    expect(out).toContain('gradientTransform="translate(200 150) scale(100 50)"');
    expect(out.match(/fill="url\(#fill-gradient-1\)"/g)).toHaveLength(2);
    expect(svg(plain)).not.toContain("radient");
    const { fill: _, ...empty } = graded();
    expect(svg(empty)).not.toContain("radient");
  });
});

describe("the handles", () => {
  const lineOf = (o: ShapeObject, zoom = 1) => gradientLine([o], new Set([o.id]), measure, zoom);

  it("are at the ends, for one shape that is not locked, not small and has a gradient", () => {
    expect(lineOf(graded())!.shown).toEqual({ from: { x: 200, y: 100 }, to: { x: 200, y: 200 } });
    expect(lineOf(plain)).toBeNull();
    expect(lineOf(graded(linear, { locked: true }))).toBeNull();
    expect(lineOf(graded(), 0.2)).toBeNull();
    expect(gradientLine([graded(), shape({ id: "t" })], new Set(["s", "t"]), measure, 1)).toBeNull();
  });

  it("make room for the handles of a corner and of a frame", () => {
    const pentagon = graded(linear, { shape: "polygon", h: 200, corners: [[0.5, 0], [1, 0.38], [0.81, 1], [0.19, 1], [0, 0.38]] });
    const diagonal = graded({ ...linear, from: [0, 0], to: [1, 1] });
    for (const o of [pentagon, diagonal]) {
      const line = lineOf(o)!;
      const others = [...frameCorners(selectionFrame([o], new Set(["s"]), measure, 1)!), ...(o.shape === "polygon" ? polygonHandles(o, 1).corners : [])];
      for (const p of [line.shown.from, line.shown.to]) for (const h of others) expect(Math.hypot(p.x - h.x, p.y - h.y)).toBeGreaterThan(2 * HANDLE_REACH);
      expect(gradientEndAt(line, line.shown.from, 1)).toBe("from");
    }
  });

  const drag = (o: ShapeObject, end: "from" | "to", x: number, y: number, steps = false, reach = 0) => gradientDragged(o, end, { x, y }, steps, reach, 1)?.shape.gradient;

  it("take an end to the pointer, in steps of 15° or to the edges and middles", () => {
    expect(drag(graded(), "to", 260, 180)).toEqual({ ...linear, to: [0.8, 0.8] });
    expect(drag(graded(), "from", 204, 97, false, 6)).toEqual(linear);
    expect(drag(graded(), "from", 204, 97)).toEqual({ ...linear, from: [0.52, -0.03] });
    const stepped = drag(graded(), "to", 230, 210, true)!;
    expect(directionOf(plain, stepped) / 15).toBeCloseTo(11, 1);
  });

  it("turn with the shape, and a drag goes by the shape's own sides", () => {
    // A quarter turn clockwise about (200, 150): what was the top is on the right.
    const turned = graded(linear, { angle: 90 });
    const { from, to } = lineOf(turned)!.ends;
    expect([from.x, from.y, to.x, to.y].map(Math.round)).toEqual([250, 150, 150, 150]);
    expect(drag(turned, "to", 170, 150)).toEqual({ ...linear, to: [0.5, 0.8] });
    expect(svg(turned)).toMatch(/<g transform="[^"]*rotate\(90[^>]*>\n?<rect[^>]*url\(#fill-gradient-1\)/);
  });

  it("move a radial one by its centre, and never bring the ends together", () => {
    expect(drag(graded(radial), "from", 160, 130)).toEqual({ ...radial, from: [0.3, 0.3], to: [0.8, 0.3] });
    expect(drag(graded(), "to", 201, 102)).toBeUndefined();
  });
});
