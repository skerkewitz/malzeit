// Shapes without an outline: when None counts, what is drawn and hit, and where the controls and other commands
// take it over (drawing-style spec, "No outline" and "No outline for new shapes"; ADR-6J3V3P0S).
import { describe, expect, it } from "vitest";
import { restyle, styleAfter } from "../src/engine/commands";
import { connectorGeometry } from "../src/engine/connectorPath";
import { outlinesIn, targetAt } from "../src/engine/connectors";
import { differences, pasteStyle, styleOf } from "../src/engine/copiedStyle";
import { exportArea, toSvg } from "../src/engine/export";
import { hits } from "../src/engine/hit";
import { canLackOutline, kindOf, MORE_SHAPES, outlineOf, outlineWidth, SHAPE_KINDS, SHAPE_MEANINGS } from "../src/engine/shapes";
import { DEFAULT_STYLE, reshaped, type Style } from "../src/engine/style";
import { ShapeTool } from "../src/engine/tools/shape";
import type { Measure } from "../src/engine/text";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { objectsStyle, toolStyle } from "../src/ui/styleChoice";
import { drag, fakeToolContext } from "./fakeToolContext";

const measure: Measure = (line, size) => line.length * size * 0.5;
const BLUE = "#a5d8ff";
const shape = (more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "s", type: "shape", shape: "rect", x: 0, y: 0, w: 400, h: 200, color: "#e03131", width: 12, outline: "none", ...more });
const arrow: ConnectorObject = { id: "a", type: "connector", x1: -200, y1: 100, x2: 200, y2: 100, color: "#1e1e1e", width: 2, endHead: "arrow", end: { id: "s", fx: 0.5, fy: 0.5 } };
const svg = (...objects: BoardObject[]) => toSvg(objects, measure, (size) => size * 0.8, "transparent")!;
const KINDS = [...new Set([...SHAPE_KINDS, ...MORE_SHAPES, ...SHAPE_MEANINGS.flatMap((m) => m.shapes)].map((k) => k.kind))];

describe("None as an outline", () => {
  it("counts only with a fill or a text that is more than blanks", () => {
    for (const seen of [{ fill: BLUE }, { text: "a" }]) {
      expect(canLackOutline(shape(seen))).toBe(true);
      expect(outlineOf(shape(seen))).toBe("none");
      expect(outlineWidth(shape(seen))).toBe(0);
    }
    for (const unseen of [{}, { text: " \n" }]) {
      expect(outlineOf(shape(unseen))).toBe("solid");
      expect(outlineWidth(shape(unseen))).toBe(12);
    }
    expect(outlineOf({ ...shape(), outline: "dashed" })).toBe("dashed");
  });

  it.each(KINDS)("draws no line of a filled %s, nor one inside it", (kind) => {
    const made = reshaped(shape({ fill: BLUE }), kind) as ShapeObject;
    expect(made.shape).toBe(kindOf(kind));
    expect(svg(made)).toContain(`fill="${BLUE}"`);
    expect(svg(made)).not.toContain("stroke");
    expect(svg({ ...made, outline: "dotted" })).toContain("stroke");
  });

  it("draws the text in the outline's colour, with its opacity, and the area of an export has no room for a line", () => {
    const out = svg(shape({ fill: BLUE, text: "ok?", color: "#e0313180" }));
    expect(out).toContain('<g opacity="0.5');
    expect(out).toMatch(/<g fill="#e03131"[^]*>ok\?<\/text>/);
    expect(out).not.toContain("stroke");
    const lined = shape({ fill: BLUE, outline: "dashed" });
    expect(exportArea([lined], measure)!.w - exportArea([shape({ fill: BLUE })], measure)!.w).toBeCloseTo(12);
  });

  it("is drawn solid where nothing else would be seen", () => {
    expect(svg(shape())).toBe(svg({ ...shape(), outline: "solid" } as unknown as BoardObject));
    expect(svg(shape())).toContain('stroke-width="12"');
  });
});

