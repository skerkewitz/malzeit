// How a connector is drawn (connectors spec): its way from start to end (straight, elbow or
// curve), its heads, its dash, and where it stops at the outline of an object an end sticks to.
// All of it follows from the connector's ends, bindings, control points, legs and bend, and from
// its targets' outlines, so every board derives the same (ADR-6HRMMRE9, ADR-6J5CE00R).
import { boxOf, type Box } from "./box";
import { runsThrough, wayRound, type ElbowEnd } from "./elbowWay";
import { ARROW_HEAD_ANGLE, arrowHeadLength } from "./geometry";
import { isFlat } from "./lineEnds";
import { normalAngle, turnedPlace } from "./turn";
import type { Binding, ConnectorObject, ElbowLeg, HeadShape, Route, ViaPoint } from "./types";

type Vec = { x: number; y: number };

/** How far an elbow runs straight out of the outline of its target before it turns. */
export const ELBOW_STUB = 24;
/** The least distance an elbow's inner segments keep from the outline an end sticks to. */
const LEG_CLEARANCE = 12;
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

/** Whether a share of a box is its middle. */
const isMiddle = (share: number) => Math.abs(share - 0.5) < 1e-6;

/** Sides whose distances from an end differ by less are as near, or rounding would choose between them. */
const AS_NEAR = 1e-6;

/** The side of its target's box, of the size `size` and turned by `angle`, an end bound at `b` leaves from, as a unit vector: the nearest
 * on the board, of two as near the first in the order below. Halfway between two opposite sides, where the connection
 * points are, the end leaves along the middle line, also where the outline is far inside the box, as that of a
 * wide triangle is. The shares alone say it there, and where the target is not known. A turned side counts as the one of an upright box it is closest to. */
function sideOf(b: Binding, size: Size | null, angle: number): Vec {
  const { w, h } = size && !isMiddle(b.fx) && !isMiddle(b.fy) ? size : { w: 1, h: 1 };
  const d = [b.fx * w, (1 - b.fx) * w, b.fy * h, (1 - b.fy) * h];
  const least = Math.min(...d);
  const i = d.findIndex((far) => far <= least + AS_NEAR);
  // Clockwise from the left, so that a quarter turn is the next one. Just at 45° it is the one across.
  const degrees = [0, 2, 1, 3][i] * 90 + angle;
  const level = degrees % 180;
  const nearest = level <= 45 + AS_NEAR ? 0 : level < 135 - AS_NEAR ? 1 : 2;
  return [
    { x: -1, y: 0 },
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ][(2 * Math.floor(degrees / 180) + nearest) % 4];
}

function dominant(dx: number, dy: number): Vec {
  return Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
}

type Size = Pick<Box, "w" | "h">;

/** The outline of the object each end sticks to, as a closed polygon (flat list), or null, and how
 * wide it is painted along that polygon, 0 when left out. `sizes` are those of the objects' boxes, which ends are
 * bound to; when left out, those of the boxes around the outlines. `open` for a frame, of which only the edge
 * is in the way: a connector comes to it from inside as well as from outside (ADR-6J5CE16B). */
