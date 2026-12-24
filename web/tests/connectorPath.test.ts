import { describe, expect, it } from "vitest";
import { connectorGeometry, controlPoints, elbowHandles, elbowSegmentMoved, elbowTidied, geometryOf, isPlainLine, nearestOnLine, reversedVia, segmentHandles, viaOf, withPointAdded, withPointMoved, withPointRemoved } from "../src/engine/connectorPath";
import { bindTo, deriveConnectors, type Target } from "../src/engine/connectors";
import { arrowHeadLength } from "../src/engine/geometry";
import { distanceToPolyline, pointInLoop } from "../src/engine/box";
import { SHAPE_KINDS, SHAPE_MEANINGS } from "../src/engine/shapes";
import { reshaped } from "../src/engine/style";
import type { Measure } from "../src/engine/text";
import { connectionPoint } from "../src/engine/tools/dots";
import { bounds, outlinePoints, transform } from "../src/engine/transform";
import type { BoardObject, ConnectorObject, FrameObject, ShapeObject } from "../src/engine/types";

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

  describe("the side nearest on the board", () => {
    type Side = "left" | "right" | "top" | "bottom";
    const FAR: Record<Side, readonly [number, number]> = { left: [-3000, 700], right: [3000, 700], top: [700, -3000], bottom: [700, 3000] };
    /** Whether an elbow from the place (fx, fy) of a shape of `w` x `h` to an end far beyond `side` leaves it there. */
    const leavesBy = (side: Side, w: number, h: number, fx: number, fy: number, props: Partial<ConnectorObject> = {}, shape: ShapeObject = box("a", 0, 0)) => {
      const target: ShapeObject = { ...shape, w, h };
      const o = line({ x1: fx * w, y1: fy * h, x2: FAR[side][0], y2: FAR[side][1], route: "elbow", start: { id: "a", fx, fy }, ...props });
      deriveConnectors([target, o], measure);
      const [x, y, nx, ny] = geometryOf(o).path;
      return side === (nx < x ? "left" : nx > x ? "right" : ny < y ? "top" : "bottom");
    };

    it("is found by distance and not by the share of the box", () => {
      expect(leavesBy("top", 500, 80, 0.14, 0.25)).toBe(true);
      expect(leavesBy("bottom", 500, 80, 0.86, 0.75)).toBe(true);
      expect(leavesBy("left", 80, 500, 0.25, 0.14)).toBe(true);
      expect(leavesBy("right", 80, 500, 0.75, 0.86)).toBe(true);
    });

    it("is the same for an elbow shaped by hand", () => {
      expect(leavesBy("top", 500, 80, 0.14, 0.25, { legs: [{ axis: "y", t: 0, d: -100 }] })).toBe(true);
      expect(leavesBy("bottom", 500, 80, 0.14, 0.75, { bend: 10 })).toBe(true);
    });

    it("is left or right where two are as near, whatever rounding makes of it", () => {
      for (const [w, h] of [[500, 80], [80, 500], [100, 100], [333.3, 77.7]]) {
        for (const d of [0, 0.1, 7.7, 20, 33.3]) {
          for (const fy of [d / h, (h - d) / h]) {
            expect(leavesBy("left", w, h, d / w, fy), `${w} x ${h}, ${d}`).toBe(true);
            expect(leavesBy("right", w, h, (w - d) / w, fy), `${w} x ${h}, ${d}`).toBe(true);
          }
        }
      }
    });

    it("stays the side of a connection point, also where the outline is far inside the box", () => {
      const kinds = [...SHAPE_KINDS, ...SHAPE_MEANINGS.flatMap((m) => m.shapes)].map(({ kind }) => reshaped(box("a", 0, 0), kind) as ShapeObject);
      const triangle: ShapeObject = { ...box("a", 0, 0, "polygon"), corners: [[0.5, 0], [1, 1], [0, 1]] };
      for (const shape of [...kinds, triangle]) {
        for (const [w, h] of [[500, 40], [40, 500], [100, 100]]) {
          const target: ShapeObject = { ...shape, w, h };
          for (const side of ["left", "right", "top", "bottom"] as const) {
            const p = connectionPoint(target, side, measure);
            const { fx, fy } = bindTo(target, p.x, p.y, measure);
            expect(leavesBy(side, w, h, fx, fy, {}, shape), `${shape.shape}, ${w} x ${h}, ${side}`).toBe(true);
          }
        }
      }
    });
  });

  it("has one corner when one end leaves sideways and the other up or down", () => {
    const o = line({ x1: 100, y1: 50, x2: 350, y2: 200, route: "elbow", start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0.5, fy: 0 } });
    const outlines = { start: square(0, 0), end: square(300, 200) };
    expect(connectorGeometry(o, outlines).line).toEqual([100, 50, 350, 50, 350, 200]);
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

  it("has nine shapes, each a head but none", () => {
    for (const head of ["arrow", "triangle", "hollow-triangle", "diamond", "hollow-diamond", "circle", "bar", "cross"] as const) {
      expect(connectorGeometry(line({ endHead: head })).heads).toHaveLength(1);
    }
    expect(connectorGeometry(line({ endHead: "none" })).heads).toHaveLength(0);
  });

  it("draws a cross with both strokes over the line's end, and no line beyond their middle", () => {
    const g = connectorGeometry(line({ endHead: "cross" }));
    const r = arrowHeadLength(3) / 3;
    expect(g.line.at(-2)).toBeCloseTo(200 - r);
    const [x1, y1, x2, y2, mx, my, x3, y3, x4, y4] = g.heads[0]!.points as [number, number, number, number, number, number, number, number, number, number];
    expect([x1 + x2, y1 + y2, x3 + x4, y3 + y4].map((v) => v / 2)).toEqual([mx, my, mx, my].map((v) => expect.closeTo(v, 6)));
    expect(Math.max(...g.outline.filter((_, i) => i % 2 === 0))).toBeCloseTo(200);
  });

  it("calls a straight connector without heads a line", () => {
    expect(isPlainLine(line())).toBe(true);
    expect(isPlainLine(line({ endHead: "arrow" }))).toBe(false);
    expect(isPlainLine(line({ route: "curve" }))).toBe(false);
  });
});

