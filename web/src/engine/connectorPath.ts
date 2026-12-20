// Prototype for #77: the way a connector runs (straight, elbow or curve), its heads and its
// dash. Everything here is derived from the connector's ends, bindings and `bend`, so it follows
// its targets whenever the bound ends move (ADR-6HRMMRE9).
import { ARROW_HEAD_ANGLE, arrowHeadLength } from "./geometry";
import type { Binding, HeadShape, LineObject, Route } from "./types";

type Vec = { x: number; y: number };

/** How far an elbow runs straight out of the side of its target before it turns. */
const STUB = 24;

export function routeOf(o: LineObject): Route {
  return o.route ?? "straight";
}

export function headsOf(o: LineObject): { start: HeadShape; end: HeadShape } {
  return { start: o.startHead ?? "none", end: o.endHead ?? (o.type === "arrow" ? "arrow" : "none") };
}

export function connectorDash(o: LineObject): number[] {
  if (o.dash === "dashed") return [4 * o.width, 3 * o.width];
  if (o.dash === "dotted") return [0, 2 * o.width];
  return [];
}

/** The side of its target's box an end bound at `b` leaves from, as a unit vector. */
function sideOf(b: Binding): Vec {
  const d = [b.fx, 1 - b.fx, b.fy, 1 - b.fy];
  const i = d.indexOf(Math.min(...d));
  return [{ x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 1 }][i];
}

function dominant(dx: number, dy: number): Vec {
  return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
}

interface Elbow {
  points: number[];
  /** The middle of the segment the bend moves, and the axis it moves along. */
  handle: (Vec & { axis: "x" | "y"; base: number }) | null;
}

function elbow(o: LineObject): Elbow {
  const dx = o.x2 - o.x1;
  const dy = o.y2 - o.y1;
  const d1 = o.start ? sideOf(o.start) : dominant(dx, dy);
  const d2 = o.end ? sideOf(o.end) : dominant(-dx, -dy);
  const s1 = o.start ? STUB : 0;
  const s2 = o.end ? STUB : 0;
  const a = { x: o.x1 + d1.x * s1, y: o.y1 + d1.y * s1 };
  const b = { x: o.x2 + d2.x * s2, y: o.y2 + d2.y * s2 };
  const bend = o.bend ?? 0;
  const pts: Vec[] = [{ x: o.x1, y: o.y1 }, a];
  let handle: Elbow["handle"] = null;
  if (d1.x !== 0 && d2.x !== 0) {
    const base = (a.x + b.x) / 2;
    const mx = base + bend;
    pts.push({ x: mx, y: a.y }, { x: mx, y: b.y });
    handle = { x: mx, y: (a.y + b.y) / 2, axis: "x", base };
  } else if (d1.y !== 0 && d2.y !== 0) {
    const base = (a.y + b.y) / 2;
    const my = base + bend;
    pts.push({ x: a.x, y: my }, { x: b.x, y: my });
    handle = { x: (a.x + b.x) / 2, y: my, axis: "y", base };
  } else if (d1.x !== 0) {
    pts.push({ x: b.x, y: a.y });
  } else {
    pts.push({ x: a.x, y: b.y });
  }
  pts.push(b, { x: o.x2, y: o.y2 });
  const flat: number[] = [];
  for (const p of pts) {
    const n = flat.length;
    if (n >= 2 && Math.abs(flat[n - 2] - p.x) < 1e-9 && Math.abs(flat[n - 1] - p.y) < 1e-9) continue;
    flat.push(p.x, p.y);
  }
  return { points: flat, handle };
}

/** The unit normal of the chord, to the left of start to end. */
function normal(o: LineObject): Vec {
  const len = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1;
  return { x: -(o.y2 - o.y1) / len, y: (o.x2 - o.x1) / len };
}

/** The control point of a curve; the curve passes through the chord's middle pushed sideways
 * by `bend`. */
function control(o: LineObject): Vec {
  const n = normal(o);
  const bend = o.bend ?? 0;
  return { x: (o.x1 + o.x2) / 2 + 2 * bend * n.x, y: (o.y1 + o.y2) / 2 + 2 * bend * n.y };
}

const CURVE_STEPS = 24;

/** Points along the connector's line, without heads, as a flat list. */
export function connectorPoints(o: LineObject): number[] {
  const route = routeOf(o);
  if (route === "elbow") return elbow(o).points;
  if (route === "curve" && (o.bend ?? 0) !== 0) {
    const c = control(o);
    const out: number[] = [];
    for (let i = 0; i <= CURVE_STEPS; i++) {
      const t = i / CURVE_STEPS;
      const u = 1 - t;
      out.push(u * u * o.x1 + 2 * u * t * c.x + t * t * o.x2, u * u * o.y1 + 2 * u * t * c.y + t * t * o.y2);
    }
    return out;
  }
  return [o.x1, o.y1, o.x2, o.y2];
}

