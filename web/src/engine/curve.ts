// The smooth curve through a stroke's points: quadratic Bézier segments from midpoint to
// midpoint, with the points as control points. Neighbouring segments share their tangent at
// each midpoint, so the curve has no corners.
import type { Seg } from "./path";

/** True when all points of the stroke are the same, so it is drawn as a dot. */
export function isDot(points: number[]): boolean {
  for (let i = 2; i < points.length; i += 2) {
    if (points[i] !== points[0] || points[i + 1] !== points[1]) return false;
  }
  return true;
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
