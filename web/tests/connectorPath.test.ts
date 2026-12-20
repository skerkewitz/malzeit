import { describe, expect, it } from "vitest";
import { bendHandle, bentTo, connectorGeometry, geometryOf, isPlainLine } from "../src/engine/connectorPath";
import { deriveConnectors } from "../src/engine/connectors";
import { arrowHeadLength } from "../src/engine/geometry";
import type { Measure } from "../src/engine/text";
import { transform } from "../src/engine/transform";
import type { BoardObject, ConnectorObject, ShapeObject } from "../src/engine/types";

const c = { color: "#1e1e1e", width: 3 };
const measure: Measure = (text, size) => text.length * size * 0.5;
const box = (id: string, x: number, y: number, shape: ShapeObject["shape"] = "rect"): ShapeObject => ({ id, type: "shape", shape, x, y, w: 100, h: 100, ...c });
const line = (props: Partial<ConnectorObject> = {}): ConnectorObject => ({ id: "c", type: "connector", x1: 0, y1: 0, x2: 200, y2: 0, ...c, ...props });
/** The rectangle at (x, y) as a closed polygon. */
const square = (x: number, y: number) => [x, y, x + 100, y, x + 100, y + 100, x, y + 100];
const near = (points: number[], i: number) => [Math.round(points[2 * i]), Math.round(points[2 * i + 1])];

describe("connector routes (connectors spec, 'Connector routes')", () => {
  it("runs straight between the ends", () => {
    expect(connectorGeometry(line()).line).toEqual([0, 0, 200, 0]);
  });

  it("runs an elbow from the right side of one box to the left side of a lower one in horizontal and vertical segments", () => {
    const o = line({ x1: 100, y1: 50, x2: 300, y2: 250, route: "elbow", start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 } });
    const points = connectorGeometry(o, { start: square(0, 0), end: square(300, 200) }).line;
    expect(points).toEqual([100, 50, 200, 50, 200, 250, 300, 250]);
    for (let i = 0; i + 3 < points.length; i += 2) expect(points[i] === points[i + 2] || points[i + 1] === points[i + 3]).toBe(true);
  });

  it("leaves a box on the side nearest the place it sticks to, after a stub out of its outline", () => {
    const o = line({ x1: 50, y1: 90, x2: 400, y2: 300, route: "elbow", start: { id: "a", fx: 0.5, fy: 0.9 } });
    const points = connectorGeometry(o, { start: square(0, 0), end: null }).line;
    // Cut at the bottom of the box, then down and once to the right.
    expect(points).toEqual([50, 100, 50, 300, 400, 300]);
  });

  it("has one corner and no bend handle when one end leaves sideways and the other up or down", () => {
    const o = line({ x1: 100, y1: 50, x2: 350, y2: 200, route: "elbow", start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0.5, fy: 0 } });
    const outlines = { start: square(0, 0), end: square(300, 200) };
    expect(connectorGeometry(o, outlines).line).toEqual([100, 50, 350, 50, 350, 200]);
    expect(bendHandle(o, outlines)).toBeNull();
  });

  it("draws a curve through the middle pushed sideways by its bend", () => {
    const points = connectorGeometry(line({ route: "curve", bend: 50 })).line;
    let closest = Infinity;
    for (let i = 0; i + 1 < points.length; i += 2) closest = Math.min(closest, Math.hypot(points[i] - 100, points[i + 1] - 50));
    expect(closest).toBeLessThan(1);
    expect(near(points, 0)).toEqual([0, 0]);
    expect(near(points, points.length / 2 - 1)).toEqual([200, 0]);
  });
});