export interface Outlines {
  start: number[] | null;
  end: number[] | null;
  widths?: { start: number; end: number };
  sizes?: { start: Size | null; end: Size | null };
  /** How far the objects are turned, in degrees; 0 when left out. */
  angles?: { start: number; end: number };
  open?: { start: boolean; end: boolean };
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

/** Whether (x, y) is inside the box around `loop` and not on its edge. */
function isWithin(x: number, y: number, loop: readonly number[]): boolean {
  const [xs, ys] = [loop.filter((_, i) => i % 2 === 0), loop.filter((_, i) => i % 2 === 1)];
  const e = 1e-6;
  return x > Math.min(...xs) + e && x < Math.max(...xs) - e && y > Math.min(...ys) + e && y < Math.max(...ys) - e;
}

/** Nearer to the outline than this, an end is on it. */
const ON_OUTLINE = 1e-3;

/** The parameter t at which the segment from a to b, which starts inside `loop`, first comes out of it, or null. Where
 * a full ring goes in to its hole and out again, the segment crosses the loop and is still inside. */
function wayOut(ax: number, ay: number, bx: number, by: number, loop: number[]): number | null {
  const [dx, dy] = [bx - ax, by - ay];
  const step = ON_OUTLINE / (Math.hypot(dx, dy) || 1);
  let from = 0;
  while (from < 1) {
    const t = crossing(ax + dx * from, ay + dy * from, bx, by, loop);
    if (t === null) return null;
    const at = from + t * (1 - from);
    from = at + step;
    // One that starts on the outline comes out there, also where it goes on through the object.
    if (at < step || !inside(ax + dx * from, ay + dy * from, loop)) return at;
  }
  return null;
}

/** How far from (x, y), inside `loop`, a ray along d leaves it; 0 when it starts outside. */
function exitDistance(x: number, y: number, d: Vec, loop: number[] | null): number {
  if (!loop || loop.length < 6 || !inside(x, y, loop)) return 0;
  const far = 1e6;
  const t = wayOut(x, y, x + d.x * far, y + d.y * far, loop);
  return t === null ? 0 : t * far;
}

/** Whether an end bound at `b` sticks to the centre of its target. */
const isCentre = (b: Binding) => isMiddle(b.fx) && isMiddle(b.fy);

type Which = "start" | "end";

/** Whether the end `which` is drawn at the very place it sticks to (ADR-6J0Y2S6V). An end at a frame is on
 * its edge in any case. */
const isExact = (o: ConnectorObject, which: Which, outlines: Outlines) => Boolean(o[which]?.exact && !outlines.open?.[which]);

/** Whether `o` stays inside the object its exact end `which` sticks to, such as an arrow within a
 * screenshot: the other end is in its box as well. */
function staysInside(o: ConnectorObject, which: Which, outlines: Outlines): boolean {
  const loop = outlines[which];
  if (!loop || !isExact(o, which, outlines)) return false;
  return which === "start" ? isWithin(o.x2, o.y2, loop) : isWithin(o.x1, o.y1, loop);
}

/** The outline whose inside an elbow has to get out of at an end: a frame's is no obstacle, nor is that
 * of an object the elbow stays inside. */
const solid = (o: ConnectorObject, outlines: Outlines, which: Which) => (outlines.open?.[which] || staysInside(o, which, outlines) ? null : outlines[which]);

/** The side an elbow leaves its target by at an end that sticks to it, null for a free end. At the
 * edge of a frame it is inwards when the other end is inside the frame. From
 * the centre, which is as far from every side, it is the one that faces the other end: with the
 * more room between the outline and that end. One that stays inside the object just goes towards the
 * other end. */
function leaving(o: ConnectorObject, which: "start" | "end", outlines: Outlines): Vec | null {
  const binding = o[which];
  if (!binding) return null;
  const [x, y, tx, ty] = which === "start" ? [o.x1, o.y1, o.x2, o.y2] : [o.x2, o.y2, o.x1, o.y1];
  const loop = outlines[which];
  const side = sideOf(binding, outlines.sizes?.[which] ?? (loop && boxOf(loop)), outlines.angles?.[which] ?? 0);
  if (outlines.open?.[which] && loop) {
    return isWithin(tx, ty, loop) ? { x: -side.x || 0, y: -side.y || 0 } : side;
  }
  if (staysInside(o, which, outlines)) return dominant(tx - x, ty - y);
  if (!isCentre(binding)) return side;
  const across = { x: Math.sign(tx - x) || 1, y: 0 };
  const along = { x: 0, y: Math.sign(ty - y) || 1 };
  const room = (length: number, d: Vec) => Math.abs(length) - exitDistance(x, y, d, outlines[which]);
  return room(tx - x, across) >= room(ty - y, along) ? across : along;
}

/** How far the tip of a head keeps from the middle of its target's outline, so that its painted
 * end just touches the outline's outer edge; 0 for an end without a head, which joins the outline, and for
 * one that is drawn at its place. At a frame the line itself stops at that edge. */
function gapOf(o: ConnectorObject, which: "start" | "end", outlines: Outlines): number {
  const painted = outlines.widths?.[which] ?? 0;
  if (headsOf(o)[which] === "none") return outlines.open?.[which] ? painted / 2 : 0;
  return isExact(o, which, outlines) ? 0 : (o.width + painted) / 2;
}

/** `least`, or more for a head that ends farther from the outline, so that an elbow turns only
 * behind its tip. */
const beyondTip = (least: number, gap: number) => Math.max(least, gap && gap + 1);

interface Elbow {
  points: number[];
  /** The axis the middle segment of an elbow without legs moves along, and its place without a
   * bend; null when it has only one turn or has legs. */
  middle: { axis: Axis; base: number } | null;
}

type Axis = ElbowLeg["axis"];

const across = (axis: Axis): Axis => (axis === "x" ? "y" : "x");

/** An elbow's points without repeated ones, and without those in the middle of a straight run. */
function corners(pts: Vec[]): number[] {
  const kept: Vec[] = [];
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  for (const p of pts) {
    const last = kept[kept.length - 1];
    if (last && same(last.x, p.x) && same(last.y, p.y)) continue;
    const before = kept[kept.length - 2];
    if (before && last && ((same(before.x, last.x) && same(last.x, p.x)) || (same(before.y, last.y) && same(last.y, p.y)))) kept.pop();
    kept.push(p);
  }
  return kept.flatMap((p) => [p.x, p.y]);
}

/** Where the leg `leg` of `o` lies on its axis (ADR-6J5CE00R). */
function legPlace(o: ConnectorObject, leg: ElbowLeg): number {
  return leg.axis === "x" ? o.x1 + leg.t * (o.x2 - o.x1) + leg.d : o.y1 + leg.t * (o.y2 - o.y1) + leg.d;
}

/** How an end that sticks leaves its target: the side as a unit vector, its axis, and how far
 * along it the outline is; null for a free end. */
function exitOf(o: ConnectorObject, which: "start" | "end", outlines: Outlines): { d: Vec; axis: Axis; out: number } | null {
  const d = leaving(o, which, outlines);
  if (!d) return null;
  const [x, y] = which === "start" ? [o.x1, o.y1] : [o.x2, o.y2];
  return { d, axis: d.x !== 0 ? "x" : "y", out: exitDistance(x, y, d, solid(o, outlines, which)) };
}

/** The point of an elbow with legs at one end and those that lead from there to the leg next to
 * it, and that leg's place. A stuck end that leaves along the way to the leg goes straight there,
 * and the leg stays clear of the target; one that leaves across it runs its stub first. */
function endOf(o: ConnectorObject, which: "start" | "end", leg: ElbowLeg, outlines: Outlines, clear: boolean): { points: Vec[]; place: number } {
  const p = which === "start" ? { x: o.x1, y: o.y1 } : { x: o.x2, y: o.y2 };
  const exit = exitOf(o, which, outlines);
  let place = legPlace(o, leg);
  if (!exit) return { points: [p], place };
  const gap = gapOf(o, which, outlines);
  if (exit.axis !== leg.axis) {
    const s = exit.out + beyondTip(ELBOW_STUB, gap);
    return { points: [p, { x: p.x + exit.d.x * s, y: p.y + exit.d.y * s }], place };
  }
  const sign = exit.d[exit.axis];
  const nearest = p[exit.axis] + sign * (exit.out + beyondTip(LEG_CLEARANCE, gap));
  if (clear && (place - nearest) * sign < 0) place = nearest;
  return { points: [p], place };
}

/** An elbow whose inner segments are its legs. */
function leggedElbow(o: ConnectorObject, legs: readonly ElbowLeg[], outlines: Outlines): number[] {
  // A single leg has both ends beside it, and cannot stay clear of both.
  const clear = legs.length > 1;
  const start = endOf(o, "start", legs[0], outlines, clear);
  const end = endOf(o, "end", legs[legs.length - 1], outlines, clear);
  const pts = [...start.points];
  const at = { ...pts[pts.length - 1] };
  legs.forEach((leg, i) => {
    at[leg.axis] = i === 0 ? start.place : i === legs.length - 1 ? end.place : legPlace(o, leg);
    pts.push({ ...at });
  });
  const last = across(legs[legs.length - 1].axis);
  at[last] = end.points[end.points.length - 1][last];
  pts.push({ ...at }, ...end.points.reverse());
  return corners(pts);
}

function elbow(o: ConnectorObject, outlines: Outlines): Elbow {
  if (o.legs?.length) return { points: leggedElbow(o, o.legs, outlines), middle: null };
  const dx = o.x2 - o.x1;
  const dy = o.y2 - o.y1;
  const d1 = leaving(o, "start", outlines) ?? dominant(dx, dy);
  const d2 = leaving(o, "end", outlines) ?? dominant(-dx, -dy);
  const s1 = o.start ? exitDistance(o.x1, o.y1, d1, solid(o, outlines, "start")) + beyondTip(ELBOW_STUB, gapOf(o, "start", outlines)) : 0;
  const s2 = o.end ? exitDistance(o.x2, o.y2, d2, solid(o, outlines, "end")) + beyondTip(ELBOW_STUB, gapOf(o, "end", outlines)) : 0;
  const a = { x: o.x1 + d1.x * s1, y: o.y1 + d1.y * s1 };
  const b = { x: o.x2 + d2.x * s2, y: o.y2 + d2.y * s2 };
  const bend = o.bend ?? 0;
  const pts: Vec[] = [{ x: o.x1, y: o.y1 }, a];
  let middle: Elbow["middle"] = null;
  if (d1.x !== 0 && d2.x !== 0) {
    const base = (a.x + b.x) / 2;
    pts.push({ x: base + bend, y: a.y }, { x: base + bend, y: b.y });
    middle = { axis: "x", base };
  } else if (d1.y !== 0 && d2.y !== 0) {
    const base = (a.y + b.y) / 2;
    pts.push({ x: a.x, y: base + bend }, { x: b.x, y: base + bend });
    middle = { axis: "y", base };
  } else if (d1.x !== 0) {
    pts.push({ x: b.x, y: a.y });
  } else {
    pts.push({ x: a.x, y: b.y });
  }
  pts.push(b, { x: o.x2, y: o.y2 });
  const points = corners(pts);
  // One the user bent stays as it was left.
  if (bend || !isInTheWay(o, points, d1, d2, outlines)) return { points, middle };
  const end = (which: Which, d: Vec, stub: Vec): ElbowEnd => {
    const loop = outlineAt(o, which, outlines);
    const gap = gapOf(o, which, outlines);
    const at = which === "start" ? { x: o.x1, y: o.y1 } : { x: o.x2, y: o.y2 };
    return { at, d, stub, box: loop && boxOf(loop), margin: beyondTip(ELBOW_STUB, gap), least: beyondTip(LEG_CLEARANCE, gap) };
  };
  const round = wayRound(end("start", d1, a), end("end", d2, b), o.start !== undefined && o.start.id === o.end?.id);
  return round ? { points: corners(round), middle: null } : { points, middle };
}

/** The outline an elbow goes round at an end, null where there is none in its way. */
function outlineAt(o: ConnectorObject, which: Which, outlines: Outlines): number[] | null {
  const loop = o[which] ? solid(o, outlines, which) : null;
  return loop && loop.length >= 6 ? loop : null;
}

/** Whether the elbow along `points`, which leaves its ends along `d1` and `d2`, runs through an object it
 * connects. What is not drawn, from the place an end sticks to up to the outline, does not count. */
function isInTheWay(o: ConnectorObject, points: number[], d1: Vec, d2: Vec, outlines: Outlines): boolean {
  const [first, last] = [outlineAt(o, "start", outlines), outlineAt(o, "end", outlines)];
  if (!first && !last) return false;
  const drawn = (which: Which, way: number[], d: Vec, loop: number[] | null) => {
    if (!loop) return way;
    const outwards = (way[2] - way[0]) * d.x + (way[3] - way[1]) * d.y > 0;
    // Back through the object, from a place that is drawn or on the outline.
    if (!outwards && (isExact(o, which, outlines) || exitDistance(way[0], way[1], d, loop) < ON_OUTLINE)) return way;
    return leavingAt(way, loop);
  };
  const way = drawn("end", reversed(drawn("start", points, d1, first)), d2, last);
  return Boolean((first && runsThrough(way, first)) || (last && runsThrough(way, last)));
}

/** The unit normal of the chord, to the left of the way from start to end. */
function normal(o: ConnectorObject): Vec {
  const length = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1;
  return { x: -(o.y2 - o.y1) / length, y: (o.x2 - o.x1) / length };
}

/** The control points of `o` (ADR-6J5CE00R): none on an elbow; on a curve of format 5 without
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

/** The part [from, to] of the way p + t * r that is within `gap` of the segment from a to b, or
 * null. What is within reach of a segment has no dents, so it is one part. */
function within(p: Vec, r: Vec, a: Vec, b: Vec, gap: number): [number, number] | null {
  let from = Infinity;
  let to = -Infinity;
  const add = (t0: number, t1: number) => {
    if (t0 > t1) return;
    from = Math.min(from, t0);
    to = Math.max(to, t1);
  };
  const rr = r.x * r.x + r.y * r.y;
  // Around each end.
  for (const q of [a, b]) {
    const [qx, qy] = [p.x - q.x, p.y - q.y];
    const half = (qx * r.x + qy * r.y) / rr;
    const root = half * half - (qx * qx + qy * qy - gap * gap) / rr;
    if (root >= 0) add(-half - Math.sqrt(root), -half + Math.sqrt(root));
  }
  // Beside it: 0 to its length along it, and up to the gap across it.
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length > 0) {
    const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length];
    let [t0, t1] = [-Infinity, Infinity];
    const slab = (at: number, by: number, low: number, high: number) => {
      if (Math.abs(by) < 1e-12) {
        if (at < low || at > high) t1 = -Infinity;
        return;
      }
      const [s0, s1] = [(low - at) / by, (high - at) / by];
      t0 = Math.max(t0, Math.min(s0, s1));
      t1 = Math.min(t1, Math.max(s0, s1));
    };
    slab((p.x - a.x) * ux + (p.y - a.y) * uy, r.x * ux + r.y * uy, 0, length);
    slab((p.y - a.y) * ux - (p.x - a.x) * uy, r.y * ux - r.x * uy, -gap, gap);
    add(t0, t1);
  }
  return from <= to ? [from, to] : null;
}