describe("a click", () => {
  const at = (o: BoardObject, x: number, y: number) => hits(o, x, y, 4, measure);

  it("hits the words alone of a shape without fill and outline", () => {
    // "Rack" at size 24 is 48 wide and 30 high, in the middle.
    const centred = shape({ text: "Rack" });
    expect([at(centred, 200, 100), at(centred, 178, 100), at(centred, 165, 100), at(centred, 200, 70), at(centred, 0, 100)]).toEqual([true, true, false, false, false]);
    const left = shape({ text: "Rack", textAlign: "left" });
    expect([at(left, 20, 100), at(left, 200, 100)]).toEqual([true, false]);
    const rich = shape({ text: "**Rack**", markdown: true });
    expect([at(rich, 200, 100), at(rich, 20, 100)]).toEqual([true, false]);
  });

  it("hits a filled one inside its form, with no room for half a line around it", () => {
    const filled = shape({ fill: BLUE });
    expect([at(filled, 50, 50), at(filled, -3, 100), at(filled, -8, 100)]).toEqual([true, true, false]);
    expect(at({ ...filled, outline: "dashed" }, -8, 100)).toBe(true);
  });

  it("hits one that has to have an outline at that", () => {
    expect([at(shape(), -8, 100), at(shape(), 200, 100)]).toEqual([true, false]);
  });
});

describe("the end of a connector", () => {
  it("sticks to the form of a shape that is only a text, and near its edge", () => {
    const words = shape({ text: "Rack" });
    for (const [x, y] of [[50, 50], [-5, 100], [405, 20]]) expect(targetAt([words], x, y, 6, measure)?.id).toBe("s");
    expect(targetAt([words], -8, 100, 6, measure)).toBeNull();
  });

  it.each([{ fill: BLUE }, { text: "Rack" }])("touches the form with its tip, with %o", (seen) => {
    const tip = (o: ShapeObject) => connectorGeometry(arrow, outlinesIn(arrow, [o, arrow], measure)).path.at(-2)!;
    // Half its own width away, and half the outline's when there is one.
    expect(tip(shape(seen))).toBeCloseTo(-1);
    expect(tip({ ...shape(seen), outline: "dashed" })).toBeCloseTo(-7);
    expect(tip(shape())).toBeCloseTo(-7);
  });
});

