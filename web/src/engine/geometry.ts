// Pure geometry for the shape tools: Shift constraints, boxes, arrow heads.
import type { ShapeObject } from "./types";

/** Snaps (dx, dy) to the nearest multiple of 45°, keeping its length. */
export function constrainLine(dx: number, dy: number): [number, number] {
  const length = Math.hypot(dx, dy);
  if (length === 0) return [0, 0];
  const step = Math.PI / 4;
  const angle = Math.round(Math.atan2(dy, dx) / step) * step;
  const x = Math.cos(angle) * length;
  const y = Math.sin(angle) * length;
  // Clean up rounding, so horizontal and vertical lines are exactly so.
  return [Math.abs(x) < 1e-9 ? 0 : x, Math.abs(y) < 1e-9 ? 0 : y];
}

/** Makes both sides as long as the larger one, keeping the direction of the drag. */
export function constrainBox(dx: number, dy: number): [number, number] {
  const side = Math.max(Math.abs(dx), Math.abs(dy));
  return [dx < 0 ? -side : side, dy < 0 ? -side : side];
}

/** The box from (x, y) with size (dx, dy), normalised to a positive size. */
export function normaliseBox(x: number, y: number, dx: number, dy: number): Pick<ShapeObject, "x" | "y" | "w" | "h"> {
  return { x: Math.min(x, x + dx), y: Math.min(y, y + dy), w: Math.abs(dx), h: Math.abs(dy) };
}

export const ARROW_HEAD_ANGLE = Math.PI / 6;

export function arrowHeadLength(width: number): number {
  return 8 + 3 * width;
}

/** The outer ends of the two lines of an arrow head at (x2, y2), pointing away from (x1, y1). */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, width: number): [[number, number], [number, number]] {
  const back = Math.atan2(y1 - y2, x1 - x2);
  const length = arrowHeadLength(width);
  const side = (a: number): [number, number] => [x2 + Math.cos(a) * length, y2 + Math.sin(a) * length];
  return [side(back + ARROW_HEAD_ANGLE), side(back - ARROW_HEAD_ANGLE)];
}