/** `points` from where it is first `gap` away from `loop`, measured across the outline and not
 * along the way; null when it is nowhere, or first inside the loop unless that is `open`. */
function clearOf(points: number[], loop: number[], gap: number, open: boolean): number[] | null {
  const corner = (list: number[], i: number): Vec => ({ x: list[i], y: list[i + 1] });
  for (let i = 0; i + 3 < points.length; i += 2) {
    const p = corner(points, i);
    const r = { x: points[i + 2] - p.x, y: points[i + 3] - p.y };
    if (Math.hypot(r.x, r.y) < 1e-9) continue;
    const near: [number, number][] = [];
    for (let k = 0; k < loop.length; k += 2) {
      const part = within(p, r, corner(loop, k), corner(loop, (k + 2) % loop.length), gap);
      if (part && part[1] > 0 && part[0] < 1) near.push(part);
    }
    near.sort((a, b) => a[0] - b[0]);
    let t = 0;
    for (const [from, to] of near) {
      if (from > t + 1e-9) break;
      t = Math.max(t, to);
    }
    if (t >= 1 - 1e-9) continue;
    const at = { x: p.x + r.x * t, y: p.y + r.y * t };
    return !open && inside(at.x, at.y, loop) ? null : [at.x, at.y, ...points.slice(i + 2)];
  }
  return null;
}

