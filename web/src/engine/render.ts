// Draws board objects on a 2D context whose transform maps canvas units (ADR-6HKC2RSF).
import { isDot, traceCurve } from "./curve";
import { arrowHead } from "./geometry";
import { fitInto, type DiagramState } from "./mermaid";
import { noteLayout } from "./note";
import { dashPattern, shapePaths, shapeTextLayout, tracePath } from "./shapes";
import { fontFor, LINE_HEIGHT, splitLines, type Measure } from "./text";
import type { BoardObject, ImageObject, MermaidObject, NoteObject, ShapeObject } from "./types";

/** Where the glyphs of a line start below the top of its line box, as in a textarea. */
export const HALF_LEADING = (LINE_HEIGHT - 1) / 2;

export const NOTE_TEXT_COLOR = "#1e1e1e";

/** Where a note's text starts: its lines are centred in the note. */
export function noteTextTop(note: NoteObject, size: number, lineCount: number): number {
  return note.y + (note.h - lineCount * LINE_HEIGHT * size) / 2;
}

/** What a diagram shows: its drawing, or why there is none yet. */
export type DiagramLook = (o: MermaidObject) => DiagramState;

/** What an image shows: its decoded picture, or null while there is none (images spec, "Images
 * in a room": a grey box marks its place). */
export type PictureLook = (o: ImageObject) => CanvasImageSource | null;

/** The grey of a diagram's box while there is no drawing to show. */
export const DIAGRAM_PLACEHOLDER = "#f1f3f5";
const DIAGRAM_PLACEHOLDER_LINE = "#ced4da";
const DIAGRAM_ERROR_TEXT = "#868e96";
/** The words in a diagram's box when its source has never been drawn (mermaid-diagrams spec). */
export const DIAGRAM_ERROR = "Mermaid error";

/** Draws `o`. `withoutText` leaves out a note's or shape's text while it is being written in
 * the field;
 * `look` says what each diagram shows and `picture` what each image shows, a grey box without
 * them. */
export function drawObject(
  ctx: CanvasRenderingContext2D,
  o: BoardObject,
  measure: Measure,
  withoutText = false,
  look?: DiagramLook,
  picture?: PictureLook,
): void {
  if (o.type === "image") {
    drawImage(ctx, o, picture ? picture(o) : null);
    return;
  }
  if (o.type === "note") {
    drawNote(ctx, o, measure, withoutText);
    return;
  }
  if (o.type === "mermaid") {
    drawDiagram(ctx, o, look ? look(o) : { kind: "pending" });
    return;
  }
  if (o.type === "shape") {
    drawShape(ctx, o, measure, withoutText);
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
  }
  ctx.lineWidth = o.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = o.color;
  ctx.stroke();
}

/** A shape: its fill, then its outline and details, then its text in the outline's colour
 * (design of add-shapes, "Fill, outline style and drawing order"). */
function drawShape(ctx: CanvasRenderingContext2D, o: ShapeObject, measure: Measure, withoutText: boolean): void {
  const paths = shapePaths(o);
  ctx.save();
  ctx.beginPath();
  tracePath(ctx, paths.outline);
  if (o.fill) {
    ctx.fillStyle = o.fill;
    ctx.fill();
  }
  ctx.lineWidth = o.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = o.color;
  ctx.setLineDash(dashPattern(o));
  ctx.stroke();
  if (paths.detail.length) {
    ctx.beginPath();
    tracePath(ctx, paths.detail);
    ctx.stroke();
  }
  ctx.restore();
  if (withoutText || !o.text) return;
  const { size, lines, top, area } = shapeTextLayout(o, measure);
  ctx.save();
  ctx.font = fontFor(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = o.color;
  lines.forEach((line, i) => ctx.fillText(line, area.x + area.w / 2, top + (i * LINE_HEIGHT + HALF_LEADING) * size));
  ctx.restore();
}

function drawImage(ctx: CanvasRenderingContext2D, o: ImageObject, image: CanvasImageSource | null): void {
  if (image) {
    ctx.save();
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, o.x, o.y, o.w, o.h);
    ctx.restore();
    return;
  }
  drawPlaceholder(ctx, o);
}

/** A grey box with a thin outline, where a diagram or picture is not there yet. */
function drawPlaceholder(ctx: CanvasRenderingContext2D, o: { x: number; y: number; w: number; h: number }): void {
  const scale = ctx.getTransform().a;
  ctx.save();
  ctx.fillStyle = DIAGRAM_PLACEHOLDER;
  ctx.fillRect(o.x, o.y, o.w, o.h);
  ctx.strokeStyle = DIAGRAM_PLACEHOLDER_LINE;
  ctx.lineWidth = 1 / (scale || 1);
  ctx.strokeRect(o.x, o.y, o.w, o.h);
  ctx.restore();
}

function drawDiagram(ctx: CanvasRenderingContext2D, o: MermaidObject, state: DiagramState): void {
  if (state.kind === "drawn" && state.drawing.image) {
    const fit = fitInto(o, state.drawing.width, state.drawing.height);
    ctx.drawImage(state.drawing.image, fit.x, fit.y, fit.w, fit.h);
    return;
  }
  drawPlaceholder(ctx, o);
  if (state.kind === "failed") {
    ctx.save();
    ctx.font = fontFor(Math.min(16, o.h / 3));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = DIAGRAM_ERROR_TEXT;
    ctx.fillText(DIAGRAM_ERROR, o.x + o.w / 2, o.y + o.h / 2, o.w);
    ctx.restore();
  }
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
