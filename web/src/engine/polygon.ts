// A polygon's corners, which it holds as shares of its box (ADR-6J0Z795P) with a list of those that are smooth
// (ADR-6J4ZK2WZ): from and to places on the board, how they are moved, added and removed, the outline through them,
// and the room for text inside it.
import { boxOf, distanceToSegment, type Box } from "./box";
import { curveThrough } from "./curve";
import { polySegs, sample, type Seg } from "./path";
import type { PolygonCorner, ShapeObject } from "./types";

export const MIN_CORNERS = 3;
/** The most corners a polygon holds; far more than anyone sets by hand. */
export const MAX_CORNERS = 100;

/** The corners of a polygon that came from no drawing: a regular pentagon that fills its box. */
export const PENTAGON: readonly PolygonCorner[] = [[0.5, 0], [1, 0.381966], [0.809017, 1], [0.190983, 1], [0, 0.381966]];

interface Point {
  x: number;
  y: number;
}
/** A corner where it is on the board, with the mark of a smooth one. */
export interface CornerPoint extends Point {
  smooth?: true;
}
type Polygon = Pick<ShapeObject, "x" | "y" | "w" | "h" | "corners" | "smooth">;
/** What a polygon holds of its corners. */
export type Cornered = Pick<ShapeObject, "corners" | "smooth">;

/** The corners in `raw` as a polygon holds them, undefined for none, or null when it is no list of
 * them. */
export function checkedPolygon(raw: unknown): PolygonCorner[] | undefined | null {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || raw.length < MIN_CORNERS || raw.length > MAX_CORNERS) return null;
  const isShare = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;
  return raw.every((c) => Array.isArray(c) && c.length === 2 && c.every(isShare)) ? raw.map(([x, y]) => [x, y]) : null;
}

/** The places of smooth corners in `raw` as a polygon holds them, undefined for none, or null when it is no list of
 * different places in ascending order. One beyond the last corner is kept and does not count. */
export function checkedSmooth(raw: unknown): number[] | undefined | null {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || !raw.every((v, i) => Number.isInteger(v) && v >= 0 && v < MAX_CORNERS && (i === 0 || v > raw[i - 1]))) return null;
  return raw.length ? [...raw] : undefined;
}

/** Where the corners of `o` are on the board. */
export function cornerPoints({ x, y, w, h, corners = [...PENTAGON], smooth = [] }: Polygon): CornerPoint[] {
  return corners.map(([fx, fy], i) => ({ x: x + fx * w, y: y + fy * h, ...(smooth.includes(i) && { smooth: true as const }) }));
}

/** Whether the outline of `o` has a curve. */
export function isCurved({ shape, corners = [], smooth = [] }: Pick<ShapeObject, "shape" | "corners" | "smooth">): boolean {
  return shape === "polygon" && smooth.some((i) => i < corners.length);
}

/** How many corners of the polygon `o` are smooth: all, some or none. */
export function smoothness({ corners = [], smooth = [] }: Cornered): "all" | "some" | "none" {
  const count = smooth.filter((i) => i < corners.length).length;
  return count === 0 ? "none" : count === corners.length ? "all" : "some";
}

/** The side of the polygon through `points` from the corner `i` to the next one, as a curve; null for a straight one,
 * between two sharp corners. A sharp corner ends the curve as the end of a connector does. */
function curveFrom(points: readonly CornerPoint[], i: number): Seg | null {
  const at = (k: number) => points[(k + points.length) % points.length];
  const [b, c] = [at(i), at(i + 1)];
  if (!b.smooth && !c.smooth) return null;
  const a = b.smooth ? at(i - 1) : { x: 2 * b.x - c.x, y: 2 * b.y - c.y };
  const d = c.smooth ? at(i + 2) : { x: 2 * c.x - b.x, y: 2 * c.y - b.y };
  return curveThrough(a, b, c, d);
}

