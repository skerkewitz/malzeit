// The smooth curve through a stroke's points: quadratic Bézier segments from midpoint to
// midpoint, with the points as control points. Neighbouring segments share their tangent at
// each midpoint, so the curve has no corners.
import type { Seg } from "./path";

interface Place {
  x: number;
  y: number;
}

/** True when all points of the stroke are the same, so it is drawn as a dot. */
export function isDot(points: number[]): boolean {
  for (let i = 2; i < points.length; i += 2) {
    if (points[i] !== points[0] || points[i + 1] !== points[1]) return false;
  }
  return true;
}

/** The step from `b` to `c` of the smooth line through a, b, c and d: the curve of a curved connector (connectorPath.ts, a centripetal
 * Catmull-Rom curve), written as a cubic Bezier curve, which is the same line. */
export function curveThrough(a: Place, b: Place, c: Place, d: Place): Seg {
  const knot = (p: Place, q: Place) => Math.max(Math.sqrt(Math.hypot(q.x - p.x, q.y - p.y)), 1e-6);
  const [k1, k2, k3] = [knot(a, b), knot(b, c), knot(c, d)];
  /** How far the handle at `p` lies from it along one axis: `on` is the step of the curve there, `by` the one beside it. */
  const handle = (on: number, by: number, k: number) => (k * k * on + k2 * k2 * by) / (3 * k * (k + k2));
  return {
    op: "C",
    p: [
      b.x + handle(c.x - b.x, b.x - a.x, k1),
      b.y + handle(c.y - b.y, b.y - a.y, k1),
      c.x + handle(b.x - c.x, c.x - d.x, k3),
      c.y + handle(b.y - c.y, c.y - d.y, k3),
      c.x,
      c.y,
    ],
  };
}

export function curveSegments(points: number[]): Seg[] {
  const n = points.length / 2;
  if (n < 2) return [];
  const x = (i: number) => points[2 * i];
  const y = (i: number) => points[2 * i + 1];
  const segments: Seg[] = [{ op: "M", p: [x(0), y(0)] }];
  if (n === 2) {
    segments.push({ op: "L", p: [x(1), y(1)] });
    return segments;
  }
  segments.push({ op: "L", p: [(x(0) + x(1)) / 2, (y(0) + y(1)) / 2] });
  for (let i = 1; i < n - 1; i++) {
    segments.push({ op: "Q", p: [x(i), y(i), (x(i) + x(i + 1)) / 2, (y(i) + y(i + 1)) / 2] });
  }
  segments.push({ op: "L", p: [x(n - 1), y(n - 1)] });
  return segments;
}
