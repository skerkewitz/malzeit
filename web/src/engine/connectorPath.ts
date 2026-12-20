// How a connector is drawn (connectors spec): its way from start to end (straight, elbow or
// curve), its heads, its dash, and where it stops at the outline of an object an end sticks to.
// All of it follows from the connector's ends, bindings, control points and bend, and from its
// targets' outlines, so every board derives the same (ADR-6HRMMRE9, ADR-6HRP3AY2, ADR-6HRZN130).
import { ARROW_HEAD_ANGLE, arrowHeadLength } from "./geometry";
import type { Binding, ConnectorObject, HeadShape, Route, ViaPoint } from "./types";

type Vec = { x: number; y: number };

/** How far an elbow runs straight out of the outline of its target before it turns. */
export const ELBOW_STUB = 24;
/** How far off the straight line a new curve's control point lies, as a share of its length
 * (design of add-connectors). */
export const CURVE_DEPTH = 0.2;

export function routeOf(o: ConnectorObject): Route {
  return o.route ?? "straight";
}

export function headsOf(o: ConnectorObject): { start: HeadShape; end: HeadShape } {
  return { start: o.startHead ?? "none", end: o.endHead ?? "none" };
}

/** A straight connector without heads: what recognition and Tidy up call a line. */
export function isPlainLine(o: { type: string }): o is ConnectorObject {
  if (o.type !== "connector") return false;
  const c = o as ConnectorObject;
  const heads = headsOf(c);
  return heads.start === "none" && heads.end === "none" && routeOf(c) === "straight";
}

export function connectorDash(o: ConnectorObject): number[] {
  if (o.dash === "dashed") return [4 * o.width, 3 * o.width];
  if (o.dash === "dotted") return [0, 2 * o.width];
  return [];
}

/** The side of its target's box an end bound at `b` leaves from, as a unit vector. */
function sideOf(b: Binding): Vec {
  const d = [b.fx, 1 - b.fx, b.fy, 1 - b.fy];
  const i = d.indexOf(Math.min(...d));
  return [
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: -1 },
    { x: 0, y: 1 },
  ][i];
}

function dominant(dx: number, dy: number): Vec {
  return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
}

/** The outline of the object each end sticks to, as a closed polygon (flat list), or null. */
export interface Outlines {
  start: number[] | null;
  end: number[] | null;
}

const NO_OUTLINES: Outlines = { start: null, end: null };

/** The parameter t >= 0 at which the segment from a to b first crosses the closed polygon, or
 * null. */
function crossing(ax: number, ay: number, bx: number, by: number, loop: number[]): number | null {
  let best: number | null = null;
  const n = loop.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const cx = loop[2 * i];
    const cy = loop[2 * i + 1];
    const dx = loop[2 * j] - cx;
    const dy = loop[2 * j + 1] - cy;
    const rx = bx - ax;
    const ry = by - ay;
    const denominator = rx * dy - ry * dx;
    if (Math.abs(denominator) < 1e-12) continue;
    const t = ((cx - ax) * dy - (cy - ay) * dx) / denominator;
    const u = ((cx - ax) * ry - (cy - ay) * rx) / denominator;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && (best === null || t < best)) best = t;
  }
  return best;
}

function inside(x: number, y: number, loop: number[]): boolean {
  let result = false;
  const n = loop.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = loop[2 * i];
    const yi = loop[2 * i + 1];
    const xj = loop[2 * j];
    const yj = loop[2 * j + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) result = !result;
  }
  return result;
}

/** How far from (x, y), inside `loop`, a ray along d leaves it; 0 when it starts outside. */
function exitDistance(x: number, y: number, d: Vec, loop: number[] | null): number {
  if (!loop || loop.length < 6 || !inside(x, y, loop)) return 0;
  const far = 1e6;
  const t = crossing(x, y, x + d.x * far, y + d.y * far, loop);
  return t === null ? 0 : t * far;
}

interface Elbow {
  points: number[];
  /** The middle of the segment the bend moves, the axis it moves along, and its place without
   * a bend. */
  handle: (Vec & { axis: "x" | "y"; base: number }) | null;
}

