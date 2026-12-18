// The smooth curve through a stroke's points: quadratic Bézier segments from midpoint to
// midpoint, with the points as control points. Neighbouring segments share their tangent at
// each midpoint, so the curve has no corners.

export type Segment =
  | { kind: "move"; x: number; y: number }
  | { kind: "line"; x: number; y: number }
  | { kind: "quad"; cx: number; cy: number; x: number; y: number };

/** True when all points of the stroke are the same, so it is drawn as a dot. */
export function isDot(points: number[]): boolean {
  for (let i = 2; i < points.length; i += 2) {
    if (points[i] !== points[0] || points[i + 1] !== points[1]) return false;
  }
  return true;
}

export function curveSegments(points: number[]): Segment[] {
  const n = points.length / 2;
  if (n < 2) return [];
  const x = (i: number) => points[2 * i];
  const y = (i: number) => points[2 * i + 1];
  const segments: Segment[] = [{ kind: "move", x: x(0), y: y(0) }];
  if (n === 2) {
    segments.push({ kind: "line", x: x(1), y: y(1) });
    return segments;
  }
  segments.push({ kind: "line", x: (x(0) + x(1)) / 2, y: (y(0) + y(1)) / 2 });
  for (let i = 1; i < n - 1; i++) {
    segments.push({ kind: "quad", cx: x(i), cy: y(i), x: (x(i) + x(i + 1)) / 2, y: (y(i) + y(i + 1)) / 2 });
  }
  segments.push({ kind: "line", x: x(n - 1), y: y(n - 1) });
  return segments;
}

/** Adds the stroke's curve to the context's current path. */
export function traceCurve(ctx: CanvasRenderingContext2D, points: number[]): void {
  for (const s of curveSegments(points)) {
    if (s.kind === "move") ctx.moveTo(s.x, s.y);
    else if (s.kind === "line") ctx.lineTo(s.x, s.y);
    else ctx.quadraticCurveTo(s.cx, s.cy, s.x, s.y);
  }
}
