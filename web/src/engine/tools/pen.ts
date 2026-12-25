// The freehand pen: smoothed strokes in the selected colour and width, turned into lines,
// arrows, rectangles and ellipses when live recognition is on (shape-recognition spec).
import type { Op } from "../board";
import { isPlainLine } from "../connectorPath";
import { headEnd, recognize, type Recognized } from "../recognize";
import { arrowFrom, shapeObject } from "../tidy";
import { drawObject } from "../render";
import { newTextOn } from "../style";
import { StrokeBuilder } from "../smoothing";
import { pointsOnTenth } from "../strokes";
import { newId } from "../ids";
import type { BoardObject, ConnectorObject, Stroke } from "../types";
import { stuckAsDrawn } from "./shape";
import type { Point, Tool, ToolContext } from "./tool";

/** What a stroke would turn into: a shape, or the head of the line made just before. */
type Candidate = { kind: "shape"; shape: Recognized } | { kind: "head"; line: ConnectorObject; end: "start" | "end" };

export class PenTool implements Tool {
  readonly cursor = "crosshair";
  private drawing: { id: string; builder: StrokeBuilder; color: string; width: number } | null = null;
  /** The line the last stroke became, and the change count right after, so that the next
   * stroke can be its head (shape-recognition spec, "Arrows from two strokes"). `drawn` is the line
   * before its ends went onto connection points: the head may be aimed at either. */
  private lastLine: { id: string; drawn: ConnectorObject; count: number } | null = null;

  constructor(private readonly ctx: ToolContext) {}

  down(p: Point): void {
    const { color, width } = this.ctx.style();
    this.drawing = { id: newId(), builder: new StrokeBuilder(p.x, p.y, this.ctx.pen(), this.ctx.view().zoom), color, width };
    this.ctx.previewChanged();
  }

  move(points: Point[]): void {
    if (!this.drawing) return;
    for (const q of points) this.drawing.builder.add(q.x, q.y);
    this.ctx.previewChanged();
  }

  up(): void {
    this.end(true);
  }

  cancel(): void {
    this.end(false);
  }

  /** The stroke is dropped, and the next one can still be the head of the line before it. */
  giveUp(): void {
    this.drawing = null;
    this.ctx.previewChanged();
  }

  preview(c: CanvasRenderingContext2D): void {
    for (const object of this.previewObjects()) drawObject(c, object, this.ctx.measure);
  }

  previewObjects(): BoardObject[] {
    if (!this.drawing) return [];
    const { id, builder, color, width } = this.drawing;
    return [{ id, type: "stroke", points: builder.preview(), color, width }];
  }

  busy(): boolean {
    return this.drawing !== null;
  }

  private end(recognizing: boolean): void {
    const drawing = this.drawing;
    if (!drawing) return;
    this.drawing = null;
    const { id, builder, color, width } = drawing;
    const stroke: Stroke = { id, type: "stroke", points: pointsOnTenth(builder.finish()), color, width };
    // The trigger is the release (design.md, "Settled by the prototype"); a lost pointer keeps
    // the stroke as drawn.
    const candidate = recognizing && this.ctx.recognition().on ? this.candidate(stroke.points, this.ctx.changeCount()) : null;
    this.lastLine = null;
    this.ctx.commit({ kind: "add", items: [{ object: stroke, index: this.ctx.board.objects.length }] });
    if (candidate) this.replace(stroke, candidate);
    this.ctx.previewChanged();
  }

  /** What `points` turn into, with `count` the change count before the stroke is added. */
  private candidate(points: number[], count: number): Candidate | null {
    const { settings } = this.ctx.recognition();
    const zoom = this.ctx.view().zoom;
    if (this.lastLine && this.lastLine.count === count) {
      const line = this.ctx.board.objects.find((o): o is ConnectorObject => o.id === this.lastLine!.id && isPlainLine(o) && !o.locked);
      const end = line ? (headEnd(points, line, zoom, settings) ?? headEnd(points, this.lastLine.drawn, zoom, settings)) : null;
      if (line && end) return { kind: "head", line, end };
    }
    const shape = recognize(points, zoom, settings);
    return shape ? { kind: "shape", shape } : null;
  }

  /** Replaces the stroke just added by what it turned into, as a change of its own. */
  private replace(stroke: Stroke, candidate: Candidate): void {
    const objects = this.ctx.board.objects;
    const at = objects.findIndex((o) => o.id === stroke.id);
    if (at < 0) return;
    const removeStroke: Op = { kind: "remove", items: [{ object: stroke, index: at }] };
    if (candidate.kind === "head") {
      const { line, end } = candidate;
      const index = objects.findIndex((o) => o.id === line.id);
      if (index < 0) return;
      const arrow = arrowFrom(line, end, newId());
      this.ctx.commit({
        kind: "batch",
        ops: [removeStroke, { kind: "remove", items: [{ object: line, index }] }, { kind: "add", items: [{ object: arrow, index }] }],
      });
      return;
    }
    const shape = shapeObject(candidate.shape, newId(), stroke.color, stroke.width, (type) => newTextOn(type, this.ctx.style()));
    // On top like the stroke, also where that took an order key.
    const { order } = objects[at];
    if (order !== undefined) shape.order = order;
    const placed = shape.type === "connector" ? stuckAsDrawn(this.ctx, shape) : shape;
    this.ctx.commit({ kind: "batch", ops: [removeStroke, { kind: "add", items: [{ object: placed, index: at }] }] });
    if (shape.type === "connector" && isPlainLine(placed)) this.lastLine = { id: placed.id, drawn: shape, count: this.ctx.changeCount() };
  }
}