/** `points`, a way or a part of it that begins at the start of `o`, as drawn from there: from where
 * it leaves the outline of the object it sticks to and is as far away as its head needs. Where there
 * is no room for that, or the way comes through the object to an end on its far side, it is only cut
 * at the outline. The end at a frame is on its edge already, and one drawn at its place is not cut. */
function cutAt(o: ConnectorObject, which: "start" | "end", points: number[], outlines: Outlines): number[] {
  const loop = outlines[which];
  if (!o[which] || !loop || loop.length < 6 || isExact(o, which, outlines)) return points;
  const open = outlines.open?.[which] ?? false;
  const gap = gapOf(o, which, outlines);
  const cut = open ? points : leavingAt(points, loop);
  return (gap > 0 && clearOf(cut, loop, gap, open)) || cut;
}

const cutStart = (o: ConnectorObject, points: number[], outlines: Outlines) => cutAt(o, "start", points, outlines);
const cutEnd = (o: ConnectorObject, points: number[], outlines: Outlines) => reversed(cutAt(o, "end", reversed(points), outlines));

/** `points` from where it first leaves `loop`, if it starts inside it. */
function leavingAt(points: number[], loop: number[]): number[] {
  if (!inside(points[0], points[1], loop)) return points;
  for (let i = 0; i + 3 < points.length; i += 2) {
    const t = wayOut(points[i], points[i + 1], points[i + 2], points[i + 3], loop);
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

/** `line`, which begins at the end `which` of `o`, with a flat end there run on into the outline it sticks to, until
 * both its corners are in the painted outline, so that no gap shows where that is slanted or round (connectors
 * spec, "Flat ends at an outline"). A round end covers it by itself. */
function runIn(o: ConnectorObject, which: Which, line: number[], outlines: Outlines): number[] {
  const loop = outlines[which];
  if (!isFlat(o) || !o[which] || !loop || headsOf(o)[which] !== "none" || isExact(o, which, outlines)) return line;
  const [ux, uy] = outward(line);
  const most = 2 * o.width;
  const reach = [-o.width / 2, o.width / 2].map((side) => {
    const [x, y] = [line[0] - uy * side, line[1] + ux * side];
    const on = crossing(x, y, x + ux * most, y + uy * most, loop);
    const back = crossing(x, y, x - ux * most, y - uy * most, loop);
    return on !== null && (back === null || on <= back) ? on * most : 0;
  });
  // A little over the edge, where there is no outline to hide the seam.
  const further = Math.max(0, Math.max(...reach) + SEAM - (outlines.widths?.[which] ?? 0) / 2);
  return [line[0] + ux * further, line[1] + uy * further, ...line.slice(2)];
}
const SEAM = 0.5;

/** A head: the polygon or polyline that draws it, whether it is closed and whether filled. */
export interface Head {
  points: number[];
  closed: boolean;
  filled: boolean;
}

/** How far back from its tip a head reaches along the line; the line ends there for heads that
 * are closed, so a hollow head shows the board (connectors spec, "Connector heads"), and in the
 * middle of a cross. */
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
    case "cross":
      return L / 3;
    default:
      return 0;
  }
}