describe("ends at a frame (connectors spec, 'Connectors come to a frame from either side')", () => {
  const frame: FrameObject = { id: "f", type: "frame", x: 0, y: 0, w: 400, h: 300, name: "F" };
  const drawn = (props: Partial<ConnectorObject>, ...others: BoardObject[]) => {
    const o = line({ endHead: "arrow", ...props });
    deriveConnectors([frame, ...others, o], measure);
    return geometryOf(o).path;
  };
  const right = { id: "f", fx: 1, fy: 0.5 };
  const left = { id: "f", fx: 0, fy: 0.5 };

  it("stops the head on the side it comes from", () => {
    // Half of the arrow, 3 wide.
    expect(drawn({ x1: 200, y1: 150, x2: 400, y2: 150, end: right }).slice(-2)).toEqual([398.5, 150]);
    expect(drawn({ x1: 600, y1: 150, x2: 400, y2: 150, end: right }).slice(-2)).toEqual([401.5, 150]);
  });

  it("is drawn across the frame to its far edge", () => {
    expect(drawn({ x1: 600, y1: 150, x2: 0, y2: 150, end: left })).toEqual([600, 150, 1.5, 150]);
  });

  it("runs an elbow to the edge from inside when the other end is inside", () => {
    const a = box("a", 50, 20);
    expect(drawn({ x1: 150, y1: 70, x2: 400, y2: 150, route: "elbow", start: { id: "a", fx: 1, fy: 0.5 }, end: right }, a)).toEqual([150, 70, 275, 70, 275, 150, 398.5, 150]);
  });

  it("runs an elbow to the edge from outside when the other end is outside", () => {
    expect(drawn({ x1: 500, y1: 70, x2: 400, y2: 150, route: "elbow", end: right }).slice(-4)).toEqual([462, 150, 401.5, 150]);
  });
});