/** The outline of `o`. */
export function polygonPath(o: Polygon): Seg[] {
  const points = cornerPoints(o);
  if (!points.some((p) => p.smooth)) return polySegs(points.flatMap((p) => [p.x, p.y]), true);
  const out: Seg[] = [{ op: "M", p: [points[0].x, points[0].y] }];
  points.forEach((_, i) => {
    const next = points[i + 1];
    const curve = curveFrom(points, i);
    if (curve) out.push(curve);
    else if (next) out.push({ op: "L", p: [next.x, next.y] });
  });
  out.push({ op: "Z" });
  return out;
}

/** The middle of the side that begins at the corner `side`, on its curve if it has one, with the mark a corner
 * added there gets: smooth on a curve. */
export function middleOfSide(points: readonly CornerPoint[], side: number): CornerPoint {
  const [b, c] = [points[side], points[(side + 1) % points.length]];
  const curve = curveFrom(points, side);
  if (curve?.op !== "C") return { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
  const [x1, y1, x2, y2] = curve.p;
  return { x: (b.x + 3 * x1 + 3 * x2 + c.x) / 8, y: (b.y + 3 * y1 + 3 * y2 + c.y) / 8, smooth: true };
}

const share = (at: number, from: number, size: number) => (size > 0 ? Math.min(1, Math.max(0, Math.round(((at - from) / size) * 1e6) / 1e6)) : 0);

/** The box around `points` and the corners in it that lie there. */
export function polygonThrough(points: readonly CornerPoint[]): Box & { corners: PolygonCorner[]; smooth?: number[] } {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
  const smooth = points.flatMap((p, i) => (p.smooth ? [i] : []));
  return { x, y, w, h, corners: points.map((p) => [share(p.x, x, w), share(p.y, y, h)]), ...(smooth.length && { smooth }) };
}

/** The polygon `o` with its corners at `points`, in the box around them. */
export function withCorners<T extends Polygon>(o: T, points: readonly CornerPoint[]): T {
  const { smooth: _, ...rest } = o;
  return { ...rest, ...polygonThrough(points) } as T;
}

/** Whether `points` enclose something: at least three, and not all within `reach` of one line. */
export function encloses(points: readonly Point[], reach: number): boolean {
  if (points.length < MIN_CORNERS) return false;
  const [a] = points;
  const far = points.reduce((best, p) => (Math.hypot(p.x - a.x, p.y - a.y) > Math.hypot(best.x - a.x, best.y - a.y) ? p : best));
  return points.some((p) => distanceToSegment(p.x, p.y, a.x, a.y, far.x, far.y) > reach);
}

/** `points` with `p` as a new corner on the side that begins at the corner `side`. */
export function withCornerAdded(points: readonly CornerPoint[], side: number, p: CornerPoint): CornerPoint[] {
  return [...points.slice(0, side + 1), p, ...points.slice(side + 1)];
}

/** The place on the outline through `points` nearest to `p`; of two as near, the first. */
export function nearestOnOutline(points: readonly Point[], p: Point): Point {
  let best = points[0];
  let distance = Infinity;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length)) : 0;
    const q = { x: a.x + t * dx, y: a.y + t * dy };
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < distance - 1e-9) [best, distance] = [q, d];
  });
  return best;
}

// --- the room for text (shape-text spec, "Text in a polygon") --------------------------------

/** The box is cut at this many even steps each way, besides at every sharp corner. */
const STEPS = 24;
/** A rectangle narrower or lower than this share of the box is no place for a text. */
const MIN_SHARE = 0.1;

const rooms = new WeakMap<readonly PolygonCorner[], Box | null>();

/** The largest rectangle inside the outline of the polygon, in shares of its box, or null when none is of use. With straight
 * sides it is the same however the box is stretched, so it is found once for a list of corners. A curve can run
 * out of the box, and so can the rectangle. */
