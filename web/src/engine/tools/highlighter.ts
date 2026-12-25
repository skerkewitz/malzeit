// The highlighter: a broad stroke that colours what lies below it as ink does on paper (highlighter spec). Its
// strokes are smoothed as the pen's; recognition of shapes leaves them alone.
import { constrainLine } from "../geometry";
import { newId } from "../ids";
import { drawObject } from "../render";
import { StrokeBuilder } from "../smoothing";
import { pointsOnTenth } from "../strokes";
import type { BoardObject, Stroke } from "../types";
import type { KeyHint } from "./keyHints";
import type { HeldKeys, Point, Tool, ToolContext } from "./tool";

interface Drawing {
  /** The stroke without its points. */
  stroke: Omit<Stroke, "points">;
  builder: StrokeBuilder;
  start: Point;
  last: Point;
  /** Shift is held: the stroke is the straight line from its start. */
  straight: boolean;
}

export class HighlighterTool implements Tool {
  readonly cursor = "crosshair";
  readonly readsKeys = true;
  readonly multiplies = true;
  private drawing: Drawing | null = null;

  constructor(private readonly ctx: ToolContext) {}

  down(p: Point, e: HeldKeys): void {
    const { highlightColor: color, highlightWidth: width } = this.ctx.style();
    const builder = new StrokeBuilder(p.x, p.y, this.ctx.pen(), this.ctx.view().zoom);
    this.drawing = { stroke: { id: newId(), type: "stroke", color, width, highlight: true }, builder, start: p, last: p, straight: e.shiftKey };
    this.ctx.previewChanged();
  }

  /** The points are kept while Shift is held too: letting go of it brings the free stroke back. */
  move(points: Point[], e: HeldKeys): void {
    const { drawing } = this;
    if (!drawing) return;
    drawing.straight = e.shiftKey;
    for (const p of points) {
      // A key that goes down or up tells the resting pointer's place again, which adds nothing.
      if (p.x === drawing.last.x && p.y === drawing.last.y) continue;
      drawing.builder.add(p.x, p.y);
      drawing.last = p;
    }
    this.ctx.previewChanged();
  }

  up(): void {
    const { drawing } = this;
    if (!drawing) return;
    this.drawing = null;
    const object = { ...drawing.stroke, points: pointsOnTenth(pointsOf(drawing)) };
    this.ctx.commit({ kind: "add", items: [{ object, index: this.ctx.board.objects.length }] });
    this.ctx.previewChanged();
  }

  cancel(): void {
    this.up();
  }

  giveUp(): void {
    this.drawing = null;
    this.ctx.previewChanged();
  }

  preview(c: CanvasRenderingContext2D): void {
    for (const object of this.previewObjects()) drawObject(c, object, this.ctx.measure);
  }

  previewObjects(): BoardObject[] {
    return this.drawing ? [{ ...this.drawing.stroke, points: pointsOf(this.drawing) }] : [];
  }

  busy(): boolean {
    return this.drawing !== null;
  }

  hints(): KeyHint[] {
    return this.drawing ? [{ keys: ["shift"], does: "straight, in steps of 45°" }] : [];
  }
}

function pointsOf({ builder, start, last, straight }: Drawing): number[] {
  if (!straight) return builder.preview();
  const [dx, dy] = constrainLine(last.x - start.x, last.y - start.y);
  return dx || dy ? [start.x, start.y, start.x + dx, start.y + dy] : [start.x, start.y];
}