describe("ends drawn up to the outline (connectors spec)", () => {
  const boxB = box("b", 300, -50);

  it("cuts an arrow into a box at its outline, with the head's painted tip at its outer edge", () => {
    const arrow = line({ x2: 350, endHead: "arrow", end: { id: "b", fx: 0.5, fy: 0.5 } });
    const board: BoardObject[] = [boxB, arrow];
    deriveConnectors(board, measure);
    const g = geometryOf(arrow);
    // Half the outline and half the arrow, both 3 wide.
    expect(g.line.at(-2)).toBeCloseTo(297);
    expect(near(g.heads[0]!.points, 1)).toEqual([297, 0]);
  });

  describe("the tip of a head", () => {
    const kinds = [
      ...[...SHAPE_KINDS, ...SHAPE_MEANINGS.flatMap((m) => m.shapes)].map(({ kind }) => reshaped({ ...box("b", 300, 200), w: 160, h: 100, width: 5 }, kind) as Target),
      { id: "b", type: "note", x: 300, y: 200, w: 120, h: 120, text: "", color: "#a5d8ff" } as Target,
      { id: "b", type: "image", x: 300, y: 200, w: 120, h: 60, picture: "p" } as Target,
      { id: "b", type: "text", x: 300, y: 200, text: "hello", size: 20, color: "#1e1e1e" } as Target,
    ];
    const tipOf = (arrow: ConnectorObject, target: Target) => {
      deriveConnectors([target, arrow], measure);
      return geometryOf(arrow).path.slice(-2) as [number, number];
    };

    it.each(["straight", "curve", "elbow"] as const)("keeps half both widths from every outline, from 72 directions (%s)", (route) => {
      for (const target of kinds) {
        const b = bounds(target, measure);
        const loop = outlinePoints(target, measure);
        const gap = (9 + (target.type === "shape" ? 5 : 0)) / 2;
        const [x, y] = [b.x + b.w / 2, b.y + b.h / 2];
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const tip = tipOf(line({ x1: x + 400 * Math.cos(a), y1: y + 400 * Math.sin(a), x2: x, y2: y, width: 9, endHead: "arrow", ...(route !== "straight" && { route }), end: { id: "b", fx: 0.5, fy: 0.5 } }), target);
          const label = `${target.type} ${target.type === "shape" ? target.shape : ""} ${i * 5}°`;
          expect(distanceToPolyline(tip[0], tip[1], [...loop, loop[0], loop[1]]), label).toBeCloseTo(gap, 4);
          expect(pointInLoop(tip[0], tip[1], loop), label).toBe(false);
        }
      }
    });

    it("keeps the distance at a connection point and just outside, not farther out", () => {
      const at = (x2: number) => tipOf(line({ x2, endHead: "arrow", end: { id: "b", fx: (x2 - 300) / 100, fy: 0.5 } }), boxB)[0];
      expect([at(300), at(299), at(295)]).toEqual([297, 297, 295]);
    });

    it("turns an elbow only behind the tip of a very wide arrow", () => {
      const wide = line({ x1: 50, y1: 400, x2: 300, y2: 0, width: 50, endHead: "arrow", route: "elbow", end: { id: "b", fx: 0, fy: 0.5 } });
      deriveConnectors([boxB, wide], measure);
      const [ax, ay, tx, ty] = geometryOf(wide).path.slice(-4);
      expect([tx, ty, ay]).toEqual([273.5, 0, 0]);
      expect(ax).toBeLessThan(tx);
    });

    it("stays on the outline where there is no room, and at the far side of its object", () => {
      const close = line({ x1: 298, x2: 300, endHead: "arrow", end: { id: "b", fx: 0, fy: 0.5 } });
      expect(tipOf(close, boxB)).toEqual([300, 0]);
      const through = line({ x2: 400, endHead: "arrow", end: { id: "b", fx: 1, fy: 0.5 } });
      expect(tipOf(through, boxB)).toEqual([400, 0]);
    });

    it("lets an end without a head join the outline", () => {
      expect(tipOf(line({ x2: 350, end: { id: "b", fx: 0.5, fy: 0.5 } }), boxB)[0]).toBeCloseTo(300);
    });
  });

  it("leaves the centre of a wide box by the side with the most room to the other end", () => {
    const wide = [0, 0, 400, 0, 400, 50, 0, 50];
    const from = (x2: number, y2: number) => connectorGeometry(line({ x1: 200, y1: 25, x2, y2, route: "elbow", start: { id: "a", fx: 0.5, fy: 0.5 } }), { start: wide, end: null }).path.slice(0, 2);
    expect(from(350, 125)).toEqual([200, 50]);
    expect(from(700, 125)).toEqual([400, 25]);
    expect(from(-300, 0)).toEqual([0, 25]);
    expect(from(250, -200)).toEqual([200, 0]);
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

describe("an elbow's segments (move-and-resize spec, 'Shape an elbow by its segments')", () => {
  const free = line({ x1: 0, y1: 0, x2: 200, y2: 100, route: "elbow" });
  /** From the right side of the box at (0, 0) to the left side of the box at (300, 200). */
  const stuck = line({ x1: 100, y1: 50, x2: 300, y2: 250, route: "elbow", start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 } });
  const outlines = { start: square(0, 0), end: square(300, 200) };
  const way = (o: ConnectorObject, at?: Parameters<typeof connectorGeometry>[1]) => connectorGeometry(o, at).line.map((v) => Math.round(v * 1000) / 1000);
  const straight = (points: number[]) => {
    for (let i = 0; i + 3 < points.length; i += 2) expect(points[i] === points[i + 2] || points[i + 1] === points[i + 3], `${points}`).toBe(true);
  };

  it("has a handle in the middle of each segment, the first and last of which add segments", () => {
    expect(elbowHandles(free).map((h) => [h.x, h.y, h.axis, h.adds])).toEqual([[50, 0, "y", true], [100, 50, "x", false], [150, 100, "y", true]]);
    expect(elbowHandles(line())).toEqual([]);
  });

  it("moves the middle segment of a computed elbow by its bend", () => {
    const bent = elbowSegmentMoved(free, 1, 150);
    expect(bent).toEqual({ ...free, bend: 50 });
    expect(way(bent)).toEqual([0, 0, 150, 0, 150, 100, 200, 100]);
  });

  it("adds a segment at a free end and two at a stuck one", () => {
    expect(way(elbowSegmentMoved(free, 0, -40))).toEqual([0, 0, 0, -40, 100, -40, 100, 100, 200, 100]);
    const moved = elbowSegmentMoved(stuck, 0, -30, outlines);
    expect(way(moved, outlines)).toEqual([100, 50, 124, 50, 124, -30, 200, -30, 200, 250, 300, 250]);
    expect(moved.legs).toHaveLength(3);
    expect(moved).not.toHaveProperty("bend");
    expect(way(elbowSegmentMoved(stuck, 2, 330, outlines), outlines)).toEqual([100, 50, 200, 50, 200, 330, 276, 330, 276, 250, 300, 250]);
  });

  it("goes round something between two boxes side by side", () => {
    const level = line({ x1: 100, y1: 50, x2: 300, y2: 50, route: "elbow", start: { id: "a", fx: 1, fy: 0.5 }, end: { id: "b", fx: 0, fy: 0.5 } });
    const at = { start: square(0, 0), end: square(300, 0) };
    expect(elbowHandles(level, at)).toHaveLength(1);
    expect(way(elbowSegmentMoved(level, 0, -60, at), at)).toEqual([100, 50, 124, 50, 124, -60, 276, -60, 276, 50, 300, 50]);
  });

  it("slides an inner segment and leaves the others", () => {
    const five = elbowSegmentMoved(stuck, 0, -30, outlines);
    expect(way(elbowSegmentMoved(five, 3, 230, outlines), outlines)).toEqual([100, 50, 124, 50, 124, -30, 230, -30, 230, 250, 300, 250]);
  });

  it("stays horizontal and vertical when an end moves, with the detour at its start (connectors spec, 'An elbow keeps its segments')", () => {
    const five = elbowSegmentMoved(stuck, 0, -30, outlines);
    const lower = { ...five, y2: 450, x2: 500 };
    const points = way(lower, { start: outlines.start, end: square(500, 400) });
    straight(points);
    expect(points.slice(0, 5)).toEqual([100, 50, 124, 50, 124]);
    expect(points.slice(-4)).toEqual([points[points.length - 4], 450, 500, 450]);
  });

  it("keeps a segment clear of the box its end leaves", () => {
    const five = elbowSegmentMoved(stuck, 0, -30, outlines);
    const inside = elbowSegmentMoved(five, 1, 40, outlines);
    expect(way(inside, outlines).slice(0, 4)).toEqual([100, 50, 112, 50]);
  });

  it("runs a stub first when the end sticks to another side than before", () => {
    const five = elbowSegmentMoved(stuck, 0, -30, outlines);
    // The start now leaves by the top of the box.
    const turned = { ...five, x1: 50, y1: 0, start: { id: "a", fx: 0.5, fy: 0 } };
    const points = way(turned, outlines);
    straight(points);
    expect(points.slice(0, 4)).toEqual([50, 0, 50, -24]);
  });

  it("lines up with a parallel neighbour within the snap, and joins it again", () => {
    const five = elbowSegmentMoved(stuck, 0, -30, outlines);
    // The leg beside the box goes: the end's stub runs the same way.
    const tidy = elbowTidied(five, outlines);
    expect(tidy.legs?.map((l) => l.axis)).toEqual(["y", "x"]);
    expect(way(tidy, outlines)).toEqual(way(five, outlines));
    expect(elbowTidied(tidy, outlines)).toBe(tidy);
    // Back to the height of the start: only the middle segment is left.
    const back = elbowTidied(elbowSegmentMoved(five, 2, 46, outlines, 6), outlines);
    expect(way(back, outlines)).toEqual([100, 50, 200, 50, 200, 250, 300, 250]);
    expect(back.legs ?? []).toHaveLength(0);
    // Beyond the snap it stays.
    expect(elbowTidied(elbowSegmentMoved(five, 2, 43, outlines, 6), outlines).legs).toHaveLength(2);
  });

  it("scales a bend and the legs with a resize", () => {
    expect(transform(line({ route: "elbow", bend: 40 }), { sx: 2, sy: 2, tx: 0, ty: 0 })).toMatchObject({ bend: 80, x2: 400 });
    const moved = elbowSegmentMoved(free, 0, -40);
    expect(way(transform(moved, { sx: 2, sy: 3, tx: 10, ty: 0 }) as ConnectorObject)).toEqual([10, 0, 10, -120, 210, -120, 210, 300, 410, 300]);
  });
});
