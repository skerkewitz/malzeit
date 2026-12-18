// Draws board objects on a 2D context whose transform maps canvas units (ADR-6HKC2RSF).
import { isDot, traceCurve } from "./curve";
import { arrowHead } from "./geometry";
import { fontFor, LINE_HEIGHT, splitLines } from "./text";
import type { BoardObject } from "./types";

/** Where the glyphs of a line start below the top of its line box, as in a textarea. */
const HALF_LEADING = (LINE_HEIGHT - 1) / 2;

export function drawObject(ctx: CanvasRenderingContext2D, o: BoardObject): void {
  ctx.beginPath();
  if (o.type === "text") {
    ctx.font = fontFor(o.size);
    ctx.textBaseline = "top";
    ctx.fillStyle = o.color;
    splitLines(o.text).forEach((line, i) => ctx.fillText(line, o.x, o.y + (i * LINE_HEIGHT + HALF_LEADING) * o.size));
    return;
  }
  if (o.type === "stroke" && isDot(o.points)) {
    ctx.arc(o.points[0], o.points[1], o.width / 2, 0, Math.PI * 2);
    ctx.fillStyle = o.color;
    ctx.fill();
    return;
  }
  switch (o.type) {
    case "stroke":
      traceCurve(ctx, o.points);
      break;
    case "line":
      ctx.moveTo(o.x1, o.y1);
      ctx.lineTo(o.x2, o.y2);
      break;
    case "arrow": {
      const [a, b] = arrowHead(o.x1, o.y1, o.x2, o.y2, o.width);
      ctx.moveTo(o.x1, o.y1);
      ctx.lineTo(o.x2, o.y2);
      ctx.moveTo(...a);
      ctx.lineTo(o.x2, o.y2);
      ctx.lineTo(...b);
      break;
    }
    case "rect":
      ctx.rect(o.x, o.y, o.w, o.h);
      break;
    case "ellipse":
      ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      break;
  }
  ctx.lineWidth = o.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = o.color;
  ctx.stroke();
}
