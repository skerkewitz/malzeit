// Geometry of selections: the box an object takes up, whether it lies inside a box or a
// lasso, and moving and scaling it (selection and move-and-resize specs).
import { arrowHead } from "./geometry";
import { textBox, type Measure } from "./text";
import type { BoardObject } from "./types";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Scale about the origin by (sx, sy), then move by (tx, ty). */
export interface Transform {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
}

const ELLIPSE_POINTS = 64;

export function translation(dx: number, dy: number): Transform {
  return { sx: 1, sy: 1, tx: dx, ty: dy };
}

/** Scaling by (sx, sy) that keeps (ax, ay) in place. */
export function scalingAbout(ax: number, ay: number, sx: number, sy: number): Transform {
  return { sx, sy, tx: ax - ax * sx, ty: ay - ay * sy };
}

/** Points along the drawn shape of `o`, as a flat list x0, y0, x1, y1, ... */
export function outlinePoints(o: BoardObject, measure: Measure): number[] {
  switch (o.type) {
    case "stroke":
      return o.points;
    case "line":
      return [o.x1, o.y1, o.x2, o.y2];
    case "arrow": {
      const [a, b] = arrowHead(o.x1, o.y1, o.x2, o.y2, o.width);
      return [o.x1, o.y1, o.x2, o.y2, ...a, ...b];
    }
    case "ellipse": {
      const points: number[] = [];
      for (let i = 0; i < ELLIPSE_POINTS; i++) {
        const a = (i / ELLIPSE_POINTS) * Math.PI * 2;
        points.push(o.x + (o.w / 2) * (1 + Math.cos(a)), o.y + (o.h / 2) * (1 + Math.sin(a)));
      }
      return points;
    }
    case "rect":
    case "note":
    case "mermaid":
    case "image":
      return corners(o);
    case "text":
      return corners(textBox(o, measure));
  }
}

function corners({ x, y, w, h }: Box): number[] {
  return [x, y, x + w, y, x + w, y + h, x, y + h];
}

/** The smallest box around the points of a flat list. */
export function boxOf(points: number[]): Box {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < points.length; i += 2) {
    minX = Math.min(minX, points[i]);
    maxX = Math.max(maxX, points[i]);
    minY = Math.min(minY, points[i + 1]);
    maxY = Math.max(maxY, points[i + 1]);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** The box `o` takes up, along the centre of its lines. */
export function bounds(o: BoardObject, measure: Measure): Box {
  switch (o.type) {
    case "rect":
    case "ellipse":
    case "note":
    case "mermaid":
    case "image":
      return { x: o.x, y: o.y, w: o.w, h: o.h };
    case "text":
      return textBox(o, measure);
    default:
      return boxOf(outlinePoints(o, measure));
  }
}

/** The box around several objects, or null for none. */
export function boundsOf(objects: BoardObject[], measure: Measure): Box | null {
  if (objects.length === 0) return null;
  return boxOf(objects.flatMap((o) => corners(bounds(o, measure))));
}

/** Whether every point of `o`'s outline lies inside `box`. */
export function insideBox(o: BoardObject, box: Box, measure: Measure): boolean {
  const points = outlinePoints(o, measure);
  for (let i = 0; i + 1 < points.length; i += 2) {
    const x = points[i];
    const y = points[i + 1];
    if (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h) return false;
  }
  return true;
}

/** Even-odd test of a point against the polygon `loop` (flat list), closed from end to start. */
export function pointInLoop(px: number, py: number, loop: number[]): boolean {
  let inside = false;
  const n = loop.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = loop[2 * i];
    const yi = loop[2 * i + 1];
    const xj = loop[2 * j];
    const yj = loop[2 * j + 1];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Whether every point of `o`'s outline lies inside the lasso `loop`. */
export function insideLoop(o: BoardObject, loop: number[], measure: Measure): boolean {
  if (loop.length < 6) return false;
  const points = outlinePoints(o, measure);
  for (let i = 0; i + 1 < points.length; i += 2) {
    if (!pointInLoop(points[i], points[i + 1], loop)) return false;
  }
  return true;
}

/** `o` moved and scaled by `t`. Line widths stay; a text's size scales by `t.sx`, which
 * callers keep equal to `t.sy` for texts, diagrams and images. Scales are expected to be positive. */
export function transform(o: BoardObject, t: Transform): BoardObject {
  const x = (v: number) => v * t.sx + t.tx;
  const y = (v: number) => v * t.sy + t.ty;
  switch (o.type) {
    case "stroke":
      return { ...o, points: o.points.map((v, i) => (i % 2 === 0 ? x(v) : y(v))) };
    case "line":
    case "arrow":
      return { ...o, x1: x(o.x1), y1: y(o.y1), x2: x(o.x2), y2: y(o.y2) };
    case "rect":
    case "ellipse":
    case "note":
    case "mermaid":
    case "image":
      return { ...o, x: x(o.x), y: y(o.y), w: o.w * t.sx, h: o.h * t.sy };
    case "text":
      return { ...o, x: x(o.x), y: y(o.y), size: o.size * t.sx };
  }
}