describe("picking None", () => {
  const picked = (objects: BoardObject[], changes: Parameters<typeof restyle>[2]) => {
    const op = restyle(objects, new Set(objects.map((o) => o.id)), changes, measure);
    return op?.kind === "update" ? op.items.map((i) => i.after) : [];
  };
  const { outline: _, ...lined } = shape();

  it("leaves shapes with neither fill nor text, and connectors, as they are", () => {
    const filled = { ...lined, id: "f", fill: BLUE };
    expect(picked([lined, filled, arrow], { outline: "none" })).toEqual([{ ...filled, outline: "none" }]);
    expect(picked([lined], { outline: "none", fill: BLUE })).toEqual([{ ...lined, outline: "none", fill: BLUE }]);
  });

  it("goes again with an outline for the shapes that have none, in one change with a colour", () => {
    const none = shape({ id: "n", fill: BLUE });
    const dashed = shape({ id: "d", outline: "dashed" });
    const arc = shape({ id: "o", shape: "arc", fill: BLUE });
    const op = restyle([none, dashed, arc, arrow], new Set(["n", "d", "o", "a"]), { outlined: true, color: "#1971c2" }, measure);
    const { outline: _none, ...lined } = { ...none, color: "#1971c2" };
    const { outline: _arc, ...ring } = { ...arc, color: "#1971c2" };
    expect(op).toMatchObject({ kind: "update" });
    expect(op?.kind === "update" && op.items.map((i) => i.after)).toEqual([lined, { ...dashed, color: "#1971c2" }, ring, { ...arrow, color: "#1971c2" }]);
    expect(picked([dashed, arrow], { outlined: true })).toEqual([]);
    expect(styleAfter({ ...DEFAULT_STYLE, fill: BLUE, outline: "none" }, { outlined: true }, new Set(["shape"])).outline).toBe("solid");
    expect(styleAfter({ ...DEFAULT_STYLE, outline: "dashed" }, { outlined: true }, new Set(["shape"])).outline).toBe("dashed");
  });

  it("goes to new shapes that start with a fill", () => {
    const style = styleAfter({ ...DEFAULT_STYLE, fill: BLUE }, { outline: "none" }, new Set(["shape"]));
    expect(style.outline).toBe("none");
    const drawn = (s: Style) => {
      const ctx = fakeToolContext();
      ctx.style = () => s;
      drag(new ShapeTool(ctx, "shape"), [{ x: 0, y: 0 }, { x: 50, y: 40 }]);
      return ctx.board.objects[0];
    };
    expect(drawn(style)).toMatchObject({ fill: BLUE, outline: "none" });
    expect(drawn({ ...style, fill: null })).not.toHaveProperty("outline");
  });

  it("goes along with a copied style where it can be", () => {
    const pasted = (from: BoardObject, to: BoardObject, only?: Parameters<typeof pasteStyle>[4]) => {
      const op = pasteStyle([to], new Set([to.id]), styleOf([from])!, { measure, resized: (_b, after) => after }, only);
      return op?.kind === "update" ? op.items[0].after : to;
    };
    const plain = { ...lined, id: "t", color: "#1e1e1e" };
    const filled = shape({ fill: BLUE });
    expect(pasted(filled, plain)).toMatchObject({ fill: BLUE, outline: "none" });
    // Without the fill it would leave nothing to see.
    expect(pasted(filled, plain, ["dash"])).toEqual(plain);
    expect(pasted(filled, { ...plain, text: "a" }, ["dash"])).toMatchObject({ outline: "none" });
    expect(pasted(shape({ text: "a" }), { ...plain, fill: BLUE })).not.toHaveProperty("outline");
    expect(pasted(filled, { ...arrow, dash: "dashed" })).toMatchObject({ dash: "dashed", color: "#e03131" });
    expect(pasted({ ...arrow, dash: "dashed" }, filled)).toMatchObject({ outline: "dashed" });
    expect(differences([{ ...arrow, dash: "dashed" }], new Set(["a"]), styleOf([filled])!).changes.map((c) => c.name)).not.toContain("dash");
  });
});

describe("the controls", () => {
  const filled = shape({ fill: BLUE });
  const { outline: _, ...bare } = shape({ id: "b", width: 6 });

  it("offer None, and colour and width, only where they say something", () => {
    expect(objectsStyle([bare])).toMatchObject({ colors: true, widths: true, shape: { outline: "solid", canLackOutline: false } });
    expect(objectsStyle([filled])).toMatchObject({ colors: false, widths: false, width: null, shape: { outline: "none", canLackOutline: true } });
    expect(objectsStyle([filled, { ...bare, color: "#1971c2" }])).toMatchObject({ colors: true, color: "#1971c2", widths: true, width: 6, shape: { outline: "solid", outlined: null, canLackOutline: true } });
    expect(objectsStyle([filled, arrow])).toMatchObject({ colors: true, color: "#1e1e1e", width: 2 });
    expect(objectsStyle([shape()])).toMatchObject({ colors: true, width: 12, shape: { outline: "solid", canLackOutline: false } });
  });

  it("show for the shape tool what the next shape will have", () => {
    const state = { ...DEFAULT_STYLE, tool: "shape", outline: "none" } as const;
    expect(toolStyle({ ...state, fill: BLUE })).toMatchObject({ colors: false, widths: false, shape: { outline: "none", canLackOutline: true } });
    expect(toolStyle({ ...state, fill: null })).toMatchObject({ colors: true, widths: true, shape: { outline: "solid", canLackOutline: false } });
    expect(toolStyle({ ...state, tool: "pen", fill: BLUE })).toMatchObject({ colors: true, widths: true });
  });
});