/** How far a head reaches along the line from its tip, whether or not the line ends at its back. */
export function headLength(shape: HeadShape | undefined, width: number): number {
  if (shape === "cross") return (2 * arrowHeadLength(width)) / 3;
  return shape === "arrow" ? arrowHeadLength(width) * Math.cos(ARROW_HEAD_ANGLE) : headDepth(shape ?? "none", width);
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
    case "cross": {
      // Both strokes in one line, which runs back to the middle between them.
      const r = L / 3;
      return { points: [...at(2 * r, r), ...at(0, -r), ...at(r, 0), ...at(0, r), ...at(2 * r, -r)], closed: false, filled: false };
    }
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
  /** The way between the drawn ends, the heads' tips included. */
  path: number[];
  /** Every point of the line and its heads, for bounds and hit tests. */
  outline: number[];
  /** The outlines of the objects its ends stick to, which its texts keep clear of; `open` also where an
   * end is drawn inside, as its text then belongs there too. */
  outlines: Outlines;
}

/** How `o` is drawn, with the outlines of the objects its ends stick to. */
export function connectorGeometry(o: ConnectorObject, outlines: Outlines = NO_OUTLINES): ConnectorGeometry {
  let path = fullPath(o, outlines);
  // Ends that stick to an object are drawn up to its outline, with a head that just touches it
  // (connectors spec, "Ends drawn up to the outline").
  path = cutEnd(o, cutStart(o, path, outlines), outlines);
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
  line = reversed(runIn(o, "end", reversed(runIn(o, "start", line, outlines)), outlines));
  const open = { start: outlines.open?.start || isExact(o, "start", outlines), end: outlines.open?.end || isExact(o, "end", outlines) };
  return { line, heads, path, outline: [...path, ...heads.flatMap((h) => h.points)], outlines: { ...outlines, open } };
}

