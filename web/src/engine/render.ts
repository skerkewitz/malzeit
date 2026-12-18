// Draws board objects on a 2D context whose transform maps canvas units (ADR-6HKC2RSF).
import { isDot, traceCurve } from "./curve";
import { arrowHead } from "./geometry";
import { noteLayout } from "./note";
import { fontFor, LINE_HEIGHT, splitLines, type Measure } from "./text";
import type { BoardObject, NoteObject } from "./types";

/** Where the glyphs of a line start below the top of its line box, as in a textarea. */
export const HALF_LEADING = (LINE_HEIGHT - 1) / 2;

export const NOTE_TEXT_COLOR = "#1e1e1e";

/** Where a note's text starts: its lines are centred in the note. */
export function noteTextTop(note: NoteObject, size: number, lineCount: number): number {
  return note.y + (note.h - lineCount * LINE_HEIGHT * size) / 2;
}

/** Draws `o`. `withoutText` leaves out a note's text while it is being written in the field. */
export function drawObject(ctx: CanvasRenderingContext2D, o: BoardObject, measure: Measure, withoutText = false): void {
  if (o.type === "note") {
    drawNote(ctx, o, measure, withoutText);
    return;
  }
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

function drawNote(ctx: CanvasRenderingContext2D, note: NoteObject, measure: Measure, withoutText: boolean): void {
  const { x, y, w, h } = note;
  // Shadows are in device pixels and ignore the transform: scale them by hand.
  const scale = ctx.getTransform().a;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
  ctx.shadowBlur = 6 * scale;
  ctx.shadowOffsetY = 2 * scale;
  ctx.fillStyle = note.color;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  if (withoutText || note.text === "") return;
  const { size, lines } = noteLayout(note, measure);
  const top = noteTextTop(note, size, lines.length);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.font = fontFor(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = NOTE_TEXT_COLOR;
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, top + (i * LINE_HEIGHT + HALF_LEADING) * size));
  ctx.restore();
}
