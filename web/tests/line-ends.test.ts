// Flat ends of arcs and connectors (drawing-style spec, "Flat ends"; connectors spec, "Flat ends at an outline").
import { describe, expect, it } from "vitest";
import { restyle, styleAfter } from "../src/engine/commands";
import { connectorGeometry } from "../src/engine/connectorPath";
import { outlinesIn } from "../src/engine/connectors";
import { differences, pasteStyle, styleOf } from "../src/engine/copiedStyle";
import { toSvg } from "../src/engine/export";
import { showsEnds } from "../src/engine/lineEnds";
import { DEFAULT_STYLE } from "../src/engine/style";
import type { Measure } from "../src/engine/text";
import { ShapeTool } from "../src/engine/tools/shape";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { objectsStyle } from "../src/ui/styleChoice";
import { drag, fakeToolContext } from "./fakeToolContext";

const measure: Measure = (line, size) => line.length * size * 0.5;
const line = (more: Partial<ConnectorObject> = {}): ConnectorObject => ({ id: "l", type: "connector", x1: 0, y1: 0, x2: 200, y2: 0, color: "#1e1e1e", width: 12, ...more });
const arc = (more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "s", type: "shape", shape: "arc", x: 0, y: 0, w: 200, h: 200, color: "#1e1e1e", width: 12, ...more });
const svg = (...objects: BoardObject[]) => toSvg(objects, measure, (size) => size * 0.8, "transparent")!;
const changed = (op: ReturnType<typeof restyle>, o: BoardObject) => (op?.kind === "update" ? op.items[0].after : o);
const after = (o: BoardObject, changes: Parameters<typeof restyle>[2]) => changed(restyle([o], new Set([o.id]), changes, measure), o);

describe("flat ends", () => {
  it("are for an arc without a fill and a connector with an end without a head", () => {
    for (const o of [line(), line({ endHead: "arrow" }), line({ dash: "dashed" }), arc(), arc({ outline: "dashed" })]) {
      expect(showsEnds(o)).toBe(true);
      expect(after(o, { ends: "flat" })).toEqual({ ...o, ends: "flat" });
      expect(after({ ...o, ends: "flat" }, { ends: "round" })).toEqual(o);
    }
    const stroke: BoardObject = { id: "p", type: "stroke", points: [0, 0, 9, 9], color: "#1e1e1e", width: 3 };
    for (const o of [line({ startHead: "arrow", endHead: "arrow" }), line({ dash: "dotted" }), arc({ fill: "#a5d8ff" }), arc({ outline: "dotted" }), arc({ arcStart: 0, arcEnd: 0 }), { ...arc(), shape: "rect" as const }, stroke]) {
      expect(showsEnds(o)).toBe(false);
      expect(after(o, { ends: "flat" })).toBe(o);
    }
  });

  it("are drawn flat, the dashes with them, and dots stay round", () => {
    for (const o of [line(), line({ dash: "dashed" }), arc()]) {
      expect(svg(o)).toContain('stroke-linecap="round"');
      expect(svg({ ...o, ends: "flat" })).toContain('stroke-linecap="butt"');
    }
    expect(svg(line({ dash: "dotted", ends: "flat" }))).toBe(svg(line({ dash: "dotted" })));
    expect(svg(arc({ outline: "dotted", ends: "flat" }))).toBe(svg(arc({ outline: "dotted" })));
  });

  it("go to the next arc and the next connector", () => {
    expect(styleAfter(DEFAULT_STYLE, { ends: "flat" }, new Set(["shape"])).ends).toBe("flat");
    const draw = (kind: "shape" | "line", shapeKind: "arc" | "rect") => {
      const ctx = fakeToolContext();
      ctx.style = () => ({ ...DEFAULT_STYLE, ends: "flat", shapeKind });
      drag(new ShapeTool(ctx, kind), [{ x: 0, y: 0 }, { x: 100, y: 100 }]);
      return ctx.board.objects.at(-1)!;
    };
    expect(draw("shape", "arc")).toMatchObject({ shape: "arc", ends: "flat" });
    expect(draw("line", "rect")).toMatchObject({ type: "connector", ends: "flat" });
    expect(draw("shape", "rect")).not.toHaveProperty("ends");
  });

  it("are shown where they count", () => {
    expect(objectsStyle([line({ ends: "flat" }), arc()]).ends).toEqual({ value: null });
    expect(objectsStyle([line({ ends: "flat" }), arc({ fill: "#a5d8ff" })]).ends).toEqual({ value: "flat" });
    expect(objectsStyle([arc({ fill: "#a5d8ff" })]).ends).toBeNull();
  });

  it("go along with a copied style to what has an end to show", () => {
    const style = styleOf([line({ ends: "flat" })])!;
    expect(style.ends).toBe("flat");
    expect(styleOf([arc({ fill: "#a5d8ff", ends: "flat" })])).not.toHaveProperty("ends");
    const pasted = (o: BoardObject) => changed(pasteStyle([o], new Set([o.id]), style, { measure, resized: (_b, made) => made }), o);
    expect(pasted(arc())).toMatchObject({ ends: "flat" });
    expect(pasted({ ...arc(), shape: "rect" })).not.toHaveProperty("ends");
    expect(differences([arc()], new Set(["s"]), style).changes.map((c) => c.name)).toContain("ends");
  });
});

describe("a flat end at an outline", () => {
  const drawn = (target: ShapeObject, more: Partial<ConnectorObject>) => {
    const o = line({ ...more, end: { id: "s", fx: 0.5, fy: 0.5 } });
    return connectorGeometry(o, outlinesIn(o, [target, o], measure));
  };
  const end = (l: number[]) => l.slice(-2);
  const slanted: ShapeObject = { ...arc({ x: 200, y: -100 }), shape: "diamond", width: 2 };

  it("runs on until both its corners are in a slanted outline", () => {
    const from = { x1: 0, y1: -100 };
    const round = drawn(slanted, from);
    const flat = drawn(slanted, { ...from, ends: "flat" });
    expect(flat.path).toEqual(round.path);
    const further = Math.hypot(end(flat.line)[0] - end(round.line)[0], end(flat.line)[1] - end(round.line)[1]);
    expect(further).toBeGreaterThan(1);
    expect(further).toBeLessThanOrEqual(24);
  });

  it("stays where it is at a straight outline wide enough to hide it, with a head and at its exact place", () => {
    const wall: ShapeObject = { ...arc({ x: 200, y: -100 }), shape: "rect" };
    expect(end(drawn(wall, { ends: "flat" }).line)).toEqual(end(drawn(wall, {}).line));
    expect(end(drawn(slanted, { ends: "flat", endHead: "arrow" }).line)).toEqual(end(drawn(slanted, { endHead: "arrow" }).line));
  });
});
