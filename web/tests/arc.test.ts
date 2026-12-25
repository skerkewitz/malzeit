// Arcs, rings and pie pieces (shape-tools spec, "Draw an arc"): their angles, what is drawn and hit, their handles and
// what sticks to them.
import { describe, expect, it } from "vitest";
import { degreesAt, isArcLine, onClock, placeAt, rearced, sweepOf } from "../src/engine/arc";
import { restyle, styleAfter } from "../src/engine/commands";
import { connectorGeometry } from "../src/engine/connectorPath";
import { boundPoint, outlinesIn, targetAt } from "../src/engine/connectors";
import { exportArea, toSvg } from "../src/engine/export";
import { hits } from "../src/engine/hit";
import { canLackOutline, outlineOf, shapePolygon, textArea } from "../src/engine/shapes";
import { DEFAULT_STYLE, reshaped } from "../src/engine/style";
import type { Measure } from "../src/engine/text";
import { arcHandles, singleArc } from "../src/engine/tools/handles";
import { insideBox } from "../src/engine/transform";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";
import { objectsStyle } from "../src/ui/styleChoice";

const measure: Measure = (line, size) => line.length * size * 0.5;
const BLUE = "#a5d8ff";
const arc = (more: Partial<ShapeObject> = {}): ShapeObject => ({ id: "s", type: "shape", shape: "arc", x: 0, y: 0, w: 200, h: 200, color: "#e03131", width: 12, ...more });
const quarter = (more: Partial<ShapeObject> = {}) => arc({ arcStart: 0, arcEnd: 90, ...more });
const ring = (more: Partial<ShapeObject> = {}) => arc({ arcStart: 0, arcEnd: 0, fill: BLUE, hole: 0.5, ...more });
const svg = (...objects: BoardObject[]) => toSvg(objects, measure, (size) => size * 0.8, "transparent")!;
const at = (o: BoardObject, x: number, y: number) => hits(o, x, y, 2, measure);

describe("the angles of an arc", () => {
  it("count from the top, clockwise, and an arc that ends where it starts is a full ring", () => {
    const places = [0, 90, 180, 270].map((d) => placeAt(arc({ w: 400 }), d)).map(({ x, y }) => [Math.round(x), Math.round(y)]);
    expect(places).toEqual([[200, 0], [400, 100], [200, 200], [0, 100]]);
    expect([sweepOf(arc()), sweepOf(quarter()), sweepOf(ring()), sweepOf(arc({ arcStart: 90, arcEnd: 0 }))]).toEqual([270, 90, 360, 270]);
  });

  it("are read from a place, also in a stretched box", () => {
    const wide = arc({ w: 400 });
    for (const d of [0, 45, 135, 225, 359]) expect(degreesAt(wide, placeAt(wide, d))).toBeCloseTo(d);
    expect([onClock(360), onClock(-15), onClock(725.004)]).toEqual([0, 345, 5]);
  });

  it("are set within their range, and left out at those of a new arc", () => {
    expect(rearced(arc(), { arcStart: -90, arcEnd: 360, hole: 5 })).toEqual(arc({ arcStart: 270, arcEnd: 0, hole: 0.99 }));
    expect(rearced(quarter({ hole: 0.5 }), { arcStart: 225, arcEnd: 135, hole: 0 })).toEqual(arc());
    expect(rearced(quarter(), { arcStart: NaN })).toEqual(quarter());
    const rect = { ...arc(), shape: "rect" as const };
    expect(rearced(rect, { arcStart: 5 })).toBe(rect);
  });
});

