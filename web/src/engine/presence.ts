// The others' pointers on the board, like laser pointers in a presentation (presence spec):
// a dot in the person's colour with their name beside it, the same size at every zoom.

import type { Progress } from "./engine";

/** How fast a pointer glides towards its latest place: each frame it covers
 * 1 - exp(-dt / POINTER_GLIDE) of the remaining way, dt in milliseconds (design of
 * add-collaboration, "How often things are sent"). */
export const POINTER_GLIDE = 16;

/** Whether the others' work in progress differs between two updates, so that the board has to
 * be drawn again. Pointers are drawn on the live layer and leave the board alone. A person's
 * progress counts as unchanged while it is the same object, or empty in both. */
export function progressChanged(before: readonly { id: string; progress: Progress }[], after: readonly { id: string; progress: Progress }[]): boolean {
  const shown = (o: { progress: Progress }) => o.progress.objects.length > 0 || o.progress.hidden.length > 0;
  const was = before.filter(shown);
  const now = after.filter(shown);
  return was.length !== now.length || now.some((o, i) => o.id !== was[i]!.id || o.progress !== was[i]!.progress);
}

const DOT_RADIUS = 6;
const FONT = "12px system-ui, sans-serif";

/** Draws a pointer at screen point (x, y) on a context that maps CSS pixels. */
export function drawPointer(ctx: CanvasRenderingContext2D, x: number, y: number, name: string, color: string): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.font = FONT;
  const width = ctx.measureText(name).width + 12;
  const left = x + DOT_RADIUS + 4;
  const top = y + DOT_RADIUS;
  ctx.beginPath();
  ctx.roundRect(left, top, width, 18, 9);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(name, left + 6, top + 9.5);
  ctx.restore();
}

/** Draws the outline of an object someone else is writing in, with their name at its top left
 * corner, on a context that maps CSS pixels; `box` is in screen pixels (presence spec, "Who is
 * writing"). */
export function drawWriting(ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, name: string, color: string): void {
  const pad = 4;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.strokeRect(box.x - pad, box.y - pad, box.w + 2 * pad, box.h + 2 * pad);
  ctx.font = FONT;
  const width = ctx.measureText(name).width + 12;
  const left = box.x - pad - 1;
  const top = box.y - pad - 18;
  ctx.beginPath();
  ctx.roundRect(left, top, width, 18, [4, 4, 0, 0]);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(name, left + 6, top + 9.5);
  ctx.restore();
}
