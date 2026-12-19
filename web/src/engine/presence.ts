// The others' pointers on the board, like laser pointers in a presentation (presence spec):
// a dot in the person's colour with their name beside it, the same size at every zoom.

/** How fast a pointer glides towards its latest place: each frame it covers
 * 1 - exp(-dt / POINTER_GLIDE) of the remaining way, dt in milliseconds (design of
 * add-collaboration, "How often things are sent"). */
export const POINTER_GLIDE = 16;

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
