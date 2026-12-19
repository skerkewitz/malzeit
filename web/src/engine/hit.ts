// Whether a point touches an object: distance to its drawn line, or inside a text's box, a note
// or a Mermaid diagram.
import { arrowHead } from "./geometry";
import { textBox, type Measure } from "./text";
import type { BoardObject } from "./types";

const ELLIPSE_SEGMENTS = 64;

export function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Distance to a polyline given as a flat list x0, y0, x1, y1, ... */
export function distanceToPolyline(px: number, py: number, points: number[]): number {
  if (points.length === 2) return Math.hypot(px - points[0], py - points[1]);
  let best = Infinity;
  for (let i = 0; i + 3 < points.length; i += 2) {
    best = Math.min(best, distanceToSegment(px, py, points[i], points[i + 1], points[i + 2], points[i + 3]));
  }
  return best;
}

function ellipsePolyline(x: number, y: number, w: number, h: number): number[] {
  const points: number[] = [];
  for (let i = 0; i <= ELLIPSE_SEGMENTS; i++) {
    const a = (i / ELLIPSE_SEGMENTS) * Math.PI * 2;
    points.push(x + w / 2 + (Math.cos(a) * w) / 2, y + h / 2 + (Math.sin(a) * h) / 2);
  }
  return points;
}

/** Distance to a filled box: 0 inside it. */
function distanceToBox(px: number, py: number, box: { x: number; y: number; w: number; h: number }): number {
  const dx = Math.max(box.x - px, 0, px - (box.x + box.w));
  const dy = Math.max(box.y - py, 0, py - (box.y + box.h));
  return Math.hypot(dx, dy);
}

/** Distance from (px, py) to the drawn centre line of `o`; for texts, notes, diagrams and
 * images, 0 inside them. */
export function distanceTo(o: BoardObject, px: number, py: number, measure: Measure): number {
  switch (o.type) {
    case "stroke":
      return distanceToPolyline(px, py, o.points);
    case "line":
      return distanceToSegment(px, py, o.x1, o.y1, o.x2, o.y2);
    case "arrow": {
      const [a, b] = arrowHead(o.x1, o.y1, o.x2, o.y2, o.width);
      return Math.min(
        distanceToSegment(px, py, o.x1, o.y1, o.x2, o.y2),
        distanceToSegment(px, py, o.x2, o.y2, ...a),
        distanceToSegment(px, py, o.x2, o.y2, ...b),
      );
    }
    case "rect":
      return distanceToPolyline(px, py, [o.x, o.y, o.x + o.w, o.y, o.x + o.w, o.y + o.h, o.x, o.y + o.h, o.x, o.y]);
    case "ellipse":
      return distanceToPolyline(px, py, ellipsePolyline(o.x, o.y, o.w, o.h));
    case "text":
      return distanceToBox(px, py, textBox(o, measure));
    case "note":
    case "mermaid":
    case "image":
      return distanceToBox(px, py, o);
  }
}

/** Whether (px, py) touches `o` with `reach` canvas units of tolerance beyond its line. */
export function hits(o: BoardObject, px: number, py: number, reach: number, measure: Measure): boolean {
  const halfWidth = o.type === "text" || o.type === "note" || o.type === "mermaid" || o.type === "image" ? 0 : o.width / 2;
  return distanceTo(o, px, py, measure) <= halfWidth + reach;
}
