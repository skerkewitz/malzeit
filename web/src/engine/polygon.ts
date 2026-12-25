// A polygon's corners, which it holds as shares of its box (ADR-6J0Z795P): from and to places on the
// board, how they are moved, added and removed, and the room for text between them.
import { distanceToSegment, type Box } from "./box";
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
type Polygon = Pick<ShapeObject, "x" | "y" | "w" | "h" | "corners">;

/** The corners in `raw` as a polygon holds them, undefined for none, or null when it is no list of
 * them. */
export function checkedPolygon(raw: unknown): PolygonCorner[] | undefined | null {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || raw.length < MIN_CORNERS || raw.length > MAX_CORNERS) return null;
  const isShare = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;
  return raw.every((c) => Array.isArray(c) && c.length === 2 && c.every(isShare)) ? raw.map(([x, y]) => [x, y]) : null;
}

/** Where the corners of `o` are on the board. */
export function cornerPoints({ x, y, w, h, corners = [...PENTAGON] }: Polygon): Point[] {
  return corners.map(([fx, fy]) => ({ x: x + fx * w, y: y + fy * h }));
}

const share = (at: number, from: number, size: number) => (size > 0 ? Math.min(1, Math.max(0, Math.round(((at - from) / size) * 1e6) / 1e6)) : 0);

/** The box around `points` and the corners in it that lie there. */
export function polygonThrough(points: readonly Point[]): Box & { corners: PolygonCorner[] } {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
  return { x, y, w, h, corners: points.map((p) => [share(p.x, x, w), share(p.y, y, h)]) };
}

/** Whether `points` enclose something: at least three, and not all within `reach` of one line. */
export function encloses(points: readonly Point[], reach: number): boolean {
  if (points.length < MIN_CORNERS) return false;
  const [a] = points;
  const far = points.reduce((best, p) => (Math.hypot(p.x - a.x, p.y - a.y) > Math.hypot(best.x - a.x, best.y - a.y) ? p : best));
  return points.some((p) => distanceToSegment(p.x, p.y, a.x, a.y, far.x, far.y) > reach);
}

/** `points` with `p` as a new corner on the side that begins at the corner `side`. */
export function withCornerAdded(points: readonly Point[], side: number, p: Point): Point[] {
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

/** The box is cut at this many even steps each way, besides at every corner. */
const STEPS = 24;
/** A rectangle narrower or lower than this share of the box is no place for a text. */
const MIN_SHARE = 0.1;

const rooms = new WeakMap<readonly PolygonCorner[], Box | null>();

/** The largest rectangle inside the outline of `corners`, in shares of the box, or null when none is
 * of use. It is the same however the box is stretched, so it is found once for a list of corners. */
export function roomInside(corners: readonly PolygonCorner[]): Box | null {
  let room = rooms.get(corners);
  if (room === undefined) {
    room = largestInside(corners);
    rooms.set(corners, room);
  }
  return room;
}

/** Even steps and the corners' own places, in order. */
function linesThrough(places: readonly number[]): number[] {
  const steps = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);
  return [...new Set([...steps, ...places])].sort((a, b) => a - b);
}

/** Cuts the box into cells at `linesThrough` the corners, marks those that no side crosses and that
 * are inside, and takes the largest rectangle of such cells. */
function largestInside(corners: readonly PolygonCorner[]): Box | null {
  const xs = linesThrough(corners.map((c) => c[0]));
  const ys = linesThrough(corners.map((c) => c[1]));
  const columns = xs.length - 1;
  let best: Box | null = null;
  let most = 0;
  /** By column: the line at which the free cells begin that reach down to this row. */
  const tops: number[] = new Array<number>(columns).fill(0);
  for (let row = 0; row + 1 < ys.length; row++) {
    const inside = freeCells(corners, xs, ys[row], ys[row + 1]);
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

/** Which cells between `xs` in the row from `y0` to `y1` lie inside. Every corner is on a line
 * between rows, so a side runs through the whole row or not at all. */
function freeCells(corners: readonly PolygonCorner[], xs: readonly number[], y0: number, y1: number): boolean[] {
  /** Where the sides through the row are at its middle, and how far they reach to both sides. */
  const sides: { middle: number; from: number; to: number }[] = [];
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    if (Math.min(ay, by) > y0 || Math.max(ay, by) < y1) return;
    const at = (y: number) => ax + ((bx - ax) * (y - ay)) / (by - ay);
    sides.push({ middle: at((y0 + y1) / 2), from: Math.min(at(y0), at(y1)), to: Math.max(at(y0), at(y1)) });
  });
  const e = 1e-9;
  return xs.slice(0, -1).map((left, i) => {
    const right = xs[i + 1];
    if (sides.some((s) => right > s.from + e && left < s.to - e)) return false;
    return sides.filter((s) => s.middle < (left + right) / 2).length % 2 === 1;
  });
}