/** The geometry each board derived for its connectors, with their targets' outlines. */
const derived = new WeakMap<ConnectorObject, ConnectorGeometry>();
/** The geometry of connectors not on a board, such as one being drawn, without outlines. */
const plain = new WeakMap<ConnectorObject, ConnectorGeometry>();

/** Keeps `geometry` as how `o` is drawn until it is derived again. */
export function keepGeometry(o: ConnectorObject, geometry: ConnectorGeometry): void {
  derived.set(o, geometry);
  derivedFrom.delete(o);
}

/** The outlines the geometry of a connector was derived from last. */
const derivedFrom = new WeakMap<ConnectorObject, Outlines>();

function sameOutlines(a: Outlines, b: Outlines): boolean {
  return (["start", "end"] as const).every((which) => {
    const [p, q] = [a[which], b[which]];
    if (a.widths?.[which] !== b.widths?.[which] || a.open?.[which] !== b.open?.[which] || a.angles?.[which] !== b.angles?.[which]) return false;
    const [s, t] = [a.sizes?.[which], b.sizes?.[which]];
    if (s?.w !== t?.w || s?.h !== t?.h) return false;
    return p === q || (p !== null && q !== null && p.length === q.length && p.every((v, i) => v === q[i]));
  });
}

/** Derives how `o` is drawn with `outlines` and keeps it. A board derives all its connectors after every change,
 * and most of them stay as they were: a changed one is a new object, or has other outlines. */
export function deriveGeometry(o: ConnectorObject, outlines: Outlines): void {
  const before = derivedFrom.get(o);
  if (before && sameOutlines(before, outlines)) return;
  keepGeometry(o, connectorGeometry(o, outlines));
  derivedFrom.set(o, outlines);
}

/** How `o` is drawn: as its board derived it, else without cuts at outlines. */
export function geometryOf(o: ConnectorObject): ConnectorGeometry {
  const kept = derived.get(o) ?? plain.get(o);
  if (kept) return kept;
  const geometry = connectorGeometry(o);
  plain.set(o, geometry);
  return geometry;
}

export function lengthOf(points: readonly number[]): number {
  let length = 0;
  for (let i = 0; i + 3 < points.length; i += 2) length += Math.hypot(points[i + 2] - points[i], points[i + 3] - points[i + 1]);
  return length;
}

/** The point at `distance` along `points`. */
export function along(points: readonly number[], distance: number): Vec {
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
    if (k === 0) drawn = cutStart(o, drawn, outlines);
    if (k === parts.length - 1) drawn = cutEnd(o, drawn, outlines);
    const length = lengthOf(drawn);
    return { ...along(drawn, length / 2), length, segment: k };
  });
}

// --- an elbow's segments (move-and-resize spec, "Shape an elbow by its segments") -------------

/** The handle of an elbow's segment. The segment moves along `axis`, on which it lies at
 * `place`; `adds` for the first and the last one, which are held by an end, so that moving them
 * adds segments. */
export interface ElbowHandle extends SegmentHandle {
  axis: Axis;
  place: number;
  adds: boolean;
}

/** The handles of all segments of an elbow, halfway along what is drawn of each. */
export function elbowHandles(o: ConnectorObject, outlines: Outlines = NO_OUTLINES): ElbowHandle[] {
  if (routeOf(o) !== "elbow") return [];
  const p = elbow(o, outlines).points;
  const count = p.length / 2 - 1;
  const out: ElbowHandle[] = [];
  for (let k = 0; k < count; k++) {
    let drawn = p.slice(2 * k, 2 * k + 4);
    const axis: Axis = Math.abs(drawn[0] - drawn[2]) < Math.abs(drawn[1] - drawn[3]) ? "x" : "y";
    const place = axis === "x" ? drawn[0] : drawn[1];
    if (k === 0) drawn = cutStart(o, drawn, outlines);
    if (k === count - 1) drawn = cutEnd(o, drawn, outlines);
    const length = lengthOf(drawn);
    out.push({ ...along(drawn, length / 2), length, segment: k, axis, place, adds: k === 0 || k === count - 1 });
  }
  return out;
}