function elbow(o: ConnectorObject, outlines: Outlines): Elbow {
  const dx = o.x2 - o.x1;
  const dy = o.y2 - o.y1;
  const d1 = o.start ? sideOf(o.start) : dominant(dx, dy);
  const d2 = o.end ? sideOf(o.end) : dominant(-dx, -dy);
  const s1 = o.start ? exitDistance(o.x1, o.y1, d1, outlines.start) + ELBOW_STUB : 0;
  const s2 = o.end ? exitDistance(o.x2, o.y2, d2, outlines.end) + ELBOW_STUB : 0;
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
  // Without repeated points, and without points in the middle of a straight run.
  const kept: Vec[] = [];
  for (const p of pts) {
    const last = kept[kept.length - 1];
    if (last && Math.abs(last.x - p.x) < 1e-9 && Math.abs(last.y - p.y) < 1e-9) continue;
    const before = kept[kept.length - 2];
    if (before && last && (before.x - last.x) * (last.y - p.y) === (before.y - last.y) * (last.x - p.x)) kept.pop();
    kept.push(p);
  }
  return { points: kept.flatMap((p) => [p.x, p.y]), handle };
}

/** The unit normal of the chord, to the left of the way from start to end. */
function normal(o: ConnectorObject): Vec {
  const length = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1;
  return { x: -(o.y2 - o.y1) / length, y: (o.x2 - o.x1) / length };
}

/** The control points of `o` (ADR-6HRZN130): none on an elbow; on a curve of format 5 without
 * `via`, its `bend` as one point in the middle. */
export function viaOf(o: ConnectorObject): ViaPoint[] {
  const route = routeOf(o);
  if (route === "elbow") return [];
  if (o.via) return o.via;
  if (route === "curve" && o.bend) {
    const n = normal(o);
    return [{ t: 0.5, dx: o.bend * n.x, dy: o.bend * n.y }];
  }
  return [];
}

/** Where a control point kept as `v` lies between the ends of `o`. */
function placeOf(o: ConnectorObject, v: ViaPoint): Vec {
  return { x: o.x1 + v.t * (o.x2 - o.x1) + v.dx, y: o.y1 + v.t * (o.y2 - o.y1) + v.dy };
}

/** The start, the control points and the end of a straight or curved connector. */
function nodesOf(o: ConnectorObject): Vec[] {
  return [{ x: o.x1, y: o.y1 }, ...viaOf(o).map((v) => placeOf(o, v)), { x: o.x2, y: o.y2 }];
}

/** Where the control points of `o` are. */
export function controlPoints(o: ConnectorObject): Vec[] {
  return viaOf(o).map((v) => placeOf(o, v));
}

/** The point at `u` from b to c on the centripetal Catmull–Rom spline through a, b, c, d. */
function catmullRom(a: Vec, b: Vec, c: Vec, d: Vec, u: number): Vec {
  const knot = (p: Vec, q: Vec) => Math.max(Math.sqrt(Math.hypot(q.x - p.x, q.y - p.y)), 1e-6);
  const t0 = 0;
  const t1 = t0 + knot(a, b);
  const t2 = t1 + knot(b, c);
  const t3 = t2 + knot(c, d);
  const t = t1 + (t2 - t1) * u;
  const mix = (p: Vec, q: Vec, from: number, to: number): Vec => {
    const w = (t - from) / (to - from);
    return { x: p.x + (q.x - p.x) * w, y: p.y + (q.y - p.y) * w };
  };
  const a1 = mix(a, b, t0, t1);
  const a2 = mix(b, c, t1, t2);
  const a3 = mix(c, d, t2, t3);
  return mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2);
}

/** The way between each pair of neighbouring nodes of a straight or curved connector, each a
 * flat list from one node to the next: straight, or for a curve the smooth line through all
 * nodes, which passes through each (design of connector-control-points). */
function spans(o: ConnectorObject): number[][] {
  const nodes = nodesOf(o);
  const curved = routeOf(o) === "curve" && nodes.length > 2;
  const out: number[][] = [];
  for (let k = 0; k + 1 < nodes.length; k++) {
    const b = nodes[k];
    const c = nodes[k + 1];
    if (!curved) {
      out.push([b.x, b.y, c.x, c.y]);
      continue;
    }
    // Mirrored nodes before the start and after the end.
    const a = nodes[k - 1] ?? { x: 2 * b.x - c.x, y: 2 * b.y - c.y };
    const d = nodes[k + 2] ?? { x: 2 * c.x - b.x, y: 2 * c.y - b.y };
    const steps = Math.max(8, Math.min(64, Math.ceil(Math.hypot(c.x - b.x, c.y - b.y) / 6)));
    const span: number[] = [b.x, b.y];
    for (let i = 1; i < steps; i++) {
      const p = catmullRom(a, b, c, d, i / steps);
      span.push(p.x, p.y);
    }
    span.push(c.x, c.y);
    out.push(span);
  }
  return out;
}

