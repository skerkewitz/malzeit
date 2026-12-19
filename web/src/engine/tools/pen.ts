// The freehand pen: smoothed strokes in the selected colour and width, turned into lines,
// arrows, rectangles and ellipses when live recognition is on (shape-recognition spec).
import type { Op } from "../board";
import { headEnd, recognize, type Recognized } from "../recognize";
import { drawObject } from "../render";
import { StrokeBuilder } from "../smoothing";
import { newId } from "../ids";
import type { BoardObject, BoxObject, LineObject, Stroke } from "../types";
import { stickTarget, stuck } from "./shape";
import type { Point, Tool, ToolContext } from "./tool";

/** For the hold trigger, the pointer counts as still while it stays within this many screen
 * pixels. */
export const HOLD_SLOP = 4;

/** What a stroke would turn into: a shape, or the head of the line made just before. */
type Candidate = { kind: "shape"; shape: Recognized } | { kind: "head"; line: LineObject; end: "start" | "end" };

export class PenTool implements Tool {
  readonly cursor = "crosshair";
  private drawing: {
    id: string;
    builder: StrokeBuilder;
    color: string;
    width: number;
    /** Where the pointer has been still since, for the hold trigger. */
    anchor: Point;
    timer: ReturnType<typeof setTimeout> | null;
    /** What the stroke turns into after the pointer was held still. */
    held: Candidate | null;
  } | null = null;
  /** The line the last stroke became, and the change count right after, so that the next
   * stroke can be its head (shape-recognition spec, "Arrows from two strokes"). */
  private lastLine: { id: string; count: number } | null = null;

  constructor(private readonly ctx: ToolContext) {}

  down(p: Point): void {
    const { color, width } = this.ctx.style();
    this.drawing = { id: newId(), builder: new StrokeBuilder(p.x, p.y, this.ctx.pen(), this.ctx.view().zoom), color, width, anchor: p, timer: null, held: null };
    this.restartHold();
    this.ctx.previewChanged();
  }

  move(points: Point[]): void {
    if (!this.drawing) return;
    for (const q of points) this.drawing.builder.add(q.x, q.y);
    const p = points[points.length - 1];
    const { anchor } = this.drawing;
    if (Math.hypot(p.x - anchor.x, p.y - anchor.y) * this.ctx.view().zoom > HOLD_SLOP) {
      this.drawing.anchor = p;
      this.drawing.held = null;
      this.restartHold();
    }
    this.ctx.previewChanged();
  }

  up(): void {
    this.end(true);
  }

  cancel(): void {
    this.end(false);
  }

  preview(c: CanvasRenderingContext2D): void {
    for (const object of this.previewObjects()) drawObject(c, object, this.ctx.measure);
  }

  previewObjects(): BoardObject[] {
    if (!this.drawing) return [];
    const { id, builder, color, width, held } = this.drawing;
    // After a hold the shape shows in place of the stroke while the button is still down.
    if (held?.kind === "shape") return [this.object(held.shape, id, color, width)];
    return [{ id, type: "stroke", points: builder.preview(), color, width }];
  }

  busy(): boolean {
    return this.drawing !== null;
  }

  private restartHold(): void {
    const drawing = this.drawing;
    if (!drawing) return;
    if (drawing.timer) clearTimeout(drawing.timer);
    drawing.timer = null;
    const { on, trigger, hold } = this.ctx.recognition();
    if (!on || trigger === "release") return;
    drawing.timer = setTimeout(() => {
      if (this.drawing !== drawing) return;
      drawing.timer = null;
      drawing.held = this.candidate(drawing.builder.preview(), this.ctx.changeCount());
      this.ctx.previewChanged();
    }, hold);
  }

  private end(recognizing: boolean): void {
    const drawing = this.drawing;
    if (!drawing) return;
    if (drawing.timer) clearTimeout(drawing.timer);
    this.drawing = null;
    const { id, builder, color, width, held } = drawing;
    const stroke: Stroke = { id, type: "stroke", points: builder.finish(), color, width };
    const before = this.ctx.changeCount();
    const { on, trigger } = this.ctx.recognition();
    // With the hold trigger, only a stroke held still at its end turns into a shape.
    const candidate = recognizing && on && (trigger !== "hold" || held) ? this.candidate(stroke.points, before) : null;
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
      const line = this.ctx.board.objects.find((o): o is LineObject => o.id === this.lastLine!.id && o.type === "line");
      const end = line ? headEnd(points, line, zoom, settings) : null;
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
      // The arrow points at the end with the head: drawn at the start, the ends swap.
      const arrow: LineObject =
        end === "end"
          ? { ...line, id: newId(), type: "arrow" }
          : { ...line, id: newId(), type: "arrow", x1: line.x2, y1: line.y2, x2: line.x1, y2: line.y1, start: line.end, end: line.start };
      if (!arrow.start) delete arrow.start;
      if (!arrow.end) delete arrow.end;
      this.ctx.commit({
        kind: "batch",
        ops: [removeStroke, { kind: "remove", items: [{ object: line, index }] }, { kind: "add", items: [{ object: arrow, index }] }],
      });
      return;
    }
    const shape = this.object(candidate.shape, newId(), stroke.color, stroke.width);
    const placed = shape.type === "line" || shape.type === "arrow" ? stuck(this.ctx, shape, stickTarget(this.ctx, shape.x1, shape.y1), stickTarget(this.ctx, shape.x2, shape.y2)) : shape;
    this.ctx.commit({ kind: "batch", ops: [removeStroke, { kind: "add", items: [{ object: placed, index: at }] }] });
    if (placed.type === "line") this.lastLine = { id: placed.id, count: this.ctx.changeCount() };
  }

  private object(shape: Recognized, id: string, color: string, width: number): LineObject | BoxObject {
    return "x1" in shape
      ? { id, type: shape.type, x1: shape.x1, y1: shape.y1, x2: shape.x2, y2: shape.y2, color, width }
      : { id, type: shape.type, x: shape.x, y: shape.y, w: shape.w, h: shape.h, color, width };
  }
}