/** The segment of the elbow `o` nearest to `p`. */
export function elbowSegmentAt(o: ConnectorObject, p: Vec, outlines: Outlines = NO_OUTLINES): ElbowHandle | null {
  const points = elbow(o, outlines).points;
  const handles = elbowHandles(o, outlines);
  const distance = (k: number) => nearestOn(points.slice(2 * k, 2 * k + 4), p).distance;
  return handles.length ? handles.reduce((best, h) => (distance(h.segment) < distance(best.segment) ? h : best)) : null;
}

/** A leg while an elbow is reshaped, with its place on the canvas. */
interface PlacedLeg {
  axis: Axis;
  t: number;
  place: number;
}

/** The inner segments of `o` as it is drawn, as legs: each keeps its share of the way between
 * the ends; the middle one of an elbow without legs takes a half, and a stub's end stays with the
 * end it belongs to. */
function innerLegs(o: ConnectorObject, handles: readonly ElbowHandle[]): PlacedLeg[] {
  const inner = handles.filter((h) => !h.adds);
  return inner.map((h, i) => {
    const kept = o.legs?.find((l) => l.axis === h.axis && Math.abs(legPlace(o, l) - h.place) < 1e-6);
    const t = kept ? kept.t : inner.length === 1 ? 0.5 : i === 0 && o.start ? 0 : i === inner.length - 1 && o.end ? 1 : 0.5;
    return { axis: h.axis, t, place: h.place };
  });
}

function withLegs(o: ConnectorObject, legs: readonly PlacedLeg[]): ConnectorObject {
  const next: ConnectorObject = { ...o };
  delete next.bend;
  next.legs = legs.map(({ axis, t, place }) => ({ axis, t, d: place - legPlace(o, { axis, t, d: 0 }) }));
  return next;
}

/** The leg beside a stuck end that a moved first or last segment needs: just outside the
 * target, where the stub ends, or halfway to where the segment turned before if that is
 * nearer. */
function stubLeg(o: ConnectorObject, which: "start" | "end", handle: ElbowHandle, outlines: Outlines): PlacedLeg | null {
  const exit = exitOf(o, which, outlines);
  // An end that leaves along the moved segment's own axis turns onto it by itself.
  if (!exit || exit.axis === handle.axis) return null;
  const p = which === "start" ? { x: o.x1, y: o.y1 } : { x: o.x2, y: o.y2 };
  const s = exit.out + Math.min(Math.max(handle.length / 2, LEG_CLEARANCE), ELBOW_STUB);
  return { axis: exit.axis, t: which === "start" ? 0 : 1, place: p[exit.axis] + exit.d[exit.axis] * s };
}

/** Whether the segment `handle` of the elbow `o` has a parallel neighbour to line up with while it is moved; the
 * middle one of three has none. */
export function elbowSegmentLinesUp(o: ConnectorObject, handle: ElbowHandle, outlines: Outlines = NO_OUTLINES): boolean {
  return handle.adds || !elbow(o, outlines).middle;
}

/** The elbow `o` with its segment `segment` moved across to `place`, the other segments as they
 * are and as many added as that needs. Within `snap` canvas units of a parallel neighbour the
 * segment lines up with it, so that the two can be joined again. */
export function elbowSegmentMoved(o: ConnectorObject, segment: number, place: number, outlines: Outlines = NO_OUTLINES, snap = 0): ConnectorObject {
  const handles = elbowHandles(o, outlines);
  const handle = handles[segment];
  if (!handle) return o;
  const { middle } = elbow(o, outlines);
  if (middle && !handle.adds) return { ...o, bend: place - middle.base };
  const legs = innerLegs(o, handles);
  let index = segment - 1;
  if (handle.adds) {
    const first = segment === 0;
    const last = segment === handles.length - 1;
    const moved: PlacedLeg = { axis: handle.axis, t: first && last ? 0.5 : first ? 0.25 : 0.75, place };
    const before = first ? stubLeg(o, "start", handle, outlines) : null;
    const after = last ? stubLeg(o, "end", handle, outlines) : null;
    const added = [...(before ? [before] : []), moved, ...(after ? [after] : [])];
    index = (first ? 0 : legs.length) + (before ? 1 : 0);
    if (first) legs.unshift(...added);
    else legs.push(...added);
  }
  const lines = [legs[index - 2]?.place, legs[index + 2]?.place];
  if (index < 2) lines.push(handle.axis === "x" ? o.x1 : o.y1);
  if (index > legs.length - 3) lines.push(handle.axis === "x" ? o.x2 : o.y2);
  let to = place;
  let near = snap;
  for (const line of lines) {
    if (line === undefined || Math.abs(line - place) > near) continue;
    near = Math.abs(line - place);
    to = line;
  }
  legs[index] = { ...legs[index], place: to };
  return withLegs(o, legs);
}

