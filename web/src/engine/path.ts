// Paths: one description for the canvas, the SVG export and the points hit tests use.

/** One step of a path: move, line, quadratic or cubic curve or close. */
export type Seg = { op: "M"; p: [number, number] } | { op: "L"; p: [number, number] } | { op: "Q"; p: [number, number, number, number] } | { op: "C"; p: [number, number, number, number, number, number] } | { op: "Z" };

/** The line through `points`, a flat list, back to its start with `closed`. */
export function polySegs(points: readonly number[], closed = false): Seg[] {
  const out: Seg[] = [];
  for (let i = 0; i + 1 < points.length; i += 2) out.push({ op: i === 0 ? "M" : "L", p: [points[i], points[i + 1]] });
  if (closed) out.push({ op: "Z" });
  return out;
}

/** Steps per cubic curve when a path is cut into a polygon. */
const CURVE_STEPS = 12;

/** The points along `segs` as a flat list x0, y0, x1, y1, ..., curves cut into short lines;
 * closing steps add no point. */
export function sample(segs: readonly Seg[]): number[] {
  const out: number[] = [];
  let px = 0;
  let py = 0;
  for (const s of segs) {
    if (s.op === "M" || s.op === "L") {
      [px, py] = s.p;
      out.push(px, py);
    } else if (s.op === "Q") {
      const [x1, y1, x2, y2] = s.p;
      for (let i = 1; i <= CURVE_STEPS; i++) {
        const t = i / CURVE_STEPS;
        const u = 1 - t;
        out.push(u * u * px + 2 * u * t * x1 + t * t * x2, u * u * py + 2 * u * t * y1 + t * t * y2);
      }
      px = x2;
      py = y2;
    } else if (s.op === "C") {
      const [x1, y1, x2, y2, x3, y3] = s.p;
      for (let i = 1; i <= CURVE_STEPS; i++) {
        const t = i / CURVE_STEPS;
        const u = 1 - t;
        out.push(u * u * u * px + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * py + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
      }
      px = x3;
      py = y3;
    }
  }
  return out;
}

/** Draws `segs` as the current path of a canvas context (or a Path2D). */
export function tracePath(ctx: CanvasPath, segs: readonly Seg[]): void {
  for (const s of segs) {
    if (s.op === "M") ctx.moveTo(...s.p);
    else if (s.op === "L") ctx.lineTo(...s.p);
    else if (s.op === "Q") ctx.quadraticCurveTo(...s.p);
    else if (s.op === "C") ctx.bezierCurveTo(...s.p);
    else ctx.closePath();
  }
}

/** `segs` as the `d` of an SVG path, each number written by `n`. */
export function svgPath(segs: readonly Seg[], n: (v: number) => string): string {
  return segs.map((s) => (s.op === "Z" ? "Z" : `${s.op}${s.p.map(n).join(" ")}`)).join(" ");
}
