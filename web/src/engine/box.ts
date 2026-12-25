// Boxes, points and distances: the geometry every type of object is described with (objects/).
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

/** The corners of a box as a flat list, clockwise from the top left. */
export function corners({ x, y, w, h }: Box): number[] {
  return [x, y, x + w, y, x + w, y + h, x, y + h];
}

/** `box` moved and scaled by `t`. */
export function placed({ x, y, w, h }: Box, t: Transform): Box {
  return { x: x * t.sx + t.tx, y: y * t.sy + t.ty, w: w * t.sx, h: h * t.sy };
}

/** `box` with `room` more on every side. */
export function around({ x, y, w, h }: Box, room: number): Box {
  return { x: x - room, y: y - room, w: w + 2 * room, h: h + 2 * room };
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

/** Distance to the closed line through `points`, a flat list. */
export function distanceToLoop(px: number, py: number, points: number[]): number {
  return distanceToPolyline(px, py, [...points, ...points.slice(0, 2)]);
}

/** Distance to a filled box: 0 inside it. */
export function distanceToBox(px: number, py: number, box: Box): number {
  const dx = Math.max(box.x - px, 0, px - (box.x + box.w));
  const dy = Math.max(box.y - py, 0, py - (box.y + box.h));
  return Math.hypot(dx, dy);
}