/** Adds the connector's line, without heads, to the context's path. */
export function traceConnector(ctx: CanvasRenderingContext2D | Path2D, o: LineObject): void {
  if (routeOf(o) === "curve" && (o.bend ?? 0) !== 0) {
    const c = control(o);
    ctx.moveTo(o.x1, o.y1);
    ctx.quadraticCurveTo(c.x, c.y, o.x2, o.y2);
    return;
  }
  const p = connectorPoints(o);
  ctx.moveTo(p[0], p[1]);
  for (let i = 2; i + 1 < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
}

/** SVG path data of the connector's line. */
export function connectorPathData(o: LineObject, n: (v: number) => string): string {
  if (routeOf(o) === "curve" && (o.bend ?? 0) !== 0) {
    const c = control(o);
    return `M${n(o.x1)} ${n(o.y1)}Q${n(c.x)} ${n(c.y)} ${n(o.x2)} ${n(o.y2)}`;
  }
  const p = connectorPoints(o);
  let d = `M${n(p[0])} ${n(p[1])}`;
  for (let i = 2; i + 1 < p.length; i += 2) d += `L${n(p[i])} ${n(p[i + 1])}`;
  return d;
}

/** A head: the polyline that draws it, whether it is closed, and whether it is filled. */
export interface Head {
  points: number[];
  closed: boolean;
  filled: boolean;
}

/** The head `shape` at (x, y), pointing along the unit vector u. */
function head(shape: HeadShape, x: number, y: number, ux: number, uy: number, width: number): Head | null {
  const L = arrowHeadLength(width);
  const nx = -uy;
  const ny = ux;
  const at = (back: number, side: number) => [x - ux * back + nx * side, y - uy * back + ny * side];
  const wing = Math.tan(ARROW_HEAD_ANGLE) * L * Math.cos(ARROW_HEAD_ANGLE);
  const back = L * Math.cos(ARROW_HEAD_ANGLE);
  switch (shape) {
    case "none":
      return null;
    case "arrow":
      return { points: [...at(back, wing), x, y, ...at(back, -wing)], closed: false, filled: false };
    case "triangle":
      return { points: [...at(back, wing), x, y, ...at(back, -wing)], closed: true, filled: true };
    case "diamond":
      return { points: [x, y, ...at(L / 2, L / 3), ...at(L, 0), ...at(L / 2, -L / 3)], closed: true, filled: true };
    case "circle": {
      const r = L / 3;
      const pts: number[] = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        pts.push(x - ux * r + Math.cos(a) * r, y - uy * r + Math.sin(a) * r);
      }
      return { points: pts, closed: true, filled: true };
    }
    case "bar":
      return { points: [...at(0, L / 2), ...at(0, -L / 2)], closed: false, filled: false };
  }
}

/** The heads of the connector, at the start and the end. */
export function connectorHeads(o: LineObject): Head[] {
  const p = connectorPoints(o);
  const n = p.length;
  const heads = headsOf(o);
  const out: Head[] = [];
  const unit = (dx: number, dy: number): [number, number] => {
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  };
  // The direction at an end: along the curve's tangent there, which for a curve is towards
  // its control point.
  let s: [number, number];
  let e: [number, number];
  if (routeOf(o) === "curve" && (o.bend ?? 0) !== 0) {
    const c = control(o);
    s = unit(o.x1 - c.x, o.y1 - c.y);
    e = unit(o.x2 - c.x, o.y2 - c.y);
  } else {
    s = unit(p[0] - p[2], p[1] - p[3]);
    e = unit(p[n - 2] - p[n - 4], p[n - 1] - p[n - 3]);
  }
  const a = head(heads.start, o.x1, o.y1, s[0], s[1], o.width);
  const b = head(heads.end, o.x2, o.y2, e[0], e[1], o.width);
  if (a) out.push(a);
  if (b) out.push(b);
  return out;
}

/** Draws the heads, solid whatever the line's dash, in the current stroke style. */
export function drawHeads(ctx: CanvasRenderingContext2D, o: LineObject): void {
  for (const h of connectorHeads(o)) {
    ctx.beginPath();
    ctx.moveTo(h.points[0], h.points[1]);
    for (let i = 2; i + 1 < h.points.length; i += 2) ctx.lineTo(h.points[i], h.points[i + 1]);
    if (h.closed) ctx.closePath();
    if (h.filled) {
      ctx.fillStyle = o.color;
      ctx.fill();
    }
    ctx.setLineDash([]);
    ctx.stroke();
  }
}

/** Every point of the connector, its heads included, for bounds and hit tests. */
export function connectorOutline(o: LineObject): number[] {
  return [...connectorPoints(o), ...connectorHeads(o).flatMap((h) => h.points)];
}

/** Where the handle that bends the connector is, or null where it has none. */
export function bendHandle(o: LineObject): Vec | null {
  const route = routeOf(o);
  if (route === "elbow") {
    const h = elbow(o).handle;
    return h && { x: h.x, y: h.y };
  }
  const n = normal(o);
  const bend = route === "curve" ? (o.bend ?? 0) : 0;
  return { x: (o.x1 + o.x2) / 2 + bend * n.x, y: (o.y1 + o.y2) / 2 + bend * n.y };
}

/** The connector with its middle dragged to `p`: an elbow moves its middle segment, anything
 * else becomes a curve through `p`. */
export function bentTo(o: LineObject, p: Vec): LineObject {
  if (routeOf(o) === "elbow") {
    const h = elbow(o).handle;
    if (!h) return o;
    return { ...o, bend: (h.axis === "x" ? p.x : p.y) - h.base };
  }
  const n = normal(o);
  const bend = (p.x - (o.x1 + o.x2) / 2) * n.x + (p.y - (o.y1 + o.y2) / 2) * n.y;
  return { ...o, route: "curve", bend };
}