/** The spans joined into one flat list, without repeating the nodes between them. */
function joined(parts: number[][]): number[] {
  const out = [...parts[0]];
  for (let k = 1; k < parts.length; k++) out.push(...parts[k].slice(2));
  return out;
}

/** Points along the whole way between the stored ends, as a flat list. */
function fullPath(o: ConnectorObject, outlines: Outlines): number[] {
  if (routeOf(o) === "elbow") return elbow(o, outlines).points;
  return joined(spans(o));
}

/** `points` from its start up to where it first leaves `loop`, if it starts inside it. */
function cutStart(points: number[], loop: number[] | null): number[] {
  if (!loop || loop.length < 6 || !inside(points[0], points[1], loop)) return points;
  for (let i = 0; i + 3 < points.length; i += 2) {
    const t = crossing(points[i], points[i + 1], points[i + 2], points[i + 3], loop);
    if (t === null) continue;
    const x = points[i] + (points[i + 2] - points[i]) * t;
    const y = points[i + 1] + (points[i + 3] - points[i + 1]) * t;
    return [x, y, ...points.slice(i + 2)];
  }
  return points;
}

function reversed(points: number[]): number[] {
  const out: number[] = [];
  for (let i = points.length - 2; i >= 0; i -= 2) out.push(points[i], points[i + 1]);
  return out;
}

/** `points` with `distance` taken off its start along the way, keeping at least a point. */
function shortenStart(points: number[], distance: number): number[] {
  let left = distance;
  for (let i = 0; i + 3 < points.length; i += 2) {
    const length = Math.hypot(points[i + 2] - points[i], points[i + 3] - points[i + 1]);
    if (length > left) {
      const t = left / length;
      return [points[i] + (points[i + 2] - points[i]) * t, points[i + 1] + (points[i + 3] - points[i + 1]) * t, ...points.slice(i + 2)];
    }
    left -= length;
  }
  const n = points.length;
  return [points[n - 2], points[n - 1], points[n - 2], points[n - 1]];
}

/** A head: the polygon or polyline that draws it, whether it is closed and whether filled. */
export interface Head {
  points: number[];
  closed: boolean;
  filled: boolean;
}

/** How far back from its tip a head reaches along the line; the line ends there for heads that
 * are closed, so a hollow head shows the board (connectors spec, "Connector heads"). */
function headDepth(shape: HeadShape, width: number): number {
  const L = arrowHeadLength(width);
  switch (shape) {
    case "triangle":
    case "hollow-triangle":
      return L * Math.cos(ARROW_HEAD_ANGLE);
    case "diamond":
    case "hollow-diamond":
      return L;
    case "circle":
      return (2 * L) / 3;
    default:
      return 0;
  }
}

/** The head `shape` with its tip at (x, y), pointing along the unit vector (ux, uy). */
function head(shape: HeadShape, x: number, y: number, ux: number, uy: number, width: number): Head | null {
  const L = arrowHeadLength(width);
  const at = (back: number, side: number) => [x - ux * back - uy * side, y - uy * back + ux * side];
  const back = L * Math.cos(ARROW_HEAD_ANGLE);
  const wing = L * Math.sin(ARROW_HEAD_ANGLE);
  switch (shape) {
    case "none":
      return null;
    case "arrow":
      return { points: [...at(back, wing), x, y, ...at(back, -wing)], closed: false, filled: false };
    case "triangle":
    case "hollow-triangle":
      return { points: [...at(back, wing), x, y, ...at(back, -wing)], closed: true, filled: shape === "triangle" };
    case "diamond":
    case "hollow-diamond":
      return { points: [x, y, ...at(L / 2, L / 3), ...at(L, 0), ...at(L / 2, -L / 3)], closed: true, filled: shape === "diamond" };
    case "circle": {
      const r = L / 3;
      const points: number[] = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        points.push(x - ux * r + Math.cos(a) * r, y - uy * r + Math.sin(a) * r);
      }
      return { points, closed: true, filled: true };
    }
    case "bar":
      return { points: [...at(0, L / 2), ...at(0, -L / 2)], closed: false, filled: false };
  }
}

/** The unit vector from the second point of `points` to its first. */
function outward(points: number[]): [number, number] {
  const dx = points[0] - points[2];
  const dy = points[1] - points[3];
  const length = Math.hypot(dx, dy);
  return length ? [dx / length, dy / length] : [1, 0];
}

/** Everything about how a connector is drawn. */
export interface ConnectorGeometry {
  /** The line as drawn, from the cut start to the cut end, as a flat list. */
  line: number[];
  heads: Head[];
  /** Every point of the line and its heads, for bounds and hit tests. */
  outline: number[];
}