export function roomInside(o: Pick<ShapeObject, "w" | "h"> & Cornered): Box | null {
  const { w, h, corners = PENTAGON as PolygonCorner[] } = o;
  if (smoothness({ ...o, corners }) !== "none") {
    if (w <= 0 || h <= 0) return null;
    const outline = sample(polygonPath({ ...o, corners, x: 0, y: 0 }));
    const sharp = corners.filter((_, i) => !o.smooth!.includes(i));
    return largestInside(Array.from({ length: outline.length / 2 }, (_, i) => [outline[2 * i] / w, outline[2 * i + 1] / h]), sharp);
  }
  let room = rooms.get(corners);
  if (room === undefined) {
    room = largestInside(corners, corners);
    rooms.set(corners, room);
  }
  return room;
}

/** Even steps from `low` to `high` and the corners' own places, in order. */
function linesThrough(low: number, high: number, places: readonly number[]): number[] {
  const steps = Array.from({ length: STEPS + 1 }, (_, i) => low + ((high - low) * i) / STEPS);
  return [...new Set([...steps, ...places])].sort((a, b) => a - b);
}

/** Cuts the area of `outline` into cells at `linesThrough` the corners `sharp`, marks those that no side crosses and that
 * are inside, and takes the largest rectangle of such cells. */
function largestInside(outline: readonly PolygonCorner[], sharp: readonly PolygonCorner[]): Box | null {
  const { x, y, w, h } = boxOf([0, 0, 1, 1, ...outline.flat()]);
  const xs = linesThrough(x, x + w, sharp.map((c) => c[0]));
  const ys = linesThrough(y, y + h, sharp.map((c) => c[1]));
  const columns = xs.length - 1;
  let best: Box | null = null;
  let most = 0;
  /** By column: the line at which the free cells begin that reach down to this row. */
  const tops: number[] = new Array<number>(columns).fill(0);
  for (let row = 0; row + 1 < ys.length; row++) {
    const inside = freeCells(outline, xs, ys[row], ys[row + 1]);
    for (let i = 0; i < columns; i++) if (!inside[i]) tops[i] = row + 1;
    for (let right = 0; right < columns; right++) {
      let top = 0;
      for (let left = right; left >= 0 && inside[left]; left--) {
        top = Math.max(top, tops[left]);
        const w = xs[right + 1] - xs[left];
        const h = ys[row + 1] - ys[top];
        if (w >= MIN_SHARE && h >= MIN_SHARE && w * h > most + 1e-9) {
          most = w * h;
          best = { x: xs[left], y: ys[top], w, h };
        }
      }
    }
  }
  return best;
}

/** Which cells between `xs` in the row from `y0` to `y1` lie inside: those that no side comes into, with an odd number of
 * sides to their left. */
function freeCells(outline: readonly PolygonCorner[], xs: readonly number[], y0: number, y1: number): boolean[] {
  const e = 1e-9;
  const middle = (y0 + y1) / 2;
  /** How far each side in the row reaches to both sides there, and where the sides cross its middle. */
  const sides: { from: number; to: number }[] = [];
  const crossings: number[] = [];
  outline.forEach(([ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length];
    const [top, bottom] = [Math.max(y0, Math.min(ay, by)), Math.min(y1, Math.max(ay, by))];
    if (Math.max(ay, by) <= y0 + e || Math.min(ay, by) >= y1 - e) return;
    const at = (y: number) => ax + ((bx - ax) * (y - ay)) / (by - ay);
    const [p, q] = ay === by ? [ax, bx] : [at(top), at(bottom)];
    sides.push({ from: Math.min(p, q), to: Math.max(p, q) });
    if (ay <= middle !== by <= middle) crossings.push(at(middle));
  });
  return xs.slice(0, -1).map((left, i) => {
    const right = xs[i + 1];
    if (sides.some((s) => right > s.from + e && left < s.to - e)) return false;
    return crossings.filter((x) => x < (left + right) / 2).length % 2 === 1;
  });
}