/** `o` without the legs that change nothing about how it runs, such as those between two
 * segments that line up: what a drag leaves behind. */
export function elbowTidied(o: ConnectorObject, outlines: Outlines = NO_OUTLINES): ConnectorObject {
  let current = o;
  for (;;) {
    const legs = current.legs ?? [];
    const next = fewerLegs(legs)
      .map((fewer) => {
        const candidate = { ...current };
        if (fewer.length) candidate.legs = fewer;
        else delete candidate.legs;
        return candidate;
      })
      .find((candidate) => sameWay(candidate, current, outlines));
    if (!next) return current;
    current = next;
  }
}

/** Whether two elbows run the same way. */
export function sameWay(a: ConnectorObject, b: ConnectorObject, outlines: Outlines = NO_OUTLINES): boolean {
  const p = elbow(a, outlines).points;
  const q = elbow(b, outlines).points;
  return p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 1e-3);
}

/** `legs` without one leg at an end or without two neighbours: they still take turns. */
function fewerLegs(legs: readonly ElbowLeg[]): ElbowLeg[][] {
  if (legs.length === 0) return [];
  const pairs = legs.slice(1).map((_, i) => [...legs.slice(0, i), ...legs.slice(i + 2)]);
  return [...pairs, legs.slice(1), legs.slice(0, -1)];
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

/** `o` turned clockwise by `by` degrees about `about` by its ends and control points. The segments of an elbow
 * run level and upright at any angle, so those that were moved go to the nearest quarter turn. */
export function connectorTurned(o: ConnectorObject, about: Vec, by: number): ConnectorObject {
  const [start, end] = [turnedPlace({ x: o.x1, y: o.y1 }, about, by), turnedPlace({ x: o.x2, y: o.y2 }, about, by)];
  const next: ConnectorObject = { ...o, x1: start.x, y1: start.y, x2: end.x, y2: end.y };
  if (o.via) {
    next.via = o.via.map(({ t, dx, dy }) => {
      const { x, y } = turnedPlace({ x: dx, y: dy }, { x: 0, y: 0 }, by);
      return { t, dx: x, dy: y };
    });
  }
  const quarters = Math.round(normalAngle(by) / 90) % 4;
  if (routeOf(o) !== "elbow" || !quarters) return next;
  // A quarter turn clockwise takes right to down, and down to left.
  const turned = (axis: Axis, d: number) => (quarters === 2 || (axis === "x" ? quarters === 3 : quarters === 1) ? -d || 0 : d);
  if (o.legs) next.legs = o.legs.map(({ axis, t, d }) => ({ axis: quarters === 2 ? axis : across(axis), t, d: turned(axis, d) }));
  const middle = o.bend ? elbow(o, geometryOf(o).outlines).middle : null;
  if (o.bend && middle) next.bend = turned(middle.axis, o.bend);
  return next;
}

/** The control points of `o` reversed, for the connector turned round. */
export function reversedVia(via: readonly ViaPoint[]): ViaPoint[] {
  return via.map((v) => ({ t: 1 - v.t, dx: v.dx, dy: v.dy })).reverse();
}

/** The place on the polyline `span` nearest to `p`: how far along it, and its distance. */
export function nearestOn(span: readonly number[], p: Vec): { along: number; distance: number } {
  let best = { along: 0, distance: Infinity };
  let walked = 0;
  for (let i = 0; i + 3 < span.length; i += 2) {
    const ax = span[i];
    const ay = span[i + 1];
    const dx = span[i + 2] - ax;
    const dy = span[i + 3] - ay;
    const length2 = dx * dx + dy * dy;
    const u = length2 ? Math.min(Math.max(((p.x - ax) * dx + (p.y - ay) * dy) / length2, 0), 1) : 0;
    const distance = Math.hypot(ax + dx * u - p.x, ay + dy * u - p.y);
    if (distance < best.distance) best = { along: walked + u * Math.sqrt(length2), distance };
    walked += Math.sqrt(length2);
  }
  return best;
}

/** The segment of a straight or curved connector nearest to `p`, and the share of the way
 * along it of the place nearest to `p`, which is `at`. */
export function nearestOnLine(o: ConnectorObject, p: Vec): { segment: number; f: number; at: Vec } {
  let best = { segment: 0, f: 0.5, distance: Infinity, at: p };
  spans(o).forEach((span, segment) => {
    const near = nearestOn(span, p);
    if (near.distance < best.distance) best = { segment, f: near.along / (lengthOf(span) || 1), distance: near.distance, at: along(span, near.along) };
  });
  return { segment: best.segment, f: best.f, at: best.at };
}
