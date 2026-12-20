// Whether a point touches an object: distance to its drawn line, or inside a filled shape, a
// text's box, a note, a Mermaid diagram or an image.
import { connectorHeads, connectorPoints } from "./connectorPath";
import { isFilled, shapePolygon } from "./shapes";
import { textBox, type Measure } from "./text";
import { pointInLoop } from "./transform";
import type { BoardObject, ShapeObject } from "./types";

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

/** Whether (px, py) lies inside the outline of `o`, filled or not. */
export function insideShape(o: ShapeObject, px: number, py: number): boolean {
  return pointInLoop(px, py, shapePolygon(o).outline);
}

/** Distance to the drawn lines of a shape; 0 inside a filled one. */
function distanceToShape(o: ShapeObject, px: number, py: number): number {
  const { outline, detail } = shapePolygon(o);
  if (isFilled(o) && pointInLoop(px, py, outline)) return 0;
  const closed = outline.length >= 2 ? [...outline, outline[0], outline[1]] : outline;
  const d = distanceToPolyline(px, py, closed);
  return detail.length >= 4 ? Math.min(d, distanceToPolyline(px, py, detail)) : d;
}

/** Distance to a filled box: 0 inside it. */
function distanceToBox(px: number, py: number, box: { x: number; y: number; w: number; h: number }): number {
  const dx = Math.max(box.x - px, 0, px - (box.x + box.w));
  const dy = Math.max(box.y - py, 0, py - (box.y + box.h));
  return Math.hypot(dx, dy);
}

/** Distance from (px, py) to the drawn centre line of `o`; for filled shapes, texts, notes,
 * diagrams and images, 0 inside them. */
export function distanceTo(o: BoardObject, px: number, py: number, measure: Measure): number {
  switch (o.type) {
    case "stroke":
      return distanceToPolyline(px, py, o.points);
    case "line":
    case "arrow": {
      let best = distanceToPolyline(px, py, connectorPoints(o));
      for (const h of connectorHeads(o)) {
        const pts = h.closed ? [...h.points, h.points[0], h.points[1]] : h.points;
        best = Math.min(best, h.filled && pointInLoop(px, py, h.points) ? 0 : distanceToPolyline(px, py, pts));
      }
      return best;
    }
    case "shape":
      return distanceToShape(o, px, py);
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