describe("connector heads (connectors spec, 'Connector heads')", () => {
  it("points a head along the line at its end and away from it", () => {
    const [h] = connectorGeometry(line({ endHead: "arrow" })).heads;
    expect(h).toMatchObject({ closed: false, filled: false });
    expect(near(h!.points, 1)).toEqual([200, 0]);
    expect(h!.points[0]).toBeLessThan(200);
  });

  it("gives hollow heads no fill, and ends the line at the back of closed heads", () => {
    const o = line({ startHead: "diamond", endHead: "hollow-triangle" });
    const g = connectorGeometry(o);
    expect(g.heads.map((h) => [h.closed, h.filled])).toEqual([
      [true, true],
      [true, false],
    ]);
    const L = arrowHeadLength(3);
    expect(g.line[0]).toBeCloseTo(L);
    expect(g.line[2]).toBeCloseTo(200 - L * Math.cos(Math.PI / 6));
  });

  it("has eight shapes, each a head but none", () => {
    for (const head of ["arrow", "triangle", "hollow-triangle", "diamond", "hollow-diamond", "circle", "bar"] as const) {
      expect(connectorGeometry(line({ endHead: head })).heads).toHaveLength(1);
    }
    expect(connectorGeometry(line({ endHead: "none" })).heads).toHaveLength(0);
  });

  it("calls a straight connector without heads a line", () => {
    expect(isPlainLine(line())).toBe(true);
    expect(isPlainLine(line({ endHead: "arrow" }))).toBe(false);
    expect(isPlainLine(line({ route: "curve" }))).toBe(false);
  });
});

describe("ends drawn up to the outline (connectors spec)", () => {
  const boxB = box("b", 300, -50);

  it("cuts an arrow into a box at its outline, with the head there", () => {
    const arrow = line({ x2: 350, endHead: "arrow", end: { id: "b", fx: 0.5, fy: 0.5 } });
    const board: BoardObject[] = [boxB, arrow];
    deriveConnectors(board, measure);
    const g = geometryOf(arrow);
    expect(g.line.at(-2)).toBeCloseTo(300);
    expect(near(g.heads[0]!.points, 1)).toEqual([300, 0]);
  });

  it("cuts at an ellipse's outline", () => {
    const arrow = line({ x2: 350, end: { id: "b", fx: 0.5, fy: 0.5 } });
    deriveConnectors([box("b", 300, -50, "ellipse"), arrow], measure);
    expect(geometryOf(arrow).line.at(-2)).toBeCloseTo(300, 0);
  });

  it("draws an end outside its target, within reach of its outline, where it is", () => {
    const arrow = line({ x2: 297, end: { id: "b", fx: -0.03, fy: 0.5 } });
    deriveConnectors([boxB, arrow], measure);
    expect(geometryOf(arrow).line.at(-2)).toBe(297);
  });

  it("is not cut where the target is missing", () => {
    const arrow = line({ x2: 350, end: { id: "gone", fx: 0.5, fy: 0.5 } });
    deriveConnectors([arrow], measure);
    expect(geometryOf(arrow).line.at(-2)).toBe(350);
  });
});

describe("bending (move-and-resize spec, 'Bend a connector')", () => {
  it("turns a straight connector into a curve through the pointer", () => {
    const bent = bentTo(line(), { x: 100, y: 80 });
    expect(bent).toMatchObject({ route: "curve", bend: 80 });
    expect(bendHandle(bent)).toEqual({ x: 100, y: 80 });
  });

  it("moves the middle segment of an elbow across with the pointer", () => {
    const o = line({ x1: 0, y1: 0, x2: 200, y2: 100, route: "elbow" });
    expect(bendHandle(o)).toEqual({ x: 100, y: 50 });
    const bent = bentTo(o, { x: 150, y: 70 });
    expect(bent.bend).toBe(50);
    expect(connectorGeometry(bent).line).toEqual([0, 0, 150, 0, 150, 100, 200, 100]);
  });

  it("scales a bend with a resize", () => {
    expect(transform(line({ route: "curve", bend: 40 }), { sx: 2, sy: 2, tx: 0, ty: 0 })).toMatchObject({ bend: 80, x2: 400 });
  });
});
