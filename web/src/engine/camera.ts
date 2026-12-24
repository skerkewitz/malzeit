// The view's maths: canvas point p appears on screen at (p - (view.x, view.y)) * view.zoom.
// Screen coordinates are CSS pixels from the top left corner of the canvas element.
import type { View } from "./types";

/** A place on the canvas element, in CSS pixels from its top left corner. */
export type ScreenPoint = readonly [number, number];

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8;

/** How fast the wheel zooms: the zoom changes by exp(-pixels * ZOOM_SPEED). */
export const ZOOM_SPEED = 0.0015;
/** Pixels per line for wheel events that count in lines (deltaMode 1). */
export const LINE_HEIGHT = 16;
/** The largest wheel movement one event may cause, so a fast flick does not jump. */
const MAX_WHEEL_PIXELS = 200;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function toScreen(view: View, x: number, y: number): [number, number] {
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}

export function toCanvas(view: View, sx: number, sy: number): [number, number] {
  return [sx / view.zoom + view.x, sy / view.zoom + view.y];
}

/** Zooms by `factor` around screen point (sx, sy): the canvas point there stays there. */
export function zoomAt(view: View, sx: number, sy: number, factor: number): View {
  const zoom = clampZoom(view.zoom * factor);
  const [cx, cy] = toCanvas(view, sx, sy);
  return { zoom, x: cx - sx / zoom, y: cy - sy / zoom };
}

/** Sets the zoom to `zoom` around screen point (sx, sy). */
export function zoomTo(view: View, sx: number, sy: number, zoom: number): View {
  return zoomAt(view, sx, sy, zoom / view.zoom);
}

/** Moves the view so the canvas follows a pointer that moved by (dx, dy) screen pixels. */
export function panBy(view: View, dx: number, dy: number): View {
  return { zoom: view.zoom, x: view.x - dx / view.zoom, y: view.y - dy / view.zoom };
}

/** The view after fingers moved over the screen: `from` was the view when they were at `before`, and `now`
 * says where the same fingers, one or two, are. The canvas points under them stay under them; within the
 * limits of the zoom that holds for the point in the middle of two. */
export function viewUnderFingers(from: View, before: readonly ScreenPoint[], now: readonly ScreenPoint[]): View {
  const [ax, ay] = middle(before);
  const [bx, by] = middle(now);
  const moved = panBy(from, bx - ax, by - ay);
  const apart = spread(before);
  return apart > 0 ? zoomAt(moved, bx, by, spread(now) / apart) : moved;
}

function middle(points: readonly ScreenPoint[]): ScreenPoint {
  const last = points[points.length - 1];
  return [(points[0][0] + last[0]) / 2, (points[0][1] + last[1]) / 2];
}

/** How far the two points are apart, 0 for one. */
function spread(points: readonly ScreenPoint[]): number {
  const last = points[points.length - 1];
  return Math.hypot(last[0] - points[0][0], last[1] - points[0][1]);
}

/** A wheel event's vertical movement in pixels, whatever unit the browser reported. */
export function wheelPixels(deltaY: number, deltaMode: number, pageHeight: number): number {
  const pixels = deltaMode === 1 ? deltaY * LINE_HEIGHT : deltaMode === 2 ? deltaY * pageHeight : deltaY;
  return Math.max(-MAX_WHEEL_PIXELS, Math.min(MAX_WHEEL_PIXELS, pixels));
}

/** The zoom factor for a wheel movement: away from the user (negative) zooms in. */
export function wheelZoomFactor(pixels: number): number {
  return Math.exp(-pixels * ZOOM_SPEED);
}