/** How `o` is drawn, with the outlines of the objects its ends stick to. */
export function connectorGeometry(o: ConnectorObject, outlines: Outlines = NO_OUTLINES): ConnectorGeometry {
  let path = fullPath(o, outlines);
  // Ends that stick to an object are drawn up to its outline (connectors spec).
  if (o.start) path = cutStart(path, outlines.start);
  if (o.end) path = reversed(cutStart(reversed(path), outlines.end));
  const shapes = headsOf(o);
  const heads: Head[] = [];
  const [sx, sy] = outward(path);
  const [ex, ey] = outward(reversed(path));
  const n = path.length;
  const a = head(shapes.start, path[0], path[1], sx, sy, o.width);
  const b = head(shapes.end, path[n - 2], path[n - 1], ex, ey, o.width);
  if (a) heads.push(a);
  if (b) heads.push(b);
  let line = path;
  const startDepth = headDepth(shapes.start, o.width);
  const endDepth = headDepth(shapes.end, o.width);
  if (startDepth) line = shortenStart(line, startDepth);
  if (endDepth) line = reversed(shortenStart(reversed(line), endDepth));
  return { line, heads, outline: [...path, ...heads.flatMap((h) => h.points)] };
}

/** The geometry each board derived for its connectors, with their targets' outlines. */
const derived = new WeakMap<ConnectorObject, ConnectorGeometry>();
/** The geometry of connectors not on a board, such as one being drawn, without outlines. */
const plain = new WeakMap<ConnectorObject, ConnectorGeometry>();

/** Keeps `geometry` as how `o` is drawn until it is derived again. */
export function keepGeometry(o: ConnectorObject, geometry: ConnectorGeometry): void {
  derived.set(o, geometry);
}

/** How `o` is drawn: as its board derived it, else without cuts at outlines. */
export function geometryOf(o: ConnectorObject): ConnectorGeometry {
  const kept = derived.get(o) ?? plain.get(o);
  if (kept) return kept;
  const geometry = connectorGeometry(o);
  plain.set(o, geometry);
  return geometry;
}