describe("what is drawn of an arc", () => {
  it("is an open line without a fill, and closed all the way round with one", () => {
    expect(svg(arc())).toContain('fill="none"');
    expect(svg(arc())).not.toMatch(/Z"/);
    expect(svg(quarter({ fill: BLUE }))).toMatch(/Z"/);
    // The hole counts only with a fill.
    expect(svg(arc({ hole: 0.5 }))).toBe(svg(arc()));
  });

  it("is hit where it is drawn", () => {
    expect([at(quarter(), 170, 30), at(quarter(), 30, 170), at(quarter(), 130, 70)]).toEqual([true, false, false]);
    const pie = quarter({ fill: BLUE });
    expect([at(pie, 130, 70), at(pie, 50, 50), at(pie, 70, 130)]).toEqual([true, false, false]);
    expect([at(ring(), 100, 20), at(ring(), 100, 100), at(ring(), 20, 100), at(ring({ hole: 0 }), 100, 100)]).toEqual([true, false, true, true]);
  });

  it("has the box and the text of the whole ellipse, whatever the angles are", () => {
    const { outline } = shapePolygon(quarter({ fill: BLUE }));
    expect(Math.min(...outline)).toBeCloseTo(0);
    expect(textArea(quarter())).toEqual(textArea(ring()));
    expect(textArea(quarter())).toEqual(textArea({ ...arc(), shape: "ellipse" }));
    expect(insideBox(quarter(), { x: -5, y: -5, w: 210, h: 210 }, measure)).toBe(true);
    expect(insideBox(quarter(), { x: 95, y: -5, w: 110, h: 110 }, measure)).toBe(false);
  });

  it("is all in the area of an export, with its wide line", () => {
    const area = exportArea([quarter({ width: 40 })], measure)!;
    expect([area.x, area.y, area.x + area.w]).toEqual([-24, -44, 244].map((v) => expect.closeTo(v)));
  });

  it("has an outline while it has no fill, also with a text", () => {
    expect([canLackOutline(arc({ text: "42" })), outlineOf(arc({ text: "42", outline: "none" }))]).toEqual([false, "solid"]);
    expect(outlineOf(quarter({ fill: BLUE, outline: "none" }))).toBe("none");
    expect(isArcLine(quarter({ fill: BLUE }))).toBe(false);
  });
});

describe("the handles of an arc", () => {
  it("are where it starts and ends, for one alone that is large enough and not locked", () => {
    expect(arcHandles(quarter(), 1).map((h) => [h.which, Math.round(h.x), Math.round(h.y)])).toEqual([["arcStart", 100, 0], ["arcEnd", 200, 100]]);
    expect(arcHandles(quarter(), 0.1)).toEqual([]);
    const other = arc({ id: "o" });
    expect(singleArc([arc(), other], new Set(["s"]))?.id).toBe("s");
    expect(singleArc([arc(), other], new Set(["s", "o"]))).toBeNull();
    expect(singleArc([arc({ locked: true })], new Set(["s"]))).toBeNull();
  });
});

describe("an end at an arc", () => {
  const place = (o: ShapeObject, fx: number, fy: number, exact = false) => {
    const { x, y } = boundPoint(o, { id: "s", fx, fy, ...(exact && { exact: true as const }) }, measure);
    return [Math.round(x), Math.round(y)];
  };

  it("is on what is drawn, unless it is to be exactly at its place", () => {
    expect(place(quarter(), 1, 0.5)).toEqual([200, 100]);
    expect(place(quarter(), 0, 0)).toEqual([100, 0]);
    expect(place(quarter(), 0, 0, true)).toEqual([0, 0]);
    expect(place(quarter({ fill: BLUE }), 0.6, 0.4)).toEqual([120, 80]);
    expect(place(ring(), 0.5, 0.4)).toEqual([100, 25]);
  });

  it("sticks near the line and not in the empty middle", () => {
    expect(targetAt([arc()], 100, 4, 6, measure)?.id).toBe("s");
    expect(targetAt([ring()], 100, 100, 6, measure)).toBeNull();
  });

  it("goes past the place where a full ring starts", () => {
    const line: ConnectorObject = { id: "a", type: "connector", x1: 100, y1: 25, x2: 100, y2: -200, color: "#1e1e1e", width: 2, start: { id: "s", fx: 0.5, fy: 0.125 } };
    const { path } = connectorGeometry(line, outlinesIn(line, [ring(), line], measure));
    expect([Math.round(path[0]), Math.round(path[1])]).toEqual([100, 0]);
  });
});

describe("setting an arc", () => {
  it("changes the angles and the hole of arcs alone, and does not remember them", () => {
    const rect: ShapeObject = { ...arc(), id: "r", shape: "rect" };
    const op = restyle([arc(), rect], new Set(["s", "r"]), { arcStart: 10, hole: 0.5 }, measure);
    expect(op?.kind === "update" && op.items.map((i) => i.after)).toEqual([arc({ arcStart: 10, hole: 0.5 })]);
    expect(styleAfter(DEFAULT_STYLE, { arcStart: 10, hole: 0.5 }, new Set(["shape"]))).toEqual(DEFAULT_STYLE);
  });

  it("turns a shape into an arc and back without a trace", () => {
    const ellipse: ShapeObject = { ...arc(), shape: "ellipse" };
    expect(reshaped(ellipse, "arc")).toEqual(arc());
    expect(reshaped(quarter({ hole: 0.5, ends: "flat" }), "ellipse")).toEqual(ellipse);
    expect(reshaped(quarter({ hole: 0.5 }), "polygon")).not.toHaveProperty("hole");
  });

  it("shows what the selected arcs share, and the hole only with a fill", () => {
    expect(objectsStyle([arc(), quarter()]).shape!.arc).toEqual({ start: null, end: null, hole: null });
    expect(objectsStyle([arc(), ring()]).shape!.arc).toEqual({ start: null, end: null, hole: { share: 0.5 } });
    expect(objectsStyle([{ ...arc(), shape: "ellipse" }]).shape!.arc).toBeNull();
  });
});
