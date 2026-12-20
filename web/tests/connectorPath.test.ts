import { describe, expect, it } from "vitest";
import { connectorGeometry, controlPoints, elbowHandle, elbowMovedTo, geometryOf, isPlainLine, nearestOnLine, reversedVia, segmentHandles, viaOf, withPointAdded, withPointMoved, withPointRemoved } from "../src/engine/connectorPath";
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
    expect(elbowHandle(o, outlines)).toBeNull();
  });

  it("draws a curve of format 5 through the middle pushed sideways by its bend (board-files spec, 'Curves of older malzeit')", () => {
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

/** How close `points` come to (x, y). */
const closest = (points: number[], x: number, y: number) => {
  let best = Infinity;
  for (let i = 0; i + 1 < points.length; i += 2) best = Math.min(best, Math.hypot(points[i] - x, points[i + 1] - y));
  return best;
};

describe("control points (connectors spec, ADR-6HRZN130)", () => {
  it("reads an old bend as one point in the middle, to the left of the way", () => {
    expect(viaOf(line({ route: "curve", bend: 50 }))).toEqual([{ t: 0.5, dx: -0, dy: 50 }]);
    expect(viaOf(line({ bend: 50 }))).toEqual([]);
    expect(viaOf(line({ route: "elbow", via: [{ t: 0.5, dx: 0, dy: 9 }] }))).toEqual([]);
  });

  it("runs a straight connector in straight segments with sharp corners at the points (Around a box)", () => {
    const o = line({ x2: 300, via: [{ t: 0.25, dx: -75, dy: -100 }, { t: 0.75, dx: 75, dy: -100 }] });
    const points = connectorGeometry(o).line;
    expect(points).toEqual([0, 0, 0, -100, 300, -100, 300, 0]);
  });

  it("runs a curve as a smooth line through every point", () => {
    const o = line({ x2: 300, route: "curve", via: [{ t: 1 / 3, dx: 0, dy: -60 }, { t: 2 / 3, dx: 0, dy: 60 }] });
    const points = connectorGeometry(o).line;
    expect(closest(points, 100, -60)).toBeLessThan(0.01);
    expect(closest(points, 200, 60)).toBeLessThan(0.01);
    // No corner anywhere: neighbouring pieces turn by little.
    for (let i = 2; i + 3 < points.length; i += 2) {
      const a = Math.atan2(points[i + 1] - points[i - 1], points[i] - points[i - 2]);
      const b = Math.atan2(points[i + 3] - points[i + 1], points[i + 2] - points[i]);
      expect(Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))).toBeLessThan(0.3);
    }
  });

  it("follows the ends elastically: a point moves by its share of each end's movement (Only the near part bends)", () => {
    const o = line({ x2: 400, via: [0.25, 0.5, 0.75].map((t) => ({ t, dx: 0, dy: -50 })) });
    const before = controlPoints(o);
    const after = controlPoints({ ...o, y2: 200 });
    expect(after.map((p, i) => p.y - before[i].y)).toEqual([50, 100, 150]);
    expect(after.map((p, i) => p.x - before[i].x)).toEqual([0, 0, 0]);
  });

  it("keeps the points when the whole connector moves or scales them with a resize (Move the whole connector)", () => {
    const o = line({ via: [{ t: 0.5, dx: 10, dy: -40 }] });
    expect(controlPoints(transform(o, { sx: 1, sy: 1, tx: 100, ty: 0 }) as ConnectorObject)).toEqual([{ x: 210, y: -40 }]);
    expect(controlPoints(transform(o, { sx: 2, sy: 3, tx: 0, ty: 0 }) as ConnectorObject)).toEqual([{ x: 220, y: -120 }]);
  });

  it("adds a point on a segment, keeping the points ordered, and moves and removes it", () => {
    const one = withPointAdded(line(), 0, 0.5, { x: 100, y: 80 });
    expect(one.connector.via).toEqual([{ t: 0.5, dx: 0, dy: 80 }]);
    const two = withPointAdded(one.connector, 1, 0.5, { x: 150, y: 0 });
    expect(two.index).toBe(1);
    expect(two.connector.via!.map((v) => v.t)).toEqual([0.5, 0.75]);
    const moved = withPointMoved(two.connector, 0, { x: 100, y: 120 });
    expect(controlPoints(moved)[0]).toEqual({ x: 100, y: 120 });
    expect(withPointRemoved(withPointRemoved(moved, 0), 0)).not.toHaveProperty("via");
  });

  it("writes an old bend as a point once a point is edited, and drops the bend", () => {
    const moved = withPointMoved(line({ route: "curve", bend: 50 }), 0, { x: 100, y: 70 });
    expect(moved).not.toHaveProperty("bend");
    expect(moved.via).toEqual([{ t: 0.5, dx: 0, dy: 70 }]);
  });

  it("puts segment handles halfway along the drawn part, cut at a target's outline", () => {
    const o = line({ x1: 50, y1: 50, x2: 450, y2: 50, start: { id: "a", fx: 0.5, fy: 0.5 } });
    const [h] = segmentHandles(o, { start: square(0, 0), end: null });
    expect(h).toMatchObject({ x: 275, y: 50, length: 350, segment: 0 });
    expect(segmentHandles(line({ via: [{ t: 0.5, dx: 0, dy: 0 }] })).map((s) => s.x)).toEqual([50, 150]);
    expect(segmentHandles(line({ route: "elbow" }))).toEqual([]);
  });

  it("finds the segment nearest a point and the share of the way along it", () => {
    const o = line({ via: [{ t: 0.5, dx: 0, dy: 100 }] });
    const found = nearestOnLine(o, { x: 150, y: 52 });
    expect(found.segment).toBe(1);
    expect(found.f).toBeCloseTo(0.5, 1);
  });

  it("turns the points round with the connector", () => {
    expect(reversedVia([{ t: 0.25, dx: 1, dy: 2 }, { t: 0.5, dx: 3, dy: 4 }])).toEqual([{ t: 0.5, dx: 3, dy: 4 }, { t: 0.75, dx: 1, dy: 2 }]);
  });
});

describe("the elbow's handle (move-and-resize spec, 'Shape a connector with control points')", () => {
  it("moves the middle segment of an elbow across with the pointer", () => {
    const o = line({ x1: 0, y1: 0, x2: 200, y2: 100, route: "elbow" });
    expect(elbowHandle(o)).toEqual({ x: 100, y: 50 });
    const bent = elbowMovedTo(o, { x: 150, y: 70 });
    expect(bent.bend).toBe(50);
    expect(connectorGeometry(bent).line).toEqual([0, 0, 150, 0, 150, 100, 200, 100]);
  });

  it("has no handle on a straight or curved connector", () => {
    expect(elbowHandle(line())).toBeNull();
    expect(elbowMovedTo(line(), { x: 1, y: 1 })).toEqual(line());
  });

  it("scales a bend with a resize", () => {
    expect(transform(line({ route: "elbow", bend: 40 }), { sx: 2, sy: 2, tx: 0, ty: 0 })).toMatchObject({ bend: 80, x2: 400 });
  });
});