/** Adds the connector's line, without heads, to the context's path. */
export function traceConnector(ctx: CanvasRenderingContext2D, o: ConnectorObject): void {
  const p = geometryOf(o).line;
  ctx.moveTo(p[0], p[1]);
  for (let i = 2; i + 1 < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
}

/** SVG path data of a polyline, closed with `close`. */
export function polylineData(points: number[], n: (v: number) => string, close = false): string {
  let d = "";
  for (let i = 0; i + 1 < points.length; i += 2) d += `${i ? "L" : "M"}${n(points[i])} ${n(points[i + 1])}`;
  return close ? `${d}Z` : d;
}

/** Draws the heads in the current stroke style, solid whatever the line's dash. */
export function drawHeads(ctx: CanvasRenderingContext2D, o: ConnectorObject): void {
  ctx.setLineDash([]);
  for (const h of geometryOf(o).heads) {
    ctx.beginPath();
    ctx.moveTo(h.points[0], h.points[1]);
    for (let i = 2; i + 1 < h.points.length; i += 2) ctx.lineTo(h.points[i], h.points[i + 1]);
    if (h.closed) ctx.closePath();
    if (h.filled) {
      ctx.fillStyle = o.color;
      ctx.fill();
    }
    ctx.stroke();
  }
}

/** Where the handle that moves an elbow's middle segment is, or null for an elbow with one
 * turn and for every other route (move-and-resize spec). */
export function elbowHandle(o: ConnectorObject, outlines: Outlines = NO_OUTLINES): Vec | null {
  if (routeOf(o) !== "elbow") return null;
  const h = elbow(o, outlines).handle;
  return h && { x: h.x, y: h.y };
}

/** The elbow with its middle segment moved across to `p`. */
export function elbowMovedTo(o: ConnectorObject, p: Vec, outlines: Outlines = NO_OUTLINES): ConnectorObject {
  const h = routeOf(o) === "elbow" ? elbow(o, outlines).handle : null;
  if (!h) return o;
  return { ...o, bend: (h.axis === "x" ? p.x : p.y) - h.base };
}

function lengthOf(points: number[]): number {
  let length = 0;
  for (let i = 0; i + 3 < points.length; i += 2) length += Math.hypot(points[i + 2] - points[i], points[i + 3] - points[i + 1]);
  return length;
}

/** The point at `distance` along `points`. */
function along(points: number[], distance: number): Vec {
  let left = distance;
  for (let i = 0; i + 3 < points.length; i += 2) {
    const length = Math.hypot(points[i + 2] - points[i], points[i + 3] - points[i + 1]);
    if (length >= left && length > 0) {
      const t = left / length;
      return { x: points[i] + (points[i + 2] - points[i]) * t, y: points[i + 1] + (points[i + 3] - points[i + 1]) * t };
    }
    left -= length;
  }
  return { x: points[points.length - 2], y: points[points.length - 1] };
}

/** The handle of a segment: halfway along the part of it that is drawn, that part's length in
 * canvas units, and the segment's number from the start. */
export interface SegmentHandle extends Vec {
  length: number;
  segment: number;
}

/** The handles of the segments of a straight or curved connector; none for an elbow. The first
 * and last segments count only up to the outlines their ends are cut at (move-and-resize
 * spec, "Where a connector's handles sit"). */
export function segmentHandles(o: ConnectorObject, outlines: Outlines = NO_OUTLINES): SegmentHandle[] {
  if (routeOf(o) === "elbow") return [];
  const parts = spans(o);
  return parts.map((span, k) => {
    let drawn = span;
    if (k === 0 && o.start) drawn = cutStart(drawn, outlines.start);
    if (k === parts.length - 1 && o.end) drawn = reversed(cutStart(reversed(drawn), outlines.end));
    const length = lengthOf(drawn);
    return { ...along(drawn, length / 2), length, segment: k };
  });
}

/** `o` with `via` as its control points; an old `bend` goes, as it is now held by `via`. */
function withVia(o: ConnectorObject, via: ViaPoint[]): ConnectorObject {
  const next: ConnectorObject = { ...o };
  delete next.bend;
  if (via.length) next.via = via;
  else delete next.via;
  return next;
}

/** `o` with a new control point at `p` on segment `segment`, at the share `f` of the way along
 * it, and the new point's number (design of connector-control-points). */
export function withPointAdded(o: ConnectorObject, segment: number, f: number, p: Vec): { connector: ConnectorObject; index: number } {
  const via = viaOf(o);
  const from = segment === 0 ? 0 : via[segment - 1].t;
  const to = segment === via.length ? 1 : via[segment].t;
  const t = Math.min(Math.max(from + (to - from) * f, 1e-6), 1 - 1e-6);
  const base = placeOf(o, { t, dx: 0, dy: 0 });
  const next = [...via.slice(0, segment), { t, dx: p.x - base.x, dy: p.y - base.y }, ...via.slice(segment)];
  return { connector: withVia(o, next), index: segment };
}

/** `o` with its control point `index` moved to `p`. */
export function withPointMoved(o: ConnectorObject, index: number, p: Vec): ConnectorObject {
  const via = viaOf(o);
  const v = via[index];
  if (!v) return o;
  const base = placeOf(o, { t: v.t, dx: 0, dy: 0 });
  return withVia(o, via.map((w, i) => (i === index ? { t: v.t, dx: p.x - base.x, dy: p.y - base.y } : w)));
}

/** `o` without its control point `index`. */
export function withPointRemoved(o: ConnectorObject, index: number): ConnectorObject {
  const via = viaOf(o);
  return index >= 0 && index < via.length ? withVia(o, via.filter((_, i) => i !== index)) : o;
}

/** The control points of `o` reversed, for the connector turned round. */
export function reversedVia(via: readonly ViaPoint[]): ViaPoint[] {
  return via.map((v) => ({ t: 1 - v.t, dx: v.dx, dy: v.dy })).reverse();
}

/** The segment of a straight or curved connector nearest to `p`, and the share of the way
 * along it of the place nearest to `p`. */
export function nearestOnLine(o: ConnectorObject, p: Vec): { segment: number; f: number } {
  let best = { segment: 0, f: 0.5, distance: Infinity };
  spans(o).forEach((span, k) => {
    const total = lengthOf(span) || 1;
    let walked = 0;
    for (let i = 0; i + 3 < span.length; i += 2) {
      const ax = span[i];
      const ay = span[i + 1];
      const dx = span[i + 2] - ax;
      const dy = span[i + 3] - ay;
      const length2 = dx * dx + dy * dy;
      const u = length2 ? Math.min(Math.max(((p.x - ax) * dx + (p.y - ay) * dy) / length2, 0), 1) : 0;
      const distance = Math.hypot(ax + dx * u - p.x, ay + dy * u - p.y);
      if (distance < best.distance) best = { segment: k, f: (walked + u * Math.sqrt(length2)) / total, distance };
      walked += Math.sqrt(length2);
    }
  });
  return { segment: best.segment, f: best.f };
}
